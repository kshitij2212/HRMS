import prisma from "../lib/prisma.js";

const getStartOfDay = (date = new Date()) => {
  const d = new Date(date);
  if (isNaN(d.getTime())) {
    throw new Error("Invalid date provided to getStartOfDay");
  }
  d.setHours(0, 0, 0, 0);
  return d;
};

export const checkIn = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const today = getStartOfDay();
    const now = new Date();

    const record = await prisma.attendance.create({
      data: {
        userId,
        date: today,
        checkInTime: now,
        status: "CHECKED_IN",
      },
    });

    return res.status(201).json({
      success: true,
      message: "Checked in successfully.",
      data: record,
    });
  } catch (error) {
    if (error.code === "P2002") {
      return res.status(400).json({
        success: false,
        message: "You have already checked in for today.",
      });
    }
    next(error);
  }
};

export const checkOut = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const today = getStartOfDay();
    const now = new Date();

    const record = await prisma.attendance.findUnique({
      where: {
        userId_date: {
          userId,
          date: today,
        },
      },
    });

    if (!record) {
      return res.status(400).json({
        success: false,
        message: "No active check-in found for today. Please check in first.",
      });
    }

    if (record.checkOutTime) {
      return res.status(400).json({
        success: false,
        message: "You have already checked out for today.",
      });
    }

    const checkInMs = new Date(record.checkInTime).getTime();
    const checkOutMs = now.getTime();
    const diffHours = (checkOutMs - checkInMs) / (1000 * 60 * 60);
    const totalHours = parseFloat(diffHours.toFixed(2));

    let status = "PRESENT";
    if (totalHours < 4.0) {
      status = "SHORT_HOURS";
    } else if (totalHours < 8.0) {
      status = "HALF_DAY";
    }

    const updatedRecord = await prisma.attendance.update({
      where: { id: record.id },
      data: {
        checkOutTime: now,
        totalHours,
        status,
      },
    });

    return res.status(200).json({
      success: true,
      message: `Checked out successfully. Total hours: ${totalHours}h (${status}).`,
      data: updatedRecord,
    });
  } catch (error) {
    next(error);
  }
};

export const getTodayStatus = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const today = getStartOfDay();

    const record = await prisma.attendance.findUnique({
      where: {
        userId_date: {
          userId,
          date: today,
        },
      },
    });

    return res.status(200).json({
      success: true,
      data: {
        hasCheckedIn: !!record,
        hasCheckedOut: !!record?.checkOutTime,
        record: record || null,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getMyAttendance = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 15;
    const skip = (page - 1) * limit;

    const [total, records] = await Promise.all([
      prisma.attendance.count({ where: { userId } }),
      prisma.attendance.findMany({
        where: { userId },
        orderBy: { date: "desc" },
        skip,
        take: limit,
      }),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        total,
        page,
        totalPages: Math.ceil(total / limit),
        records,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getMonthlySummary = async (req, res, next) => {
  try {
    let targetUserId = req.user.id;
    if (req.user.role === "ADMIN" && req.query.userId) {
      const parsed = parseInt(req.query.userId);
      if (isNaN(parsed)) {
        return res.status(400).json({ success: false, message: "Invalid userId." });
      }
      targetUserId = parsed;
    }

    const monthQuery = req.query.month;
    let startDate, endDate;

    if (monthQuery && /^\d{4}-\d{2}$/.test(monthQuery)) {
      const [year, month] = monthQuery.split("-").map(Number);
      startDate = new Date(year, month - 1, 1);
      endDate = new Date(year, month, 0, 23, 59, 59, 999);
    } else {
      const now = new Date();
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
    }

    const records = await prisma.attendance.findMany({
      where: {
        userId: targetUserId,
        date: {
          gte: startDate,
          lte: endDate,
        },
      },
    });

    const totalDaysLogged = records.length;
    const presentDays = records.filter((r) => r.status === "PRESENT").length;
    const halfDays = records.filter((r) => r.status === "HALF_DAY").length;
    const shortHourDays = records.filter((r) => r.status === "SHORT_HOURS").length;
    const activeCheckedIn = records.filter((r) => r.status === "CHECKED_IN").length;

    const totalHoursWorked = parseFloat(
      records
        .reduce((sum, r) => sum + (r.totalHours || 0), 0)
        .toFixed(2)
    );

    const averageHoursPerDay = totalDaysLogged > 0
      ? parseFloat((totalHoursWorked / totalDaysLogged).toFixed(2))
      : 0;

    return res.status(200).json({
      success: true,
      data: {
        userId: targetUserId,
        period: `${startDate.toISOString().slice(0, 7)}`,
        totalDaysLogged,
        presentDays,
        halfDays,
        shortHourDays,
        activeCheckedIn,
        totalHoursWorked,
        averageHoursPerDay,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getAllAttendances = async (req, res, next) => {
  try {
    const { date, department } = req.query;
    const where = {};

    if (date) {
      const parsedDate = new Date(date);
      if (isNaN(parsedDate.getTime())) {
        return res.status(400).json({ success: false, message: "Invalid date format." });
      }
      where.date = getStartOfDay(parsedDate);
    }

    if (department) {
      where.user = { department };
    }

    const records = await prisma.attendance.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            department: true,
          },
        },
      },
      orderBy: { date: "desc" },
      take: 100,
    });

    return res.status(200).json({
      success: true,
      data: records,
    });
  } catch (error) {
    next(error);
  }
};

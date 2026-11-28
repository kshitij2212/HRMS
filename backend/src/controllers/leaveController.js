import { z } from "zod";
import prisma from "../lib/prisma.js";

export const createLeaveSchema = z.object({
  leaveType: z.enum(["SICK", "CASUAL", "ANNUAL"], {
    errorMap: () => ({ message: "leaveType must be SICK, CASUAL, or ANNUAL" }),
  }),
  startDate: z.string().refine((v) => !isNaN(Date.parse(v)), "Invalid startDate"),
  endDate: z.string().refine((v) => !isNaN(Date.parse(v)), "Invalid endDate"),
  reason: z.string().min(3, "Reason must be at least 3 characters"),
});

export const updateLeaveSchema = z.object({
  leaveType: z.enum(["SICK", "CASUAL", "ANNUAL"]).optional(),
  startDate: z.string().refine((v) => !isNaN(Date.parse(v)), "Invalid startDate").optional(),
  endDate: z.string().refine((v) => !isNaN(Date.parse(v)), "Invalid endDate").optional(),
  reason: z.string().min(3).optional(),
});

export const statusUpdateSchema = z.object({
  status: z.enum(["APPROVED", "REJECTED"], {
    errorMap: () => ({ message: "status must be APPROVED or REJECTED" }),
  }),
});

export const applyLeave = async (req, res, next) => {
  try {
    const { leaveType, startDate, endDate, reason } = req.body;

    const start = new Date(startDate);
    const end = new Date(endDate);
    if (end < start) {
      return res.status(400).json({
        success: false,
        message: "endDate cannot be before startDate.",
      });
    }

    const leave = await prisma.leaveRequest.create({
      data: {
        userId: req.user.id,
        leaveType,
        startDate: start,
        endDate: end,
        reason,
        status: "PENDING",
      },
      include: {
        user: {
          select: { id: true, name: true, email: true, department: true },
        },
      },
    });

    return res.status(201).json({
      success: true,
      message: "Leave request submitted successfully.",
      data: leave,
    });
  } catch (error) {
    next(error);
  }
};

export const getMyLeaves = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 15;
    const skip = (page - 1) * limit;

    const statusFilter = req.query.status;

    const where = { userId };
    if (statusFilter && ["PENDING", "APPROVED", "REJECTED"].includes(statusFilter)) {
      where.status = statusFilter;
    }

    const [total, records] = await Promise.all([
      prisma.leaveRequest.count({ where }),
      prisma.leaveRequest.findMany({
        where,
        orderBy: { appliedAt: "desc" },
        skip,
        take: limit,
      }),
    ]);

    return res.status(200).json({
      success: true,
      data: { total, page, totalPages: Math.ceil(total / limit), records },
    });
  } catch (error) {
    next(error);
  }
};

export const getLeaveById = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ success: false, message: "Invalid leave ID." });
    }

    const leave = await prisma.leaveRequest.findUnique({
      where: { id },
      include: {
        user: {
          select: { id: true, name: true, email: true, department: true },
        },
      },
    });

    if (!leave) {
      return res.status(404).json({
        success: false,
        message: "Leave request not found.",
      });
    }

    if (req.user.role !== "ADMIN" && leave.userId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: You can only view your own leave requests.",
      });
    }

    return res.status(200).json({ success: true, data: leave });
  } catch (error) {
    next(error);
  }
};

export const getAllLeaves = async (req, res, next) => {
  try {
    const statusFilter = req.query.status;
    const where = {};
    if (statusFilter && ["PENDING", "APPROVED", "REJECTED"].includes(statusFilter)) {
      where.status = statusFilter;
    }

    const records = await prisma.leaveRequest.findMany({
      where,
      include: {
        user: {
          select: { id: true, name: true, email: true, department: true },
        },
      },
      orderBy: { appliedAt: "desc" },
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

export const updateLeave = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ success: false, message: "Invalid leave ID." });
    }

    const existing = await prisma.leaveRequest.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ success: false, message: "Leave request not found." });
    }
    if (existing.userId !== req.user.id) {
      return res.status(403).json({ success: false, message: "You can only edit your own leave requests." });
    }
    if (existing.status !== "PENDING") {
      return res.status(400).json({
        success: false,
        message: `Cannot edit a leave request that has already been ${existing.status.toLowerCase()}.`,
      });
    }

    const updateData = {};
    if (req.body.leaveType) updateData.leaveType = req.body.leaveType;
    if (req.body.reason) updateData.reason = req.body.reason;
    if (req.body.startDate) updateData.startDate = new Date(req.body.startDate);
    if (req.body.endDate) updateData.endDate = new Date(req.body.endDate);

    const finalStart = updateData.startDate || existing.startDate;
    const finalEnd = updateData.endDate || existing.endDate;
    if (new Date(finalEnd) < new Date(finalStart)) {
      return res.status(400).json({ success: false, message: "endDate cannot be before startDate." });
    }

    const updated = await prisma.leaveRequest.update({
      where: { id },
      data: updateData,
    });

    return res.status(200).json({
      success: true,
      message: "Leave request updated successfully.",
      data: updated,
    });
  } catch (error) {
    next(error);
  }
};

export const updateLeaveStatus = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ success: false, message: "Invalid leave ID." });
    }
    const { status } = req.body;

    const existing = await prisma.leaveRequest.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ success: false, message: "Leave request not found." });
    }
    if (existing.status !== "PENDING") {
      return res.status(400).json({
        success: false,
        message: `This leave has already been ${existing.status.toLowerCase()}.`,
      });
    }

    const updated = await prisma.leaveRequest.update({
      where: { id },
      data: { status },
      include: {
        user: {
          select: { id: true, name: true, email: true, department: true },
        },
      },
    });

    return res.status(200).json({
      success: true,
      message: `Leave request ${status.toLowerCase()} successfully.`,
      data: updated,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteLeave = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ success: false, message: "Invalid leave ID." });
    }

    const existing = await prisma.leaveRequest.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ success: false, message: "Leave request not found." });
    }

    if (req.user.role !== "ADMIN") {
      if (existing.userId !== req.user.id) {
        return res.status(403).json({ success: false, message: "You can only delete your own leave requests." });
      }
      if (existing.status !== "PENDING") {
        return res.status(400).json({
          success: false,
          message: `Cannot delete a leave request that has already been ${existing.status.toLowerCase()}.`,
        });
      }
    }

    await prisma.leaveRequest.delete({ where: { id } });

    return res.status(200).json({
      success: true,
      message: "Leave request deleted successfully.",
    });
  } catch (error) {
    next(error);
  }
};

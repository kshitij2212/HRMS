import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database...");

  await prisma.leaveRequest.deleteMany();
  await prisma.attendance.deleteMany();
  await prisma.user.deleteMany();

  const adminPassword = await bcrypt.hash("Admin@123", 10);
  const employeePassword = await bcrypt.hash("Employee@123", 10);

  const admin = await prisma.user.create({
    data: {
      name: "HR Admin",
      email: "admin@gmail.com",
      password: adminPassword,
      role: "ADMIN",
      status: "APPROVED",
      department: "Human Resources",
    },
  });

  const employee1 = await prisma.user.create({
    data: {
      name: "Kshitij Saxena",
      email: "kshitij@gmail.com",
      password: employeePassword,
      role: "EMPLOYEE",
      status: "APPROVED",
      department: "Engineering",
    },
  });

  const employee2 = await prisma.user.create({
    data: {
      name: "Prakhar Singh",
      email: "prakhar@gmail.com",
      password: employeePassword,
      role: "EMPLOYEE",
      status: "APPROVED",
      department: "Marketing",
    },
  });

  console.log("Created users:", [admin.email, employee1.email, employee2.email]);

  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  yesterday.setHours(0, 0, 0, 0);

  const yesterdayIn = new Date(yesterday);
  yesterdayIn.setHours(9, 30, 0, 0);

  const yesterdayOut = new Date(yesterday);
  yesterdayOut.setHours(18, 0, 0, 0);

  await prisma.attendance.create({
    data: {
      userId: employee1.id,
      date: yesterday,
      checkInTime: yesterdayIn,
      checkOutTime: yesterdayOut,
      totalHours: 8.5,
      status: "PRESENT",
    },
  });

  const leaveStart = new Date();
  leaveStart.setDate(leaveStart.getDate() + 3);
  const leaveEnd = new Date();
  leaveEnd.setDate(leaveEnd.getDate() + 5);

  await prisma.leaveRequest.create({
    data: {
      userId: employee1.id,
      leaveType: "CASUAL",
      startDate: leaveStart,
      endDate: leaveEnd,
      reason: "Family function in hometown",
      status: "PENDING",
    },
  });

  console.log("Seeding completed successfully!");
}

main()
  .catch((e) => {
    console.error("Error seeding database:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

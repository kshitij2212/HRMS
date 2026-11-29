# HRMS — Human Resource Management System

A full-stack **HRMS** application built with **Node.js, Express.js, Prisma ORM, PostgreSQL, JWT Authentication**, and a **React + Vite** frontend. The backend is designed around clean RESTful architecture, role-based access control, atomic database constraints, and strict request validation.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Runtime & Framework** | Node.js + Express.js |
| **ORM & Database** | Prisma ORM + PostgreSQL (with native Enums) |
| **Authentication** | JSON Web Tokens (`jsonwebtoken`) + `bcryptjs` |
| **Security & Validation** | `zod`, `helmet`, `cors`, `express-rate-limit` |
| **Frontend** | React + Vite |

---

## Database Schema & Relations (3 Tables)

The PostgreSQL database is managed via **Prisma ORM** ([`backend/prisma/schema.prisma`](backend/prisma/schema.prisma)) with **3 relational tables** and **5 native enums**.

### Entity-Relationship Overview

```text
+------------------+         1 : N         +--------------------+
|      users       |---------------------->|    attendances     |
|------------------|                       |--------------------|
| id (PK)          |                       | id (PK)            |
| name             |                       | userId (FK -> id)  |
| email (UNIQUE)   |                       | date               |
| password         |                       | checkInTime        |
| role (Role)      |                       | checkOutTime       |
| status (Account) |                       | totalHours         |
| department       |                       | status             |
+------------------+                       | UNIQUE(userId,date)|
         |                                 +--------------------+
         |  1 : N
         v
+--------------------+
|   leave_requests   |
|--------------------|
| id (PK)            |
| userId (FK -> id)  |
| leaveType          |
| startDate          |
| endDate            |
| reason             |
| status             |
+--------------------+
```

### Tables & Columns

#### 1. `users` (`User`)
Stores employee and admin accounts along with their approval status.
- `id`: `Int` (Primary Key, Auto-increment)
- `name`: `String` (`VarChar(100)`)
- `email`: `String` (`Unique`, `VarChar(150)`)
- `password`: `String` (`VarChar(255)`, hashed with `bcryptjs`)
- `role`: `Role` enum (`ADMIN` | `EMPLOYEE`, default: `EMPLOYEE`)
- `status`: `AccountStatus` enum (`PENDING` | `APPROVED` | `REJECTED`, default: `PENDING`)
- `department`: `String` (`VarChar(100)`, default: `"Engineering"`)
- `createdAt`, `updatedAt`: `DateTime`

#### 2. `attendances` (`Attendance`)
Tracks daily check-in/check-out records and automatically calculates hours worked.
- `id`: `Int` (Primary Key, Auto-increment)
- `userId`: `Int` (Foreign Key → `users.id`, `onDelete: Cascade`)
- `date`: `DateTime` (`@db.Date`)
- `checkInTime`: `DateTime`
- `checkOutTime`: `DateTime?`
- `totalHours`: `Float?`
- `status`: `AttendanceStatus` enum (`CHECKED_IN` | `PRESENT` | `HALF_DAY` | `SHORT_HOURS`)
- **Constraint:** `@@unique([userId, date])` — prevents duplicate check-ins on the same day at the database level (race-condition safe via Prisma `P2002`).

#### 3. `leave_requests` (`LeaveRequest`)
Manages employee leave applications and admin approval workflows.
- `id`: `Int` (Primary Key, Auto-increment)
- `userId`: `Int` (Foreign Key → `users.id`, `onDelete: Cascade`)
- `leaveType`: `LeaveType` enum (`SICK` | `CASUAL` | `ANNUAL`, default: `CASUAL`)
- `startDate`: `DateTime` (`@db.Date`)
- `endDate`: `DateTime` (`@db.Date`)
- `reason`: `String` (`Text`)
- `status`: `LeaveStatus` enum (`PENDING` | `APPROVED` | `REJECTED`, default: `PENDING`)
- `appliedAt`, `updatedAt`: `DateTime`

### Relations Summary
- **`User` → `Attendance` (One-to-Many):** One user can have multiple daily attendance records; deleting a user cascades to their attendance records.
- **`User` → `LeaveRequest` (One-to-Many):** One user can submit multiple leave requests; deleting a user cascades to their leave requests.

---

## Authentication & Security

- **Password Hashing:** Passwords are salted and hashed using `bcryptjs` before storage.
- **JWT Authentication:** Protected routes require `Authorization: Bearer <token>` verified in `authMiddleware.js`.
- **Admin Approval Workflow:** Public signups (`POST /api/auth/register`) are created as `EMPLOYEE` with `status: PENDING`. Only `APPROVED` users can log in and access protected APIs.
- **Role-Based Access Control (RBAC):** `requireRole(["ADMIN"])` restricts administrative endpoints (user approvals, all attendance logs, leave approvals).
- **Input Validation:** Every request body is validated with **Zod** schemas (`validate.js` middleware) before reaching controllers.
- **Hardening:** `helmet` security headers, configurable `cors`, `express-rate-limit` on `/api/auth/login` (max 10 attempts per 15 minutes), and centralized Prisma error handling (`P2002`, `P2025`).

---

## Express API Routes

Base URL: `/api`

### Health Check
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Server health status & timestamp |

### Authentication & Users (`/api/auth`)
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Submit new employee registration (`PENDING` approval) |
| `POST` | `/api/auth/login` | Public (Rate-limited) | Authenticate `APPROVED` user & issue JWT |
| `GET` | `/api/auth/me` | Authenticated | Get logged-in user's profile |
| `GET` | `/api/auth/users` | Admin | List all users (optional `?status=PENDING\|APPROVED\|REJECTED`) |
| `POST` | `/api/auth/users` | Admin | Directly create an `APPROVED` user |
| `PATCH` | `/api/auth/users/:id/status` | Admin | Approve or reject a pending user (`APPROVED` / `REJECTED`) |

### Attendance (`/api/attendance`)
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/attendance/check-in` | Authenticated | Mark daily check-in (atomic unique constraint) |
| `POST` | `/api/attendance/check-out` | Authenticated | Mark check-out, compute `totalHours` & status |
| `GET` | `/api/attendance/today` | Authenticated | Get today's check-in/check-out status |
| `GET` | `/api/attendance/my` | Authenticated | Paginated attendance history (`?page=1&limit=15`) |
| `GET` | `/api/attendance/summary` | Authenticated / Admin | Monthly attendance analytics (`?month=YYYY-MM`, `?userId=`) |
| `GET` | `/api/attendance/all` | Admin | View all staff attendance (`?date=YYYY-MM-DD`, `?department=`) |

### Leave Requests (`/api/leaves`)
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/leaves` | Authenticated | Apply for leave (`SICK`, `CASUAL`, `ANNUAL`) |
| `GET` | `/api/leaves/my` | Authenticated | Paginated list of own leave requests (`?status=`) |
| `GET` | `/api/leaves` | Admin | List all leave requests (`?status=`) |
| `GET` | `/api/leaves/:id` | Owner / Admin | Get single leave request by ID |
| `PUT` | `/api/leaves/:id` | Owner | Edit own `PENDING` leave request |
| `PATCH` | `/api/leaves/:id/status` | Admin | Approve or reject a `PENDING` leave request |
| `DELETE` | `/api/leaves/:id` | Owner (`PENDING`) / Admin | Delete a leave request |

---

## Local Development Setup

### 1. Backend
```bash
cd backend
cp .env.example .env   # Add your PostgreSQL DATABASE_URL & JWT_SECRET
npm install
npx prisma db push
node prisma/seed.js
npm run dev
```

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```

### Demo Credentials (Seeded)
| Role | Email | Password |
| --- | --- | --- |
| **Admin** | `admin@gmail.com` | `Admin@123` |
| **Employee** | `kshitij@gmail.com` | `Employee@123` |
| **Employee** | `prakhar@gmail.com` | `Employee@123` |

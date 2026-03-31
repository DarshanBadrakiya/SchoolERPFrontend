// src/routes/index.jsx
import { createBrowserRouter, Navigate } from "react-router-dom";
import AppLayout from "@/components/layout/AppLayout";
import ProtectedRoute from "./ProtectedRoute";

// Auth
import LoginPage from "@/pages/auth/LoginPage";
import ChangePasswordPage from "@/pages/auth/ChangePasswordPage";
import ForgotPasswordPage from "@/pages/auth/ForgotPasswordPage";
import ResetPasswordPage from "@/pages/auth/ResetPasswordPage";

// Dashboard
import DashboardPage from "@/pages/dashboard/DashboardPage";

// Users
import UsersPage from "@/pages/users/UsersPage";

// Students
import StudentListPage from "@/pages/students/StudentListPage";
import StudentDetailPage from "@/pages/students/StudentDetailPage";
import StudentFormPage from "@/pages/students/StudentFormPage";

// Teachers
import TeacherListPage from "@/pages/teachers/TeacherListPage";
import TeacherDetailPage from "@/pages/teachers/TeacherDetailPage";
import TeacherFormPage from "@/pages/teachers/TeacherFormPage";

// Attendance
import AttendanceListPage from "@/pages/attendance/AttendanceListPage";
import AttendanceDetailPage from "@/pages/attendance/AttendanceDetailPage";
import MarkAttendancePage from "@/pages/attendance/MarkAttendancePage";
import EditAttendancePage from "@/pages/attendance/EditAttendancePage";

// Fees
import FeeListPage from "@/pages/fees/FeeListPage";
import FeeDetailPage from "@/pages/fees/FeeDetailPage";
import RecordPaymentPage from "@/pages/fees/RecordPaymentPage";
import AssignFeePage from "@/pages/fees/AssignFeePage";
import FeeStructurePage from "@/pages/fees/FeeStructurePage";
import FeeOverduePage from "@/pages/fees/FeeOverduePage";

// Timetable
import TimetableListPage from "@/pages/timetable/TimetableListPage";
import TimetableDetailPage from "@/pages/timetable/TimetableDetailPage";
import TimetableFormPage from "@/pages/timetable/TimetableFormPage";

// Exams
import ExamListPage from "@/pages/exams/ExamListPage";
import ExamDetailPage from "@/pages/exams/ExamDetailPage";
import ExamFormPage from "@/pages/exams/ExamFormPage";
import EnterResultsPage from "@/pages/exams/EnterResultsPage";

// Academic
import AcademicYearsPage from "@/pages/academic/AcademicYearsPage";
import ClassesPage from "@/pages/academic/ClassesPage";
import SubjectsPage from "@/pages/academic/SubjectsPage";

// Communication
import AnnouncementsPage from "@/pages/communication/AnnouncementsPage";
import MessagesPage from "@/pages/communication/MessagesPage";

import StudentPortalPage from "@/pages/portal/StudentPortalPage";
import ParentPortalPage from "@/pages/portal/ParentPortalPage";

const router = createBrowserRouter([
  // ── Public routes (no auth required) ──────────────────────
  { path: "/login", element: <LoginPage /> },
  { path: "/forgot-password", element: <ForgotPasswordPage /> },
  { path: "/reset-password/:token", element: <ResetPasswordPage /> },
  {
    path: "/unauthorized",
    element: (
      <div className="flex items-center justify-center h-screen text-gray-500">
        Unauthorized Access
      </div>
    ),
  },

  // ── Protected routes (auth required) ──────────────────────
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { path: "/", element: <DashboardPage /> },
          { path: "/change-password", element: <ChangePasswordPage /> },

          // User Management (super_admin / admin only)
          { path: "/users", element: <UsersPage /> },

          // Students
          { path: "/students", element: <StudentListPage /> },
          { path: "/students/new", element: <StudentFormPage /> },
          { path: "/students/:id", element: <StudentDetailPage /> },
          { path: "/students/:id/edit", element: <StudentFormPage /> },

          // Teachers
          { path: "/teachers", element: <TeacherListPage /> },
          { path: "/teachers/new", element: <TeacherFormPage /> },
          { path: "/teachers/:id", element: <TeacherDetailPage /> },
          { path: "/teachers/:id/edit", element: <TeacherFormPage /> },

          // Attendance
          { path: "/attendance", element: <AttendanceListPage /> },
          { path: "/attendance/mark", element: <MarkAttendancePage /> },
          { path: "/attendance/:id", element: <AttendanceDetailPage /> },
          { path: "/attendance/:id/edit", element: <EditAttendancePage /> },

          // Fees — specific before /:id
          { path: "/fees", element: <FeeListPage /> },
          { path: "/fees/structures", element: <FeeStructurePage /> },
          { path: "/fees/overdue", element: <FeeOverduePage /> },
          { path: "/fees/assign", element: <AssignFeePage /> },
          { path: "/fees/:id", element: <FeeDetailPage /> },
          { path: "/fees/:id/pay", element: <RecordPaymentPage /> },

          // Timetable
          { path: "/timetable", element: <TimetableListPage /> },
          { path: "/timetable/create", element: <TimetableFormPage /> },
          { path: "/timetable/:id", element: <TimetableDetailPage /> },
          { path: "/timetable/:id/edit", element: <TimetableFormPage /> },

          // Exams — specific before /:id
          { path: "/exams", element: <ExamListPage /> },
          { path: "/exams/create", element: <ExamFormPage /> },
          { path: "/exams/results", element: <Navigate to="/exams" replace /> },
          { path: "/exams/:id", element: <ExamDetailPage /> },
          { path: "/exams/:id/edit", element: <ExamFormPage /> },
          { path: "/exams/:id/enter-results", element: <EnterResultsPage /> },

          // Academic
          { path: "/academic/years", element: <AcademicYearsPage /> },
          { path: "/academic/classes", element: <ClassesPage /> },
          { path: "/academic/subjects", element: <SubjectsPage /> },

          // Communication
          { path: "/communication/announcements", element: <AnnouncementsPage /> },
          { path: "/communication/messages", element: <MessagesPage /> },


          { path: "/portal/student", element: <StudentPortalPage /> },
          { path: "/portal/parent", element: <ParentPortalPage /> },
        ],
      },
    ],
  },
]);

export default router;
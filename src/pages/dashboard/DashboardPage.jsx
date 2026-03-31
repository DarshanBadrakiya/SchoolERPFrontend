import { useNavigate } from "react-router-dom";
import {
  GraduationCap, UserCheck, DollarSign, FileText,
  Megaphone, AlertCircle, CheckCircle, BookOpen,
  Calendar, ClipboardList, ArrowRight, Users,
} from "lucide-react";
import {
  AreaChart, Area, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell,
} from "recharts";
import { useGetStudentsQuery } from "@/features/students/studentApi";
import { useGetTeachersQuery } from "@/features/teachers/teacherApi";
import { useGetAllExamsQuery } from "@/features/exams/examApi";
import { useGetAllAnnouncementsQuery } from "@/features/communication/communicationApi";
import { useGetAllAcademicYearsQuery, useGetAllClassesQuery } from "@/features/academic/academicApi";
import { useGetAllPaymentsQuery, useGetOverdueFeesQuery, useGetStudentFeeReportQuery } from "@/features/fees/feeApi";
import { useGetAttendanceQuery, useGetStudentAttendanceReportQuery } from "@/features/attendance/attendanceApi";
import { useAuth } from "@/hooks/useAuth";
import { usePermission } from "@/hooks/usePermission";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { format, subDays } from "date-fns";

// ── Helpers ───────────────────────────────────────────────
const fmt = (n) => new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(n || 0);
const fmtCurrency = (n) => `₹${fmt(n)}`;
const COLORS = ["#10b981", "#ef4444", "#f59e0b", "#3b82f6", "#8b5cf6"];

const STATUS_BADGE = {
  upcoming:         "bg-blue-100 text-blue-700",
  ongoing:          "bg-green-100 text-green-700",
  completed:        "bg-gray-100 text-gray-600",
  results_declared: "bg-emerald-100 text-emerald-700",
  cancelled:        "bg-red-100 text-red-600",
};

// ── Shared sub-components ─────────────────────────────────
const Card = ({ children, className = "" }) => (
  <div className={`bg-white border border-gray-200 rounded-xl p-5 ${className}`}>{children}</div>
);

const SectionHeader = ({ title, action }) => (
  <div className="flex items-center justify-between mb-4">
    <h2 className="text-sm font-bold text-gray-800">{title}</h2>
    {action}
  </div>
);

const ViewAllBtn = ({ to }) => {
  const navigate = useNavigate();
  return (
    <Button size="sm" variant="ghost" className="h-7 text-xs text-blue-600 px-2"
      onClick={() => navigate(to)}>
      View all <ArrowRight className="w-3 h-3 ml-1" />
    </Button>
  );
};

const StatTile = ({ icon: Icon, label, value, sub, color = "blue", onClick }) => {
  const styles = {
    blue:   { wrap: "border-blue-100",   bg: "bg-blue-50",   icon: "text-blue-600" },
    green:  { wrap: "border-green-100",  bg: "bg-green-50",  icon: "text-green-600" },
    yellow: { wrap: "border-yellow-100", bg: "bg-yellow-50", icon: "text-yellow-600" },
    red:    { wrap: "border-red-100",    bg: "bg-red-50",    icon: "text-red-600" },
    purple: { wrap: "border-purple-100", bg: "bg-purple-50", icon: "text-purple-600" },
    teal:   { wrap: "border-teal-100",   bg: "bg-teal-50",   icon: "text-teal-600" },
  };
  const s = styles[color] || styles.blue;
  return (
    <div onClick={onClick}
      className={`bg-white border ${s.wrap} rounded-xl p-4 flex items-center gap-3 ${onClick ? "cursor-pointer hover:shadow-md transition-shadow" : ""}`}>
      <div className={`w-11 h-11 ${s.bg} rounded-xl flex items-center justify-center flex-shrink-0`}>
        <Icon className={`w-5 h-5 ${s.icon}`} />
      </div>
      <div className="min-w-0">
        <p className="text-xs text-gray-500">{label}</p>
        <p className="text-xl font-bold text-gray-900 leading-tight">{value}</p>
        {sub && <p className="text-xs text-gray-400 truncate">{sub}</p>}
      </div>
    </div>
  );
};

const AnnouncementList = ({ announcements, navigate }) => (
  announcements.length === 0 ? (
    <div className="flex flex-col items-center py-8 text-gray-400">
      <Megaphone className="w-7 h-7 mb-2 opacity-30" />
      <p className="text-xs">No announcements</p>
    </div>
  ) : (
    <div className="space-y-2">
      {announcements.slice(0, 5).map((ann) => (
        <div key={ann._id}
          className="p-3 rounded-lg bg-gray-50 hover:bg-purple-50 cursor-pointer transition-colors"
          onClick={() => navigate("/communication/announcements")}>
          <div className="flex gap-2 items-start">
            {ann.isPinned && <span className="text-xs mt-0.5 flex-shrink-0">📌</span>}
            <div className="min-w-0">
              <p className="text-xs font-semibold text-gray-900 truncate">{ann.title}</p>
              <p className="text-xs text-gray-400 line-clamp-1">{ann.content}</p>
              <p className="text-xs text-gray-300 mt-0.5 capitalize">
                {ann.type} · {format(new Date(ann.publishAt || ann.createdAt), "dd MMM")}
              </p>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
);

const ExamList = ({ exams, navigate }) => (
  exams.length === 0 ? (
    <div className="flex flex-col items-center py-8 text-gray-400">
      <FileText className="w-7 h-7 mb-2 opacity-30" />
      <p className="text-xs">No exams</p>
    </div>
  ) : (
    <div className="space-y-2">
      {exams.slice(0, 5).map((exam) => (
        <div key={exam._id}
          className="flex items-center justify-between p-3 rounded-lg bg-gray-50 hover:bg-blue-50 cursor-pointer transition-colors"
          onClick={() => navigate(`/exams/${exam._id}`)}>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-gray-900 truncate">{exam.name}</p>
            <p className="text-xs text-gray-400">Class {exam.class}</p>
          </div>
          <Badge className={`${STATUS_BADGE[exam.status] || "bg-gray-100 text-gray-600"} text-xs ml-2 flex-shrink-0 border-0 capitalize`}>
            {exam.status?.replace("_", " ")}
          </Badge>
        </div>
      ))}
    </div>
  )
);

const AttendanceDonut = ({ pct, present, absent, total }) => (
  <div className="flex flex-col items-center py-2">
    <div className="relative w-28 h-28">
      <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
        <circle cx="50" cy="50" r="40" fill="none" stroke="#f0f0f0" strokeWidth="10" />
        <circle cx="50" cy="50" r="40" fill="none"
          stroke={pct >= 75 ? "#10b981" : pct >= 60 ? "#f59e0b" : "#ef4444"}
          strokeWidth="10"
          strokeDasharray={`${pct * 2.51} 251`}
          strokeLinecap="round" />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-bold text-gray-900">{pct}%</span>
      </div>
    </div>
    <p className={`text-xs mt-2 font-medium ${pct >= 75 ? "text-green-600" : "text-red-500"}`}>
      {pct >= 75 ? "✓ Good standing" : "⚠ Below 75%"}
    </p>
    <div className="flex gap-4 mt-3 text-center">
      <div><p className="font-bold text-green-600 text-sm">{present}</p><p className="text-xs text-gray-400">Present</p></div>
      <div className="w-px bg-gray-200" />
      <div><p className="font-bold text-red-500 text-sm">{absent}</p><p className="text-xs text-gray-400">Absent</p></div>
      <div className="w-px bg-gray-200" />
      <div><p className="font-bold text-gray-600 text-sm">{total}</p><p className="text-xs text-gray-400">Total</p></div>
    </div>
  </div>
);

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
};

// ═══════════════════════════════════════════════════
// ADMIN DASHBOARD — full school overview
// ═══════════════════════════════════════════════════
const AdminDashboard = ({ user }) => {
  const navigate = useNavigate();
  const { can } = usePermission();

  const { data: studentData }     = useGetStudentsQuery({ limit: 1 });
  const { data: teacherData }     = useGetTeachersQuery({ limit: 1 });
  const { data: examData }        = useGetAllExamsQuery({ limit: 5, status: "upcoming" });
  const { data: announcementData }= useGetAllAnnouncementsQuery({ limit: 5 });
  const { data: yearsData }       = useGetAllAcademicYearsQuery();
  const { data: classData }       = useGetAllClassesQuery({});
  const { data: paymentData }     = useGetAllPaymentsQuery({ limit: 5 });
  const { data: overdueData }     = useGetOverdueFeesQuery({ limit: 1 });
  const { data: attendanceData }  = useGetAttendanceQuery({ limit: 200 });

  const totalStudents  = studentData?.data?.pagination?.total || 0;
  const totalTeachers  = teacherData?.data?.pagination?.total || 0;
  const totalClasses   = classData?.data?.length || 0;
  const activeYear     = yearsData?.data?.find((y) => y.isActive);
  const recentPayments = paymentData?.data?.payments || [];
  const overdueCount   = overdueData?.data?.pagination?.totalItems || 0;
  const recentExams    = examData?.data?.exams || [];
  const announcements  = announcementData?.data?.announcements || [];
  const records        = attendanceData?.data?.records || [];

  const last7 = Array.from({ length: 7 }, (_, i) => {
    const date = subDays(new Date(), 6 - i);
    const ds   = format(date, "yyyy-MM-dd");
    const recs = records.filter((r) => {
      if (!r.date) return false;
      return format(new Date(r.date), "yyyy-MM-dd") === ds;
    });
    return {
      day: format(date, "EEE"),
      present: recs.reduce((s, r) => s + (r.summary?.present || 0), 0),
      absent:  recs.reduce((s, r) => s + (r.summary?.absent || 0), 0),
    };
  });

  const paid    = recentPayments.filter((p) => p.status === "paid").length;
  const pending = recentPayments.filter((p) => p.status === "pending").length;
  const partial = recentPayments.filter((p) => p.status === "partial").length;
  const feeChart = [
    { name: "Paid",    value: paid    || 1 },
    { name: "Pending", value: pending || 0 },
    { name: "Partial", value: partial || 0 },
  ].filter((d) => d.value > 0);

  return (
    <div className="space-y-5">
      {/* Banner */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-700 rounded-2xl p-6 text-white">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-xl font-bold">{greeting()}, {user?.firstName}! 👋</h1>
            <p className="text-blue-100 text-sm mt-1">
              {activeYear ? `${activeYear.name} · ` : ""}{format(new Date(), "EEEE, dd MMMM yyyy")}
            </p>
          </div>
          <div className="flex items-center gap-2 text-blue-100 text-sm bg-blue-500/30 rounded-lg px-3 py-1.5">
            <CheckCircle className="w-4 h-4 text-blue-300" /> System operational
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatTile icon={GraduationCap} label="Total Students" value={fmt(totalStudents)} color="blue"  sub={activeYear?.name}         onClick={() => navigate("/students")} />
        <StatTile icon={UserCheck}     label="Total Teachers" value={fmt(totalTeachers)} color="green" sub="Active staff"              onClick={() => navigate("/teachers")} />
        <StatTile icon={BookOpen}      label="Classes"        value={fmt(totalClasses)}  color="purple" sub="All academic years"        onClick={() => navigate("/academic/classes")} />
        <StatTile icon={AlertCircle}   label="Overdue Fees"   value={fmt(overdueCount)}  color="red"   sub="Pending collection"        onClick={() => navigate("/fees/overdue")} />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <SectionHeader title="Attendance — Last 7 Days" action={<ViewAllBtn to="/attendance" />} />
          <ResponsiveContainer width="100%" height={190}>
            <AreaChart data={last7} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="pGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="aGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#ef4444" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="day" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid #e5e7eb" }} />
              <Area type="monotone" dataKey="present" stroke="#3b82f6" strokeWidth={2} fill="url(#pGrad)" name="Present" />
              <Area type="monotone" dataKey="absent"  stroke="#ef4444" strokeWidth={2} fill="url(#aGrad)" name="Absent" />
            </AreaChart>
          </ResponsiveContainer>
        </Card>

        <Card>
          <SectionHeader title="Fee Status (Recent)" action={<ViewAllBtn to="/fees" />} />
          <ResponsiveContainer width="100%" height={150}>
            <PieChart>
              <Pie data={feeChart} cx="50%" cy="50%" innerRadius={40} outerRadius={65} paddingAngle={3} dataKey="value">
                {feeChart.map((_, i) => <Cell key={i} fill={COLORS[i]} />)}
              </Pie>
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
            </PieChart>
          </ResponsiveContainer>
          <div className="flex justify-center gap-3 flex-wrap mt-1">
            {feeChart.map((d, i) => (
              <div key={d.name} className="flex items-center gap-1.5 text-xs text-gray-600">
                <span className="w-2 h-2 rounded-full" style={{ background: COLORS[i] }} />
                {d.name} ({d.value})
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card>
          <SectionHeader title="Upcoming Exams" action={<ViewAllBtn to="/exams" />} />
          <ExamList exams={recentExams} navigate={navigate} />
        </Card>

        <Card>
          <SectionHeader title="Recent Payments" action={<ViewAllBtn to="/fees" />} />
          {recentPayments.length === 0 ? (
            <div className="flex flex-col items-center py-8 text-gray-400">
              <DollarSign className="w-7 h-7 mb-2 opacity-30" /><p className="text-xs">No recent payments</p>
            </div>
          ) : (
            <div className="space-y-2">
              {recentPayments.slice(0, 5).map((p) => (
                <div key={p._id}
                  className="flex items-center justify-between p-3 rounded-lg bg-gray-50 hover:bg-green-50 cursor-pointer transition-colors"
                  onClick={() => navigate(`/fees/${p._id}`)}>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-gray-900 truncate">
                      {p.student?.user?.firstName} {p.student?.user?.lastName}
                    </p>
                    <p className="text-xs text-gray-400">{p.student?.admissionNumber}</p>
                  </div>
                  <div className="text-right ml-2 flex-shrink-0">
                    <p className="text-xs font-bold">{fmtCurrency(p.paidAmount)}</p>
                    <Badge className={`text-xs border-0 capitalize ${
                      p.status === "paid" ? "bg-green-100 text-green-700"
                      : p.status === "partial" ? "bg-yellow-100 text-yellow-700"
                      : "bg-red-100 text-red-600"}`}>{p.status}</Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <SectionHeader title="Announcements" action={<ViewAllBtn to="/communication/announcements" />} />
          <AnnouncementList announcements={announcements} navigate={navigate} />
        </Card>
      </div>

      {/* Quick actions */}
      <Card>
        <h2 className="text-sm font-bold text-gray-800 mb-3">Quick Actions</h2>
        <div className="flex flex-wrap gap-2">
          {can("student:create") && (
            <Button variant="outline" size="sm" onClick={() => navigate("/students/new")} className="h-8 text-xs">
              <GraduationCap className="w-3.5 h-3.5 mr-1.5 text-blue-500" /> Enroll Student
            </Button>
          )}
          {can("attendance:create") && (
            <Button variant="outline" size="sm" onClick={() => navigate("/attendance/mark")} className="h-8 text-xs">
              <ClipboardList className="w-3.5 h-3.5 mr-1.5 text-green-500" /> Mark Attendance
            </Button>
          )}
          {can("fees:create") && (
            <Button variant="outline" size="sm" onClick={() => navigate("/fees/assign")} className="h-8 text-xs">
              <DollarSign className="w-3.5 h-3.5 mr-1.5 text-yellow-500" /> Assign Fee
            </Button>
          )}
          {can("exam:create") && (
            <Button variant="outline" size="sm" onClick={() => navigate("/exams/create")} className="h-8 text-xs">
              <FileText className="w-3.5 h-3.5 mr-1.5 text-purple-500" /> Create Exam
            </Button>
          )}
          {can("communication:create") && (
            <Button variant="outline" size="sm" onClick={() => navigate("/communication/announcements")} className="h-8 text-xs">
              <Megaphone className="w-3.5 h-3.5 mr-1.5 text-red-500" /> Announcement
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
};

// ═══════════════════════════════════════════════════
// TEACHER DASHBOARD — attendance focus + their exams
// ═══════════════════════════════════════════════════
const TeacherDashboard = ({ user }) => {
  const navigate = useNavigate();

  const { data: announcementData } = useGetAllAnnouncementsQuery({ limit: 5 });
  const { data: examData }         = useGetAllExamsQuery({ limit: 10 });
  const { data: attendanceData }   = useGetAttendanceQuery({ limit: 200 });
  const { data: studentData }      = useGetStudentsQuery({ limit: 1 });

  const announcements  = announcementData?.data?.announcements || [];
  const allExams       = examData?.data?.exams || [];
  const upcomingExams  = allExams.filter((e) => ["upcoming", "ongoing"].includes(e.status));
  const totalStudents  = studentData?.data?.pagination?.total || 0;
  const records        = attendanceData?.data?.records || [];

  const todayStr      = format(new Date(), "yyyy-MM-dd");
  const todayRecs     = records.filter((r) => r.date && format(new Date(r.date), "yyyy-MM-dd") === todayStr);
  const todayPresent  = todayRecs.reduce((s, r) => s + (r.summary?.present || 0), 0);
  const todayAbsent   = todayRecs.reduce((s, r) => s + (r.summary?.absent || 0), 0);
  const todayTotal    = todayPresent + todayAbsent;
  const attendancePct = todayTotal > 0 ? Math.round((todayPresent / todayTotal) * 100) : 0;

  const last7 = Array.from({ length: 7 }, (_, i) => {
    const date = subDays(new Date(), 6 - i);
    const ds   = format(date, "yyyy-MM-dd");
    const recs = records.filter((r) => r.date && format(new Date(r.date), "yyyy-MM-dd") === ds);
    return {
      day: format(date, "EEE"),
      present: recs.reduce((s, r) => s + (r.summary?.present || 0), 0),
      absent:  recs.reduce((s, r) => s + (r.summary?.absent || 0), 0),
    };
  });

  return (
    <div className="space-y-5">
      <div className="bg-gradient-to-r from-emerald-600 to-teal-600 rounded-2xl p-6 text-white">
        <h1 className="text-xl font-bold">{greeting()}, {user?.firstName}! 👋</h1>
        <p className="text-emerald-100 text-sm mt-1">{format(new Date(), "EEEE, dd MMMM yyyy")}</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatTile icon={Users}         label="Total Students"  value={fmt(totalStudents)} color="blue" />
        <StatTile icon={ClipboardList} label="Today Present"   value={todayPresent}       color="green" sub={`of ${todayTotal} students`} onClick={() => navigate("/attendance")} />
        <StatTile icon={AlertCircle}   label="Today Absent"    value={todayAbsent}        color="red"   sub="Needs follow-up"            onClick={() => navigate("/attendance")} />
        <StatTile icon={FileText}      label="Active Exams"    value={upcomingExams.length} color="purple" onClick={() => navigate("/exams")} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <SectionHeader title="Attendance — Last 7 Days" action={<ViewAllBtn to="/attendance" />} />
          <ResponsiveContainer width="100%" height={190}>
            <BarChart data={last7} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="day" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid #e5e7eb" }} />
              <Bar dataKey="present" fill="#10b981" radius={[3, 3, 0, 0]} name="Present" />
              <Bar dataKey="absent"  fill="#ef4444" radius={[3, 3, 0, 0]} name="Absent" />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card>
          <SectionHeader title="Today's Attendance" />
          <AttendanceDonut pct={attendancePct} present={todayPresent} absent={todayAbsent} total={todayTotal} />
          <Button size="sm" className="w-full mt-3 h-8 text-xs" onClick={() => navigate("/attendance/mark")}>
            <ClipboardList className="w-3.5 h-3.5 mr-1.5" /> Mark Attendance
          </Button>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <SectionHeader title="Upcoming Exams" action={<ViewAllBtn to="/exams" />} />
          <ExamList exams={upcomingExams} navigate={navigate} />
        </Card>
        <Card>
          <SectionHeader title="Announcements" action={<ViewAllBtn to="/communication/announcements" />} />
          <AnnouncementList announcements={announcements} navigate={navigate} />
        </Card>
      </div>

      <Card>
        <h2 className="text-sm font-bold text-gray-800 mb-3">Quick Actions</h2>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => navigate("/attendance/mark")} className="h-8 text-xs">
            <ClipboardList className="w-3.5 h-3.5 mr-1.5 text-green-500" /> Mark Attendance
          </Button>
          <Button variant="outline" size="sm" onClick={() => navigate("/exams")} className="h-8 text-xs">
            <FileText className="w-3.5 h-3.5 mr-1.5 text-purple-500" /> View Exams
          </Button>
          <Button variant="outline" size="sm" onClick={() => navigate("/timetable")} className="h-8 text-xs">
            <Calendar className="w-3.5 h-3.5 mr-1.5 text-teal-500" /> Timetable
          </Button>
          <Button variant="outline" size="sm" onClick={() => navigate("/communication/messages")} className="h-8 text-xs">
            <Megaphone className="w-3.5 h-3.5 mr-1.5 text-blue-500" /> Messages
          </Button>
        </div>
      </Card>
    </div>
  );
};

// ═══════════════════════════════════════════════════
// STUDENT DASHBOARD — personal view only
// ═══════════════════════════════════════════════════
const StudentDashboard = ({ user }) => {
  const navigate = useNavigate();

  // Find this student's record by matching user._id
  const { data: allStudentsData } = useGetStudentsQuery({ limit: 500 });
  const allStudents = allStudentsData?.data?.students || [];
  const myStudent   = allStudents.find(
    (s) => s.user?._id === user?._id || s.user?.email === user?.email
  );

  const { data: announcementData }      = useGetAllAnnouncementsQuery({ limit: 5 });
  const { data: examData }              = useGetAllExamsQuery({ limit: 10 });
  const { data: attendanceReportData }  = useGetStudentAttendanceReportQuery(
    { studentId: myStudent?._id }, { skip: !myStudent?._id }
  );
  const { data: feeData } = useGetStudentFeeReportQuery(
    myStudent?._id, { skip: !myStudent?._id }
  );

  const announcements  = announcementData?.data?.announcements || [];
  const allExams       = examData?.data?.exams || [];
  const myExams        = allExams.filter((e) =>
    !e.class || e.class === myStudent?.class || ["upcoming", "results_declared"].includes(e.status)
  );

  const report     = attendanceReportData?.data;
  const totalDays  = report?.stats?.total || 0;
  const present    = (report?.stats?.present || 0) + (report?.stats?.late || 0);
  const absent     = report?.stats?.absent || 0;
  const pct        = totalDays > 0 ? Math.round((present / totalDays) * 100) : 0;

  const feeSummary = feeData?.data?.summary || {};
  const feePayments = feeData?.data?.payments || [];
  const totalFee = feeSummary.totalFees || 0;
  const paidFee  = feeSummary.totalPaid  || 0;
  const dueFee   = feeSummary.totalDue   || 0;
  const hasOverdue = feePayments.some((f) => f.dueAmount > 0 && f.status !== "paid");

  return (
    <div className="space-y-5">
      {/* Banner */}
      <div className="bg-gradient-to-r from-violet-600 to-purple-600 rounded-2xl p-6 text-white">
        <div className="flex items-start justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-xl font-bold">{greeting()}, {user?.firstName}! 👋</h1>
            <p className="text-purple-100 text-sm mt-1">{format(new Date(), "EEEE, dd MMMM yyyy")}</p>
          </div>
          {myStudent && (
            <div className="bg-white/20 rounded-xl px-4 py-2 text-sm text-right">
              <p className="font-semibold">Class {myStudent.class} – {myStudent.section}</p>
              <p className="text-purple-200 text-xs">{myStudent.admissionNumber}</p>
            </div>
          )}
        </div>
      </div>

      {/* Stats — only MY data */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatTile icon={ClipboardList} label="My Attendance"  value={`${pct}%`}            color="green"  sub={`${present}/${totalDays} days`}         onClick={() => navigate("/attendance")} />
        <StatTile icon={AlertCircle}   label="Days Absent"    value={absent}                color="red"    sub="This year" />
        <StatTile icon={DollarSign}    label="Fee Due"        value={fmtCurrency(dueFee)}   color={hasOverdue ? "red" : "yellow"} sub={hasOverdue ? "⚠ Overdue" : "Pending"} onClick={() => navigate("/fees")} />
        <StatTile icon={FileText}      label="Exams"          value={myExams.length}        color="purple" sub="Upcoming / results"                     onClick={() => navigate("/exams")} />
      </div>

      {/* Personal charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Attendance donut */}
        <Card>
          <SectionHeader title="My Attendance" />
          <AttendanceDonut pct={pct} present={present} absent={absent} total={totalDays} />
        </Card>

        {/* Fee breakdown */}
        <Card>
          <SectionHeader title="My Fee Status" action={<ViewAllBtn to="/fees" />} />
          <div className="space-y-3 mt-1">
            {[
              { label: "Total",  value: totalFee, color: "bg-blue-400",  pct: 100 },
              { label: "Paid",   value: paidFee,  color: "bg-green-500", pct: totalFee ? (paidFee / totalFee) * 100 : 0 },
              { label: "Due",    value: dueFee,   color: dueFee > 0 ? "bg-red-400" : "bg-gray-200", pct: totalFee ? (dueFee / totalFee) * 100 : 0 },
            ].map((row) => (
              <div key={row.label}>
                <div className="flex justify-between text-xs text-gray-500 mb-1">
                  <span>{row.label}</span>
                  <span className={`font-semibold ${row.label === "Due" && dueFee > 0 ? "text-red-500" : row.label === "Paid" ? "text-green-600" : "text-gray-800"}`}>
                    {fmtCurrency(row.value)}
                  </span>
                </div>
                <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div className={`h-full ${row.color} rounded-full transition-all`} style={{ width: `${row.pct}%` }} />
                </div>
              </div>
            ))}
          </div>
          {feePayments.length > 0 && (
            <div className="mt-3 pt-3 border-t border-gray-100 space-y-2">
              {feePayments.map((f) => (
                <div key={f._id} className="flex items-center justify-between">
                  <p className="text-xs text-gray-600 truncate">{f.feeStructure?.name || "Fee"}</p>
                  <Badge className={`text-xs border-0 capitalize ml-2 flex-shrink-0 ${
                    f.status === "paid"    ? "bg-green-100 text-green-700"
                    : f.status === "partial" ? "bg-yellow-100 text-yellow-700"
                    : "bg-red-100 text-red-600"}`}>{f.status}</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* My exams */}
        <Card>
          <SectionHeader title="My Exams" action={<ViewAllBtn to="/exams" />} />
          <ExamList exams={myExams} navigate={navigate} />
        </Card>
      </div>

      {/* Announcements — school-wide but targeted to student role */}
      <Card>
        <SectionHeader title="Announcements" action={<ViewAllBtn to="/communication/announcements" />} />
        <AnnouncementList announcements={announcements} navigate={navigate} />
      </Card>
    </div>
  );
};

// ═══════════════════════════════════════════════════
// ROOT — pick dashboard by role
// ═══════════════════════════════════════════════════
const DashboardPage = () => {
  const { user } = useAuth();

  if (user?.role === "student" || user?.role === "parent") return <StudentDashboard user={user} />;
  if (user?.role === "teacher")                              return <TeacherDashboard user={user} />;
  return <AdminDashboard user={user} />;
};

export default DashboardPage;
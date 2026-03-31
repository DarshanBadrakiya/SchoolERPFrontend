// src/pages/portal/ParentPortalPage.jsx
import { useState } from "react";
import {
  Users, CheckCircle, XCircle, DollarSign,
  FileText, Bell, AlertCircle, ChevronDown,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useGetStudentsQuery } from "@/features/students/studentApi";
import { useGetStudentAttendanceReportQuery } from "@/features/attendance/attendanceApi";
import { useGetStudentFeeReportQuery } from "@/features/fees/feeApi";
import { useGetAllExamsQuery } from "@/features/exams/examApi";
import { useGetAllAnnouncementsQuery } from "@/features/communication/communicationApi";
import LoadingSpinner from "@/components/common/LoadingSpinner";
import { Badge } from "@/components/ui/badge";
import { format, isAfter, parseISO } from "date-fns";

// ── Child card with its own data fetching ────────────────────────
const ChildCard = ({ student, isExpanded, onToggle }) => {
  const [activeTab, setActiveTab] = useState("overview");

  const { data: attData,  isLoading: attLoading }  = useGetStudentAttendanceReportQuery(
    { studentId: student._id }, { skip: !isExpanded }
  );
  const { data: feeData,  isLoading: feeLoading }  = useGetStudentFeeReportQuery(
    student._id, { skip: !isExpanded }
  );
  const { data: examsData } = useGetAllExamsQuery({ limit: 50 }, { skip: !isExpanded });

  const attStats   = attData?.data?.stats    || {};
  const feeSummary = feeData?.data?.summary  || {};
  const allExams   = examsData?.data?.exams  || [];

  const total   = attStats.total   || 0;
  const present = attStats.present || 0;
  const attPct  = total > 0 ? Math.round((present / total) * 100) : 0;

  const now = new Date();
  const upcomingExams = allExams
    .filter((e) => e.startDate && isAfter(parseISO(e.startDate), now))
    .slice(0, 3);

  return (
    <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
      {/* Child header */}
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between p-4 hover:bg-gray-50 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-lg shrink-0">
            {student.firstName?.[0]}{student.lastName?.[0]}
          </div>
          <div className="text-left">
            <p className="font-semibold text-gray-900">
              {student.firstName} {student.lastName}
            </p>
            <div className="flex items-center gap-2 flex-wrap">
              {student.rollNumber && (
                <span className="text-xs text-gray-400">Roll #{student.rollNumber}</span>
              )}
              {student.class?.name && (
                <span className="text-xs text-blue-500">{student.class.name}</span>
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {/* Quick stats */}
          <div className="hidden sm:flex items-center gap-4 mr-2">
            <div className="text-center">
              <p className={`text-sm font-bold ${attPct >= 75 ? "text-green-600" : "text-red-500"}`}>
                {attPct}%
              </p>
              <p className="text-[10px] text-gray-400">attendance</p>
            </div>
            <div className="text-center">
              <p className={`text-sm font-bold ${feeSummary.totalDue > 0 ? "text-red-500" : "text-green-600"}`}>
                ₹{((feeSummary.totalDue || 0) / 1000).toFixed(0)}k
              </p>
              <p className="text-[10px] text-gray-400">due</p>
            </div>
          </div>
          <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform ${isExpanded ? "rotate-180" : ""}`} />
        </div>
      </button>

      {/* Expanded content */}
      {isExpanded && (
        <div className="border-t border-gray-100 p-4 space-y-4">
          {/* Tabs */}
          <div className="flex gap-1 bg-gray-100 p-1 rounded-lg w-fit">
            {["overview", "attendance", "fees"].map((t) => (
              <button
                key={t}
                onClick={() => setActiveTab(t)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-all
                  ${activeTab === t ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"}`}
              >
                {t}
              </button>
            ))}
          </div>

          {/* Overview */}
          {activeTab === "overview" && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="bg-blue-50 rounded-xl p-3 text-center">
                <p className="text-xl font-bold text-blue-700">{total}</p>
                <p className="text-xs text-blue-500 mt-0.5">Total Days</p>
              </div>
              <div className={`rounded-xl p-3 text-center ${attPct >= 75 ? "bg-green-50" : "bg-red-50"}`}>
                <p className={`text-xl font-bold ${attPct >= 75 ? "text-green-700" : "text-red-600"}`}>{attPct}%</p>
                <p className={`text-xs mt-0.5 ${attPct >= 75 ? "text-green-500" : "text-red-400"}`}>Attendance</p>
              </div>
              <div className={`rounded-xl p-3 text-center ${feeSummary.totalDue > 0 ? "bg-red-50" : "bg-green-50"}`}>
                <p className={`text-xl font-bold ${feeSummary.totalDue > 0 ? "text-red-600" : "text-green-700"}`}>
                  ₹{((feeSummary.totalDue || 0) / 1000).toFixed(1)}k
                </p>
                <p className={`text-xs mt-0.5 ${feeSummary.totalDue > 0 ? "text-red-400" : "text-green-500"}`}>
                  Fee Due
                </p>
              </div>
              <div className="bg-purple-50 rounded-xl p-3 text-center">
                <p className="text-xl font-bold text-purple-700">{upcomingExams.length}</p>
                <p className="text-xs text-purple-500 mt-0.5">Upcoming Exams</p>
              </div>
            </div>
          )}

          {/* Attendance */}
          {activeTab === "attendance" && (
            attLoading ? <LoadingSpinner /> : (
              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { label: "Present", value: present,                color: "bg-green-50 text-green-700" },
                    { label: "Absent",  value: attStats.absent || 0,  color: "bg-red-50 text-red-600" },
                    { label: "Late",    value: attStats.late || 0,    color: "bg-yellow-50 text-yellow-600" },
                  ].map((s) => (
                    <div key={s.label} className={`${s.color} rounded-xl p-3 text-center`}>
                      <p className="text-xl font-bold">{s.value}</p>
                      <p className="text-xs mt-0.5 opacity-80">{s.label}</p>
                    </div>
                  ))}
                </div>
                <div>
                  <div className="flex justify-between text-xs text-gray-500 mb-1">
                    <span>Attendance rate</span>
                    <span className={`font-semibold ${attPct >= 75 ? "text-green-600" : "text-red-500"}`}>{attPct}%</span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-2.5">
                    <div
                      className={`h-2.5 rounded-full transition-all ${attPct >= 75 ? "bg-green-500" : "bg-red-500"}`}
                      style={{ width: `${attPct}%` }}
                    />
                  </div>
                  {attPct < 75 && (
                    <p className="text-xs text-red-500 mt-1.5 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      Below 75% — please discuss with the school
                    </p>
                  )}
                </div>
              </div>
            )
          )}

          {/* Fees */}
          {activeTab === "fees" && (
            feeLoading ? <LoadingSpinner /> : (
              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { label: "Total",  value: feeSummary.totalFees || 0, cls: "bg-gray-50 text-gray-700" },
                    { label: "Paid",   value: feeSummary.totalPaid || 0, cls: "bg-green-50 text-green-700" },
                    { label: "Due",    value: feeSummary.totalDue  || 0, cls: feeSummary.totalDue > 0 ? "bg-red-50 text-red-600" : "bg-green-50 text-green-700" },
                  ].map((s) => (
                    <div key={s.label} className={`${s.cls} rounded-xl p-3 text-center`}>
                      <p className="text-sm font-bold">₹{(s.value / 1000).toFixed(1)}k</p>
                      <p className="text-xs mt-0.5 opacity-80">{s.label}</p>
                    </div>
                  ))}
                </div>
                {feeSummary.totalFees > 0 && (
                  <div>
                    <div className="w-full bg-gray-100 rounded-full h-2.5">
                      <div
                        className="h-2.5 bg-green-500 rounded-full"
                        style={{ width: `${Math.min(100, Math.round(((feeSummary.totalPaid || 0) / feeSummary.totalFees) * 100))}%` }}
                      />
                    </div>
                    <p className="text-xs text-gray-400 mt-1">
                      {Math.round(((feeSummary.totalPaid || 0) / feeSummary.totalFees) * 100)}% paid
                    </p>
                  </div>
                )}
                {feeSummary.totalDue > 0 && (
                  <div className="bg-red-50 border border-red-100 rounded-lg p-3">
                    <p className="text-xs text-red-600 font-medium">
                      ⚠️ ₹{(feeSummary.totalDue).toLocaleString()} payment pending
                    </p>
                    <p className="text-xs text-red-400 mt-0.5">Please contact the school accounts office</p>
                  </div>
                )}
              </div>
            )
          )}
        </div>
      )}
    </div>
  );
};

// ── Parent Portal Main ────────────────────────────────────────────
const ParentPortalPage = () => {
  const { user } = useAuth();
  const [expandedId, setExpandedId] = useState(null);

  const { data: studentsData, isLoading } = useGetStudentsQuery({ limit: 200 });
  const { data: announcementsData }       = useGetAllAnnouncementsQuery({ limit: 5 });

  const allStudents = studentsData?.data?.students || [];
  // Find children linked to this parent
  const myChildren = allStudents.filter(
    (s) =>
      s.parentContact?.email === user?.email ||
      s.parent?._id === user?._id ||
      s.parent?.email === user?.email
  );

  const announcements = announcementsData?.data?.announcements ||
    (Array.isArray(announcementsData?.data) ? announcementsData.data : []);

  if (isLoading) return <LoadingSpinner />;

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      {/* Header banner */}
      <div className="bg-gradient-to-r from-indigo-600 to-purple-600 rounded-2xl p-5 md:p-6 text-white">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-white/20 flex items-center justify-center text-2xl font-bold shrink-0">
            {user?.firstName?.[0]}{user?.lastName?.[0]}
          </div>
          <div>
            <h1 className="text-xl md:text-2xl font-bold">
              Welcome, {user?.firstName}
            </h1>
            <p className="text-sm text-white/70 mt-0.5">
              {myChildren.length > 0
                ? `Monitoring ${myChildren.length} child${myChildren.length > 1 ? "ren" : ""}`
                : "Parent Portal"}
            </p>
          </div>
        </div>
      </div>

      {/* No children linked */}
      {myChildren.length === 0 && (
        <div className="flex flex-col items-center justify-center py-12 text-center bg-white rounded-xl border border-gray-200">
          <AlertCircle className="w-12 h-12 text-amber-400 mb-3" />
          <h3 className="font-semibold text-gray-800 mb-1">No children linked</h3>
          <p className="text-sm text-gray-500">
            Your account hasn't been linked to any student records yet. Please contact the school admin.
          </p>
        </div>
      )}

      {/* Children cards */}
      {myChildren.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">
            Your Children
          </h2>
          {myChildren.map((child) => (
            <ChildCard
              key={child._id}
              student={child}
              isExpanded={expandedId === child._id}
              onToggle={() => setExpandedId(expandedId === child._id ? null : child._id)}
            />
          ))}
        </div>
      )}

      {/* Announcements */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-3 border-b border-gray-100">
          <Bell className="w-4 h-4 text-blue-500" />
          <h3 className="font-semibold text-sm text-gray-800">School Announcements</h3>
        </div>
        <div className="divide-y divide-gray-50">
          {announcements.length === 0 ? (
            <p className="text-xs text-gray-400 text-center py-6">No announcements</p>
          ) : announcements.map((a) => (
            <div key={a._id} className="px-4 py-3">
              <div className="flex items-start gap-2">
                {a.isPinned && <span className="text-sm mt-0.5">📌</span>}
                <div>
                  <p className="text-sm font-medium text-gray-800">{a.title}</p>
                  <p className="text-xs text-gray-400 mt-0.5 line-clamp-2">{a.content}</p>
                  <p className="text-[10px] text-gray-300 mt-1">
                    {a.createdAt ? format(new Date(a.createdAt), "dd MMM yyyy") : ""}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ParentPortalPage;
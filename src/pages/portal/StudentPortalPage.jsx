// src/pages/portal/StudentPortalPage.jsx
import { useState } from "react";
import {
  CheckCircle, XCircle, DollarSign, FileText,
  Bell, AlertCircle, Loader2,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useGetMyStudentQuery } from "@/features/students/studentApi";
import { useGetStudentAttendanceReportQuery } from "@/features/attendance/attendanceApi";
import { useGetStudentFeeReportQuery } from "@/features/fees/feeApi";
import { useGetAllExamsQuery } from "@/features/exams/examApi";
import { useGetAllAnnouncementsQuery } from "@/features/communication/communicationApi";
import LoadingSpinner from "@/components/common/LoadingSpinner";
import { Badge } from "@/components/ui/badge";
import { format, isAfter, parseISO } from "date-fns";

const StatCard = ({ icon: Icon, label, value, sub, color = "blue" }) => {
  const colors = {
    blue:   "bg-blue-50 text-blue-600",
    green:  "bg-green-50 text-green-600",
    red:    "bg-red-50 text-red-600",
    yellow: "bg-yellow-50 text-yellow-600",
    purple: "bg-purple-50 text-purple-600",
  };
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4 flex items-center gap-4">
      <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${colors[color]}`}>
        <Icon className="w-5 h-5" />
      </div>
      <div className="min-w-0">
        <p className="text-2xl font-bold text-gray-900 leading-none">{value}</p>
        <p className="text-xs text-gray-500 mt-0.5">{label}</p>
        {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
      </div>
    </div>
  );
};

const AttendanceGauge = ({ percent }) => {
  const r = 36, c = 2 * Math.PI * r;
  const fill = (percent / 100) * c;
  const color = percent >= 75 ? "#16a34a" : percent >= 50 ? "#d97706" : "#dc2626";
  return (
    <div className="relative flex items-center justify-center w-24 h-24">
      <svg width="96" height="96" className="-rotate-90 absolute">
        <circle cx="48" cy="48" r={r} fill="none" stroke="#ffffff30" strokeWidth="8" />
        <circle
          cx="48" cy="48" r={r} fill="none"
          stroke="white" strokeWidth="8"
          strokeDasharray={`${fill} ${c}`}
          strokeLinecap="round"
        />
      </svg>
      <div className="flex flex-col items-center">
        <span className="text-lg font-bold text-white">{percent}%</span>
        <span className="text-[10px] text-white/70">present</span>
      </div>
    </div>
  );
};

const StudentPortalPage = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("overview");

  // Directly fetch THIS student's own profile via /students/me
  const { data: myStudentData, isLoading: studentLoading, error: studentError } = useGetMyStudentQuery();

  const myStudent  = myStudentData?.data;
  const studentId  = myStudent?._id;

  const { data: attData,  isLoading: attLoading }  = useGetStudentAttendanceReportQuery(
    { studentId }, { skip: !studentId }
  );
  const { data: feeData,  isLoading: feeLoading }  = useGetStudentFeeReportQuery(
    studentId, { skip: !studentId }
  );
  const { data: examsData }         = useGetAllExamsQuery({ limit: 50 });
  const { data: announcementsData } = useGetAllAnnouncementsQuery({ limit: 5 });

  if (studentLoading) return <LoadingSpinner />;

  // Not linked
  if (studentError || !myStudent) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-center p-6">
        <AlertCircle className="w-12 h-12 text-amber-400 mb-3" />
        <h3 className="font-semibold text-gray-800 mb-1">Student profile not linked</h3>
        <p className="text-sm text-gray-500 max-w-sm">
          Your account hasn't been linked to a student record yet. Please contact your school admin.
        </p>
        <p className="text-xs text-gray-400 mt-2">
          Admin needs to create a student record and select your user account.
        </p>
      </div>
    );
  }

  const attStats    = attData?.data?.stats    || {};
  const attRecords  = attData?.data?.records  || [];
  const feeSummary  = feeData?.data?.summary  || {};
  const feePayments = feeData?.data?.payments || [];

  const total   = attStats.total   || 0;
  const present = attStats.present || 0;
  const absent  = attStats.absent  || 0;
  const late    = attStats.late    || 0;
  const attPct  = total > 0 ? Math.round((present / total) * 100) : 0;

  const allExams = examsData?.data?.exams || [];
  const now = new Date();
  const upcomingExams = allExams
    .filter((e) => e.startDate && isAfter(parseISO(e.startDate), now))
    .slice(0, 5);

  const announcements = announcementsData?.data?.announcements ||
    (Array.isArray(announcementsData?.data) ? announcementsData.data : []);

  const className = myStudent.class?.name || myStudent.class || "";
  const section   = myStudent.class?.section || myStudent.section || "";

  const tabs = ["overview", "attendance", "fees", "exams"];

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      {/* Profile banner */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-2xl p-5 md:p-6 text-white">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-white/20 flex items-center justify-center text-2xl font-bold shrink-0">
            {myStudent.user?.firstName?.[0] || myStudent.firstName?.[0]}
            {myStudent.user?.lastName?.[0]  || myStudent.lastName?.[0]}
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="text-xl md:text-2xl font-bold">
              {myStudent.user?.firstName || myStudent.firstName}{" "}
              {myStudent.user?.lastName  || myStudent.lastName}
            </h1>
            <div className="flex flex-wrap items-center gap-2 mt-1.5">
              {myStudent.rollNumber && (
                <span className="text-xs bg-white/20 px-2 py-0.5 rounded-full">
                  Roll #{myStudent.rollNumber}
                </span>
              )}
              {myStudent.admissionNumber && (
                <span className="text-xs bg-white/20 px-2 py-0.5 rounded-full">
                  Adm #{myStudent.admissionNumber}
                </span>
              )}
              {(className || section) && (
                <span className="text-xs bg-white/20 px-2 py-0.5 rounded-full">
                  {className}{section ? ` - ${section}` : ""}
                </span>
              )}
            </div>
          </div>
          <div className="shrink-0">
            <AttendanceGauge percent={attPct} />
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 p-1 rounded-xl w-fit overflow-x-auto">
        {tabs.map((t) => (
          <button
            key={t}
            onClick={() => setActiveTab(t)}
            className={`px-4 py-2 text-sm font-medium rounded-lg capitalize transition-all whitespace-nowrap
              ${activeTab === t ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"}`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* ── OVERVIEW ── */}
      {activeTab === "overview" && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <StatCard icon={CheckCircle} label="Attendance" value={`${attPct}%`}
              sub={`${present}/${total} days`} color={attPct >= 75 ? "green" : "red"} />
            <StatCard icon={XCircle}    label="Days Absent" value={absent} color="red" />
            <StatCard icon={DollarSign} label="Fee Due"
              value={`₹${(feeSummary.totalDue || 0).toLocaleString()}`}
              sub={`of ₹${(feeSummary.totalFees || 0).toLocaleString()}`}
              color={feeSummary.totalDue > 0 ? "yellow" : "green"} />
            <StatCard icon={FileText} label="Upcoming Exams" value={upcomingExams.length} color="purple" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
              <div className="flex items-center gap-2 px-4 py-3 border-b border-gray-100">
                <Bell className="w-4 h-4 text-blue-500" />
                <h3 className="font-semibold text-sm text-gray-800">Announcements</h3>
              </div>
              <div className="divide-y divide-gray-50">
                {announcements.length === 0 ? (
                  <p className="text-xs text-gray-400 text-center py-6">No announcements</p>
                ) : announcements.slice(0, 4).map((a) => (
                  <div key={a._id} className="px-4 py-3">
                    <p className="text-sm font-medium text-gray-800 line-clamp-1">{a.title}</p>
                    <p className="text-xs text-gray-400 mt-0.5 line-clamp-2">{a.content}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
              <div className="flex items-center gap-2 px-4 py-3 border-b border-gray-100">
                <FileText className="w-4 h-4 text-purple-500" />
                <h3 className="font-semibold text-sm text-gray-800">Upcoming Exams</h3>
              </div>
              <div className="divide-y divide-gray-50">
                {upcomingExams.length === 0 ? (
                  <p className="text-xs text-gray-400 text-center py-6">No upcoming exams</p>
                ) : upcomingExams.map((e) => (
                  <div key={e._id} className="px-4 py-3">
                    <p className="text-sm font-medium text-gray-800">{e.title}</p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {e.startDate ? format(parseISO(e.startDate), "dd MMM yyyy") : "TBD"}
                      {e.subject?.name && ` · ${e.subject.name}`}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── ATTENDANCE ── */}
      {activeTab === "attendance" && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { label: "Total Days", value: total,   cls: "bg-blue-50 text-blue-700" },
              { label: "Present",    value: present, cls: "bg-green-50 text-green-700" },
              { label: "Absent",     value: absent,  cls: "bg-red-50 text-red-600" },
              { label: "Late",       value: late,    cls: "bg-yellow-50 text-yellow-600" },
            ].map((s) => (
              <div key={s.label} className={`${s.cls} rounded-xl p-4 text-center`}>
                <p className="text-2xl font-bold">{s.value}</p>
                <p className="text-xs mt-1 opacity-70">{s.label}</p>
              </div>
            ))}
          </div>

          <div className="bg-white border border-gray-200 rounded-xl p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-medium text-gray-700">Overall Attendance</span>
              <span className={`text-sm font-bold ${attPct >= 75 ? "text-green-600" : "text-red-500"}`}>
                {attPct}%
              </span>
            </div>
            <div className="w-full bg-gray-100 rounded-full h-3">
              <div
                className={`h-3 rounded-full transition-all duration-700 ${attPct >= 75 ? "bg-green-500" : "bg-red-500"}`}
                style={{ width: `${attPct}%` }}
              />
            </div>
            <p className="text-xs text-gray-400 mt-2">
              {attPct < 75
                ? `⚠️ Below 75% — you need more attendance to meet the minimum requirement`
                : "✅ Attendance is on track"}
            </p>
          </div>

          <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-gray-100">
              <h3 className="font-semibold text-sm text-gray-800">Recent Records</h3>
            </div>
            {attLoading ? (
              <div className="py-8 flex justify-center"><LoadingSpinner /></div>
            ) : attRecords.length === 0 ? (
              <p className="text-xs text-gray-400 text-center py-8">No attendance records found</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="text-left px-4 py-2.5 text-xs text-gray-500 font-medium">Date</th>
                      <th className="text-left px-4 py-2.5 text-xs text-gray-500 font-medium">Status</th>
                      <th className="text-left px-4 py-2.5 text-xs text-gray-500 font-medium hidden md:table-cell">Remarks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {attRecords.slice(0, 20).map((r) => (
                      <tr key={r._id} className="hover:bg-gray-50">
                        <td className="px-4 py-2.5 text-gray-700">
                          {r.date ? format(new Date(r.date), "dd MMM yyyy") : "—"}
                        </td>
                        <td className="px-4 py-2.5">
                          <Badge className={`border-0 text-xs capitalize
                            ${r.status === "present" ? "bg-green-100 text-green-700"
                            : r.status === "absent"  ? "bg-red-100 text-red-600"
                            : "bg-yellow-100 text-yellow-700"}`}>
                            {r.status}
                          </Badge>
                        </td>
                        <td className="px-4 py-2.5 text-gray-400 text-xs hidden md:table-cell">
                          {r.remarks || "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── FEES ── */}
      {activeTab === "fees" && (
        <div className="space-y-4">
          {feeLoading ? <LoadingSpinner /> : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {[
                  { label: "Total Fees",  value: feeSummary.totalFees || 0, cls: "text-gray-700" },
                  { label: "Amount Paid", value: feeSummary.totalPaid || 0, cls: "text-green-600" },
                  { label: "Amount Due",  value: feeSummary.totalDue  || 0, cls: feeSummary.totalDue > 0 ? "text-red-500" : "text-green-600" },
                ].map((s) => (
                  <div key={s.label} className="bg-white border border-gray-200 rounded-xl p-5">
                    <p className={`text-2xl font-bold ${s.cls}`}>₹{(s.value).toLocaleString()}</p>
                    <p className="text-xs text-gray-500 mt-1">{s.label}</p>
                  </div>
                ))}
              </div>

              {feeSummary.totalFees > 0 && (
                <div className="bg-white border border-gray-200 rounded-xl p-5">
                  <div className="flex justify-between mb-2">
                    <span className="text-sm font-medium text-gray-700">Payment Progress</span>
                    <span className="text-sm font-bold text-green-600">
                      {Math.round(((feeSummary.totalPaid || 0) / feeSummary.totalFees) * 100)}%
                    </span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-3">
                    <div
                      className="h-3 bg-green-500 rounded-full transition-all duration-700"
                      style={{ width: `${Math.min(100, Math.round(((feeSummary.totalPaid || 0) / feeSummary.totalFees) * 100))}%` }}
                    />
                  </div>
                </div>
              )}

              <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
                <div className="px-4 py-3 border-b border-gray-100">
                  <h3 className="font-semibold text-sm text-gray-800">Payment History</h3>
                </div>
                {feePayments.length === 0 ? (
                  <p className="text-xs text-gray-400 text-center py-8">No payments recorded</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="text-left px-4 py-2.5 text-xs text-gray-500 font-medium">Date</th>
                          <th className="text-left px-4 py-2.5 text-xs text-gray-500 font-medium">Amount</th>
                          <th className="text-left px-4 py-2.5 text-xs text-gray-500 font-medium hidden md:table-cell">Method</th>
                          <th className="text-left px-4 py-2.5 text-xs text-gray-500 font-medium">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-50">
                        {feePayments.map((p) => (
                          <tr key={p._id} className="hover:bg-gray-50">
                            <td className="px-4 py-2.5 text-gray-700">
                              {p.paymentDate ? format(new Date(p.paymentDate), "dd MMM yyyy") : "—"}
                            </td>
                            <td className="px-4 py-2.5 font-semibold text-gray-800">
                              ₹{(p.amount || 0).toLocaleString()}
                            </td>
                            <td className="px-4 py-2.5 text-gray-500 capitalize hidden md:table-cell">
                              {p.paymentMethod || "—"}
                            </td>
                            <td className="px-4 py-2.5">
                              <Badge className={`border-0 text-xs capitalize
                                ${p.status === "paid"    ? "bg-green-100 text-green-700"
                                : p.status === "pending" ? "bg-yellow-100 text-yellow-700"
                                : "bg-red-100 text-red-600"}`}>
                                {p.status}
                              </Badge>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* ── EXAMS ── */}
      {activeTab === "exams" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-gray-100">
              <h3 className="font-semibold text-sm text-gray-800">Upcoming Exams</h3>
            </div>
            <div className="divide-y divide-gray-50">
              {upcomingExams.length === 0 ? (
                <p className="text-xs text-gray-400 text-center py-8">No upcoming exams</p>
              ) : upcomingExams.map((e) => (
                <div key={e._id} className="px-4 py-3">
                  <p className="text-sm font-medium text-gray-800">{e.title}</p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {e.startDate ? format(parseISO(e.startDate), "dd MMM yyyy, EEE") : "TBD"}
                    {e.subject?.name && ` · ${e.subject.name}`}
                  </p>
                  {e.totalMarks && (
                    <span className="text-xs text-purple-600 mt-1 inline-block">
                      {e.totalMarks} marks
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-gray-100">
              <h3 className="font-semibold text-sm text-gray-800">All Exams</h3>
            </div>
            <div className="divide-y divide-gray-50">
              {allExams.length === 0 ? (
                <p className="text-xs text-gray-400 text-center py-8">No exams found</p>
              ) : allExams.slice(0, 8).map((e) => {
                const isPast = e.startDate && !isAfter(parseISO(e.startDate), now);
                return (
                  <div key={e._id} className="px-4 py-3 flex items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-medium text-gray-800">{e.title}</p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        {e.startDate ? format(parseISO(e.startDate), "dd MMM yyyy") : "TBD"}
                      </p>
                    </div>
                    <Badge className={`border-0 text-xs shrink-0 ${isPast ? "bg-gray-100 text-gray-500" : "bg-blue-50 text-blue-600"}`}>
                      {isPast ? "Past" : "Upcoming"}
                    </Badge>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentPortalPage;
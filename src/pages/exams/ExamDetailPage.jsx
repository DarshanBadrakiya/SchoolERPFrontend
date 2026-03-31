import { useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  ArrowLeft, Pencil, FileText, BookOpen, Calendar,
  Clock, CheckCircle, XCircle, Trophy, Send,
} from "lucide-react";

import {
  useGetExamByIdQuery,
  useGetExamResultsQuery,
  useGetClassResultSummaryQuery,
  usePublishResultsMutation,
} from "@/features/exams/examApi";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import LoadingSpinner from "@/components/common/LoadingSpinner";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import { usePermission } from "@/hooks/usePermission";
import { format } from "date-fns";
import { toast } from "sonner";

const STATUS_CONFIG = {
  upcoming:         { label: "Upcoming",         color: "bg-blue-100 text-blue-700 border-blue-200" },
  ongoing:          { label: "Ongoing",           color: "bg-amber-100 text-amber-700 border-amber-200" },
  completed:        { label: "Completed",         color: "bg-gray-100 text-gray-600 border-gray-200" },
  results_declared: { label: "Results Declared",  color: "bg-emerald-100 text-emerald-700 border-emerald-200" },
  cancelled:        { label: "Cancelled",         color: "bg-red-100 text-red-600 border-red-200" },
};

const TYPE_LABELS = {
  unit_test: "Unit Test", mid_term: "Mid Term", final: "Final",
  pre_board: "Pre Board", board: "Board", internal: "Internal", practical: "Practical",
};

const GRADE_COLORS = {
  "A+": "text-emerald-700 bg-emerald-50",
  "A":  "text-emerald-600 bg-emerald-50",
  "B+": "text-blue-700 bg-blue-50",
  "B":  "text-blue-600 bg-blue-50",
  "C":  "text-amber-700 bg-amber-50",
  "D":  "text-orange-700 bg-orange-50",
  "F":  "text-red-700 bg-red-50",
};

const ExamDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { can } = usePermission();
  const [searchParams] = useSearchParams();
  // Auto-open results tab if navigated with ?tab=results
  const [tab, setTab] = useState(searchParams.get("tab") === "results" ? "results" : "overview");
  const [showPublish, setShowPublish] = useState(false);
  const [resultPage, setResultPage] = useState(1);

  const { data: examData, isLoading } = useGetExamByIdQuery(id);
  const { data: resultsData, isLoading: resultsLoading } = useGetExamResultsQuery(
    { examId: id, page: resultPage, limit: 20 },
    { skip: tab !== "results" }
  );
  const { data: summaryData } = useGetClassResultSummaryQuery(id, {
    skip: tab !== "results",
  });

  const [publishResults, { isLoading: publishing }] = usePublishResultsMutation();

  const exam = examData?.data;
  const results = resultsData?.data?.results || [];
  const resultPagination = resultsData?.data?.pagination || {};
  const summary = summaryData?.data?.summary;

  const handlePublish = async () => {
    try {
      await publishResults(id).unwrap();
      toast.success("Results published to students");
      setShowPublish(false);
    } catch (err) {
      toast.error(err?.data?.message || "Failed to publish");
    }
  };

  if (isLoading) return <LoadingSpinner />;
  if (!exam) return <div className="text-center py-20 text-gray-500">Exam not found.</div>;

  const statusCfg = STATUS_CONFIG[exam.status] || STATUS_CONFIG.upcoming;
  // Can enter results for ongoing/completed exams (not cancelled or results_declared)
  const canEnterResults = ["ongoing", "completed"].includes(exam.status);
  // Publish when completed and results exist (backend sets status to results_declared after publish)
  const canPublish = exam.status === "completed" && results.length > 0;

  return (
    <div>
      {/* Back + Header */}
      <div className="flex items-center gap-3 mb-6">
        <Button variant="ghost" size="icon" className="h-9 w-9" onClick={() => navigate(-1)}>
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div className="flex-1">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-xl font-bold text-gray-900">{exam.name}</h1>
            <Badge className={statusCfg.color}>{statusCfg.label}</Badge>
            <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-full">
              {TYPE_LABELS[exam.type] || exam.type}
            </span>
          </div>
          <p className="text-sm text-gray-500 mt-0.5">
            Class {exam.class} · Sections: {exam.sections?.join(", ")} · {exam.academicYear}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {canEnterResults && can("exam:create") && (
            <Button size="sm" onClick={() => navigate(`/exams/${id}/enter-results`)}>
              <FileText className="w-4 h-4 mr-2" /> Enter Results
            </Button>
          )}
          {canPublish && can("exam:update") && (
            <Button size="sm" variant="outline" className="text-emerald-600 border-emerald-300 hover:bg-emerald-50"
              onClick={() => setShowPublish(true)}>
              <Send className="w-4 h-4 mr-2" /> Publish Results
            </Button>
          )}
          {exam.status !== "results_declared" && can("exam:update") && (
            <Button size="sm" variant="outline" onClick={() => navigate(`/exams/${id}/edit`)}>
              <Pencil className="w-4 h-4 mr-2" /> Edit
            </Button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 rounded-lg p-1 w-fit mb-6">
        {["overview", "results"].map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-all capitalize ${
              tab === t
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            {t === "results" ? "Results" : "Overview"}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Subject schedule */}
          <div className="lg:col-span-2 bg-white border border-gray-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100">
              <h2 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-blue-500" />
                Subject Schedule ({exam.subjects?.length} subjects)
              </h2>
            </div>
            <div className="divide-y divide-gray-100">
              {exam.subjects?.map((sub, i) => (
                <div key={i} className="px-5 py-4 flex items-center gap-4">
                  <div className="w-8 h-8 bg-blue-50 rounded-lg flex items-center justify-center flex-shrink-0">
                    <span className="text-xs font-bold text-blue-600">{i + 1}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-900 text-sm">{sub.subject}</p>
                    <div className="flex items-center gap-3 mt-1 text-xs text-gray-500">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {format(new Date(sub.date), "dd MMM yyyy")}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {sub.startTime} – {sub.endTime}
                      </span>
                      {sub.room && (
                        <span className="text-gray-400">{sub.room}</span>
                      )}
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-sm font-bold text-gray-900">{sub.totalMarks}</p>
                    <p className="text-xs text-gray-400">total marks</p>
                    <p className="text-xs text-amber-600">{sub.passingMarks} to pass</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Grading scale */}
          <div className="space-y-4">
            <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-100">
                <h2 className="text-sm font-semibold text-gray-700">Grading Scale</h2>
              </div>
              {exam.gradingScale?.length > 0 ? (
                <div className="divide-y divide-gray-100">
                  {exam.gradingScale.map((g, i) => (
                    <div key={i} className="px-5 py-3 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className={`text-sm font-bold px-2 py-0.5 rounded ${GRADE_COLORS[g.grade] || "text-gray-700 bg-gray-100"}`}>
                          {g.grade}
                        </span>
                        <span className="text-xs text-gray-500">{g.remark}</span>
                      </div>
                      <div className="text-right">
                        <p className="text-xs font-medium text-gray-700">{g.minPercentage}%–{g.maxPercentage}%</p>
                        <p className="text-xs text-gray-400">GP: {g.gradePoint}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="px-5 py-4 text-xs text-gray-400">No grading scale defined</p>
              )}
            </div>

            {/* Meta */}
            <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-3">
              <h2 className="text-sm font-semibold text-gray-700 mb-3">Details</h2>
              {[
                { label: "Created By", value: exam.createdBy ? `${exam.createdBy.firstName} ${exam.createdBy.lastName}` : "—" },
                { label: "Total Subjects", value: exam.subjects?.length || 0 },
                { label: "Total Marks", value: exam.subjects?.reduce((s, sub) => s + sub.totalMarks, 0) || 0 },
              ].map(({ label, value }) => (
                <div key={label} className="flex items-center justify-between text-sm">
                  <span className="text-gray-500">{label}</span>
                  <span className="font-medium text-gray-800">{value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === "results" && (
        <div className="space-y-4">
          {/* Summary — show when results tab is active, always attempt to load */}
          {(
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: "Total Students", value: summary?.totalStudents ?? "—", color: "text-blue-600 bg-blue-50" },
                { label: "Passed",         value: summary?.passed ?? "—",        color: "text-emerald-600 bg-emerald-50" },
                { label: "Failed",         value: summary?.failed ?? "—",        color: "text-red-600 bg-red-50" },
                { label: "Avg %",          value: summary?.averageScore != null ? `${summary.averageScore}%` : "—", color: "text-violet-600 bg-violet-50" },
              ].map(({ label, value, color }) => (
                <div key={label} className="bg-white border border-gray-200 rounded-xl p-4 flex items-center gap-3">
                  <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${color}`}>
                    <Trophy className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xl font-bold text-gray-900">{value}</p>
                    <p className="text-xs text-gray-500">{label}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Results Table */}
          <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-gray-700">
                Student Results {results.length > 0 && `(${resultPagination.totalItems || results.length})`}
              </h2>
              {can("exam:update") && canEnterResults && (
                <Button size="sm" variant="outline" onClick={() => navigate(`/exams/${id}/enter-results`)}>
                  <Pencil className="w-3.5 h-3.5 mr-1" /> Enter / Edit Results
                </Button>
              )}
            </div>

            {resultsLoading ? (
              <div className="p-8"><LoadingSpinner /></div>
            ) : results.length === 0 ? (
              <div className="p-10 text-center text-gray-400 text-sm">
                No results entered yet.
                {canEnterResults && can("exam:create") && (
                  <button
                    className="ml-2 text-blue-600 underline"
                    onClick={() => navigate(`/exams/${id}/enter-results`)}
                  >
                    Enter results
                  </button>
                )}
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[600px]">
                    <thead className="bg-gray-50 border-b border-gray-200">
                      <tr>
                        {["Rank", "Student", "Marks", "%", "Grade", "Status", "Published"].map((h) => (
                          <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {results.map((r, i) => {
                        const student = r.student;
                        const user = student?.user;
                        return (
                          <tr key={r._id} className="hover:bg-gray-50/50">
                            <td className="px-4 py-3">
                              <span className={`text-sm font-bold ${
                                r.rank === 1 ? "text-amber-500" :
                                r.rank === 2 ? "text-gray-400" :
                                r.rank === 3 ? "text-orange-600" : "text-gray-500"
                              }`}>
                                #{r.rank ?? i + 1}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <p className="text-sm font-medium text-gray-900">
                                {user?.firstName} {user?.lastName}
                              </p>
                              <p className="text-xs text-gray-400">{student?.admissionNumber}</p>
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-700">
                              {r.totalMarksObtained}/{r.totalMaxMarks}
                            </td>
                            <td className="px-4 py-3 text-sm font-semibold text-gray-800">
                              {r.percentage?.toFixed(1)}%
                            </td>
                            <td className="px-4 py-3">
                              <span className={`text-xs font-bold px-2 py-1 rounded ${GRADE_COLORS[r.grade] || "text-gray-600 bg-gray-100"}`}>
                                {r.grade || "—"}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              {r.isPassed ? (
                                <span className="flex items-center gap-1 text-xs text-emerald-600 font-medium">
                                  <CheckCircle className="w-3.5 h-3.5" /> Pass
                                </span>
                              ) : (
                                <span className="flex items-center gap-1 text-xs text-red-600 font-medium">
                                  <XCircle className="w-3.5 h-3.5" /> Fail
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3">
                              <span className={`text-xs px-2 py-0.5 rounded-full ${
                                r.isPublished
                                  ? "bg-emerald-100 text-emerald-700"
                                  : "bg-gray-100 text-gray-500"
                              }`}>
                                {r.isPublished ? "Yes" : "No"}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                {resultPagination.totalPages > 1 && (
                  <div className="px-5 py-3 border-t border-gray-100 flex items-center justify-between">
                    <span className="text-xs text-gray-500">
                      Page {resultPagination.currentPage} of {resultPagination.totalPages}
                    </span>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" disabled={resultPage === 1}
                        onClick={() => setResultPage(resultPage - 1)}>Previous</Button>
                      <Button variant="outline" size="sm" disabled={resultPage === resultPagination.totalPages}
                        onClick={() => setResultPage(resultPage + 1)}>Next</Button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={showPublish}
        onOpenChange={setShowPublish}
        title="Publish Results"
        description="This will make all entered results visible to students and parents. This action cannot be reversed."
        confirmText="Publish Results"
        variant="default"
        onConfirm={handlePublish}
        isLoading={publishing}
      />
    </div>
  );
};

export default ExamDetailPage;
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Plus, Eye, Trash2, Pencil, FileText, Calendar,
  Clock, CheckCircle, XCircle, AlertCircle, BookOpen,
} from "lucide-react";

import {
  useGetAllExamsQuery,
  useDeleteExamMutation,
} from "@/features/exams/examApi";
import PageHeader from "@/components/common/PageHeader";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import LoadingSpinner from "@/components/common/LoadingSpinner";
import EmptyState from "@/components/common/EmptyState";
import { usePermission } from "@/hooks/usePermission";
import { format } from "date-fns";
import { toast } from "sonner";

const CLASSES = ["1","2","3","4","5","6","7","8","9","10","11","12"];
const EXAM_TYPES = ["unit_test","mid_term","final","pre_board","board","internal","practical"];
const EXAM_STATUSES = ["upcoming","ongoing","completed","results_declared","cancelled"];

const STATUS_CONFIG = {
  upcoming:          { label: "Upcoming",          color: "bg-blue-100 text-blue-700 border-blue-200",    icon: Clock },
  ongoing:           { label: "Ongoing",           color: "bg-amber-100 text-amber-700 border-amber-200", icon: AlertCircle },
  completed:         { label: "Completed",         color: "bg-gray-100 text-gray-600 border-gray-200",    icon: CheckCircle },
  results_declared:  { label: "Results Declared",  color: "bg-emerald-100 text-emerald-700 border-emerald-200", icon: CheckCircle },
  cancelled:         { label: "Cancelled",         color: "bg-red-100 text-red-600 border-red-200",       icon: XCircle },
};

const TYPE_LABELS = {
  unit_test: "Unit Test", mid_term: "Mid Term", final: "Final",
  pre_board: "Pre Board", board: "Board", internal: "Internal", practical: "Practical",
};

const ExamListPage = () => {
  const navigate = useNavigate();
  const { can } = usePermission();

  const [filters, setFilters] = useState({ class: "", academicYear: "", type: "", status: "" });
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const queryParams = Object.fromEntries(
    Object.entries({ ...filters, page, limit: 12 }).filter(([, v]) => v !== "")
  );

  const { data, isLoading } = useGetAllExamsQuery(queryParams);
  const [deleteExam, { isLoading: deleting }] = useDeleteExamMutation();

  // Response: { data: { exams: [...], pagination: {} } }
  const exams = data?.data?.exams || [];
  const pagination = data?.data?.pagination || {};

  const handleDelete = async () => {
    try {
      await deleteExam(deleteTarget._id).unwrap();
      toast.success("Exam deleted");
    } catch (err) {
      toast.error(err?.data?.message || "Failed to delete");
    } finally {
      setDeleteTarget(null);
    }
  };

  const setFilter = (key, val) =>
    setFilters((p) => ({ ...p, [key]: val === "all" ? "" : val }));

  const clearFilters = () => setFilters({ class: "", academicYear: "", type: "", status: "" });
  const hasFilters = Object.values(filters).some(Boolean);

  return (
    <div>
      <PageHeader
        title="Exams"
        subtitle="Manage examinations and results"
        actions={
          can("exam:create") && (
            <Button onClick={() => navigate("/exams/create")}>
              <Plus className="w-4 h-4 mr-2" /> Create Exam
            </Button>
          )
        }
      />

      {/* Filters */}
      <div className="bg-white border border-gray-200 rounded-xl p-4 mb-6">
        <div className="flex flex-wrap gap-3 items-end">
          <div className="flex-1 min-w-[130px]">
            <label className="text-xs font-medium text-gray-500 mb-1 block">Class</label>
            <Select value={filters.class || "all"} onValueChange={(v) => setFilter("class", v)}>
              <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="All Classes" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Classes</SelectItem>
                {CLASSES.map((c) => <SelectItem key={c} value={c}>Class {c}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          <div className="flex-1 min-w-[130px]">
            <label className="text-xs font-medium text-gray-500 mb-1 block">Academic Year</label>
            <Input className="h-9 text-sm" placeholder="2024-2025"
              value={filters.academicYear}
              onChange={(e) => setFilter("academicYear", e.target.value)} />
          </div>

          <div className="flex-1 min-w-[130px]">
            <label className="text-xs font-medium text-gray-500 mb-1 block">Type</label>
            <Select value={filters.type || "all"} onValueChange={(v) => setFilter("type", v)}>
              <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="All Types" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                {EXAM_TYPES.map((t) => (
                  <SelectItem key={t} value={t}>{TYPE_LABELS[t]}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex-1 min-w-[130px]">
            <label className="text-xs font-medium text-gray-500 mb-1 block">Status</label>
            <Select value={filters.status || "all"} onValueChange={(v) => setFilter("status", v)}>
              <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="All Status" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                {EXAM_STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>{STATUS_CONFIG[s].label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {hasFilters && (
            <Button variant="ghost" size="sm" className="h-9" onClick={clearFilters}>Clear</Button>
          )}
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <LoadingSpinner />
      ) : exams.length === 0 ? (
        <EmptyState
          icon={<FileText className="w-10 h-10 text-gray-300" />}
          title="No exams found"
          description={hasFilters ? "Try adjusting your filters" : "Create your first exam to get started"}
          action={
            can("exam:create") && (
              <Button size="sm" onClick={() => navigate("/exams/create")}>
                <Plus className="w-4 h-4 mr-1" /> Create Exam
              </Button>
            )
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {exams.map((exam) => (
              <ExamCard
                key={exam._id}
                exam={exam}
                onView={() => navigate(`/exams/${exam._id}`)}
                onEdit={() => navigate(`/exams/${exam._id}/edit`)}
                onResults={() => navigate(`/exams/${exam._id}?tab=results`)}
                onDelete={() => setDeleteTarget(exam)}
                canEdit={can("exam:update")}
              />
            ))}
          </div>

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-6">
              <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage(page - 1)}>
                Previous
              </Button>
              <span className="text-sm text-gray-600">
                Page {pagination.currentPage} of {pagination.totalPages}
              </span>
              <Button variant="outline" size="sm" disabled={page === pagination.totalPages} onClick={() => setPage(page + 1)}>
                Next
              </Button>
            </div>
          )}
        </>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={() => setDeleteTarget(null)}
        title="Delete Exam"
        description={`Permanently delete "${deleteTarget?.name}"? All associated results will also be deleted. This cannot be undone.`}
        confirmText="Delete"
        variant="destructive"
        onConfirm={handleDelete}
        isLoading={deleting}
      />
    </div>
  );
};

// ─── Exam Card ─────────────────────────────────────────────────────────────────
const ExamCard = ({ exam, onView, onEdit, onResults, onDelete, canEdit }) => {
  const statusCfg = STATUS_CONFIG[exam.status] || STATUS_CONFIG.upcoming;
  const StatusIcon = statusCfg.icon;
  const earliestDate = exam.subjects?.reduce((min, s) => {
    const d = new Date(s.date);
    return !min || d < min ? d : min;
  }, null);
  const latestDate = exam.subjects?.reduce((max, s) => {
    const d = new Date(s.date);
    return !max || d > max ? d : max;
  }, null);

  return (
    <div className="bg-white border border-gray-200 rounded-xl overflow-hidden hover:shadow-md transition-shadow">
      {/* Header */}
      <div className="p-4 border-b border-gray-100">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <h3 className="font-bold text-gray-900 text-base truncate">{exam.name}</h3>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full font-medium">
                {TYPE_LABELS[exam.type] || exam.type}
              </span>
              <span className="text-xs text-gray-400">
                Class {exam.class} · {exam.sections?.join(", ")}
              </span>
            </div>
          </div>
          <Badge className={`${statusCfg.color} flex-shrink-0 flex items-center gap-1`}>
            <StatusIcon className="w-3 h-3" />
            {statusCfg.label}
          </Badge>
        </div>
      </div>

      {/* Info */}
      <div className="px-4 py-3 border-b border-gray-100 space-y-2">
        <div className="flex items-center gap-2 text-xs text-gray-500">
          <BookOpen className="w-3.5 h-3.5 flex-shrink-0 text-gray-400" />
          <span>{exam.subjects?.length || 0} subject{exam.subjects?.length !== 1 ? "s" : ""}</span>
          <span className="text-gray-300">·</span>
          <span className="text-gray-500">{exam.academicYear}</span>
        </div>

        {earliestDate && latestDate && (
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <Calendar className="w-3.5 h-3.5 flex-shrink-0 text-gray-400" />
            {earliestDate.toDateString() === latestDate.toDateString() ? (
              <span>{format(earliestDate, "dd MMM yyyy")}</span>
            ) : (
              <span>{format(earliestDate, "dd MMM")} – {format(latestDate, "dd MMM yyyy")}</span>
            )}
          </div>
        )}

        {exam.status === "results_declared" && exam.resultDeclaredAt && (
          <div className="flex items-center gap-2 text-xs text-emerald-600">
            <CheckCircle className="w-3.5 h-3.5 flex-shrink-0" />
            Results declared {format(new Date(exam.resultDeclaredAt), "dd MMM yyyy")}
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="px-4 py-3 flex items-center gap-2">
        <Button size="sm" variant="outline" className="h-8 text-xs flex-1" onClick={onView}>
          <Eye className="w-3.5 h-3.5 mr-1" /> View
        </Button>
        {(exam.status === "completed" || exam.status === "results_declared") && (
          <Button size="sm" variant="outline" className="h-8 text-xs flex-1 text-emerald-600 border-emerald-200 hover:bg-emerald-50" onClick={onResults}>
            <FileText className="w-3.5 h-3.5 mr-1" /> Results
          </Button>
        )}
        {canEdit && (
          <>
            {exam.status !== "results_declared" && (
              <Button size="icon" variant="ghost" className="h-8 w-8 text-gray-500 hover:bg-gray-100" onClick={onEdit}>
                <Pencil className="w-3.5 h-3.5" />
              </Button>
            )}
            <Button size="icon" variant="ghost" className="h-8 w-8 text-red-500 hover:bg-red-50" onClick={onDelete}>
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          </>
        )}
      </div>
    </div>
  );
};

export default ExamListPage;
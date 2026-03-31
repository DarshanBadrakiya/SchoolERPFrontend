import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Eye, Trash2, ToggleRight, Calendar, Pencil } from "lucide-react";

import {
  useGetAllTimetablesQuery,
  useDeactivateTimetableMutation,
  useDeleteTimetableMutation,
} from "@/features/timetable/timetableApi";
import PageHeader from "@/components/common/PageHeader";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import LoadingSpinner from "@/components/common/LoadingSpinner";
import EmptyState from "@/components/common/EmptyState";
import { usePermission } from "@/hooks/usePermission";
import { format } from "date-fns";
import { toast } from "sonner";

const CLASSES = ["1","2","3","4","5","6","7","8","9","10","11","12"];
const SECTIONS = ["A","B","C","D","E"];

const ALL_DAYS = ["Mon","Tue","Wed","Thu","Fri","Sat"];
const DAY_COLORS = [
  "bg-blue-50 border-blue-200 text-blue-700",
  "bg-violet-50 border-violet-200 text-violet-700",
  "bg-emerald-50 border-emerald-200 text-emerald-700",
  "bg-amber-50 border-amber-200 text-amber-700",
  "bg-rose-50 border-rose-200 text-rose-700",
  "bg-slate-50 border-slate-200 text-slate-700",
];

const TimetableListPage = () => {
  const navigate = useNavigate();
  const { can } = usePermission();

  const [filters, setFilters] = useState({
    class: "", section: "", academicYear: "", isActive: "",
  });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deactivateTarget, setDeactivateTarget] = useState(null);

  const queryParams = Object.fromEntries(
    Object.entries(filters).filter(([, v]) => v !== "")
  );

  const { data, isLoading } = useGetAllTimetablesQuery(queryParams);
  const [deactivate, { isLoading: deactivating }] = useDeactivateTimetableMutation();
  const [deleteTimetable, { isLoading: deleting }] = useDeleteTimetableMutation();

  // Backend: ApiResponse(200, timetablesArray) → RTK gives { data: [...] }
  const timetables = Array.isArray(data?.data) ? data.data : [];

  const handleDeactivate = async () => {
    try {
      await deactivate(deactivateTarget._id).unwrap();
      toast.success("Timetable deactivated");
    } catch (err) {
      toast.error(err?.data?.message || "Failed to deactivate");
    } finally {
      setDeactivateTarget(null);
    }
  };

  const handleDelete = async () => {
    try {
      await deleteTimetable(deleteTarget._id).unwrap();
      toast.success("Timetable deleted");
    } catch (err) {
      toast.error(err?.data?.message || "Failed to delete");
    } finally {
      setDeleteTarget(null);
    }
  };

  const setFilter = (key, value) =>
    setFilters((prev) => ({ ...prev, [key]: value === "all" ? "" : value }));

  const clearFilters = () =>
    setFilters({ class: "", section: "", academicYear: "", isActive: "" });

  const hasFilters = Object.values(filters).some(Boolean);

  return (
    <div>
      {/* FIX: PageHeader uses `actions` (plural), not `action` */}
      <PageHeader
        title="Timetable"
        subtitle="Manage weekly class schedules"
        actions={
          can("timetable:create") && (
            <Button onClick={() => navigate("/timetable/create")}>
              <Plus className="w-4 h-4 mr-2" /> Create Timetable
            </Button>
          )
        }
      />

      {/* Filters */}
      <div className="bg-white border border-gray-200 rounded-xl p-4 mb-6">
        <div className="flex flex-wrap gap-3 items-end">
          <div className="flex-1 min-w-[140px]">
            <label className="text-xs font-medium text-gray-500 mb-1 block">Class</label>
            <Select value={filters.class || "all"} onValueChange={(v) => setFilter("class", v)}>
              <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="All Classes" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Classes</SelectItem>
                {CLASSES.map((c) => <SelectItem key={c} value={c}>Class {c}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          <div className="flex-1 min-w-[120px]">
            <label className="text-xs font-medium text-gray-500 mb-1 block">Section</label>
            <Select value={filters.section || "all"} onValueChange={(v) => setFilter("section", v)}>
              <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="All Sections" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Sections</SelectItem>
                {SECTIONS.map((s) => <SelectItem key={s} value={s}>Section {s}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          <div className="flex-1 min-w-[140px]">
            <label className="text-xs font-medium text-gray-500 mb-1 block">Academic Year</label>
            <Input
              className="h-9 text-sm" placeholder="e.g. 2024-2025"
              value={filters.academicYear}
              onChange={(e) => setFilter("academicYear", e.target.value)}
            />
          </div>

          <div className="flex-1 min-w-[120px]">
            <label className="text-xs font-medium text-gray-500 mb-1 block">Status</label>
            <Select value={filters.isActive || "all"} onValueChange={(v) => setFilter("isActive", v)}>
              <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="All Status" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="true">Active</SelectItem>
                <SelectItem value="false">Inactive</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {hasFilters && (
            <Button variant="ghost" size="sm" className="h-9 text-sm" onClick={clearFilters}>Clear</Button>
          )}
        </div>
      </div>

      {isLoading ? (
        <LoadingSpinner />
      ) : timetables.length === 0 ? (
        <EmptyState
          icon={<Calendar className="w-10 h-10 text-gray-300" />}
          title="No timetables found"
          description={hasFilters ? "Try adjusting your filters" : "Create your first timetable to get started"}
          action={
            can("timetable:create") && (
              <Button size="sm" onClick={() => navigate("/timetable/create")}>
                <Plus className="w-4 h-4 mr-1" /> Create Timetable
              </Button>
            )
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {timetables.map((tt) => (
            <TimetableCard
              key={tt._id}
              timetable={tt}
              onView={() => navigate(`/timetable/${tt._id}`)}
              onEdit={() => navigate(`/timetable/${tt._id}/edit`)}
              onDeactivate={() => setDeactivateTarget(tt)}
              onDelete={() => setDeleteTarget(tt)}
              canEdit={can("timetable:update")}
            />
          ))}
        </div>
      )}

      <ConfirmDialog
        open={!!deactivateTarget}
        onOpenChange={() => setDeactivateTarget(null)}
        title="Deactivate Timetable"
        description={`Deactivate timetable for Class ${deactivateTarget?.class}-${deactivateTarget?.section}? It will no longer be the active schedule.`}
        confirmText="Deactivate"
        variant="default"
        onConfirm={handleDeactivate}
        isLoading={deactivating}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={() => setDeleteTarget(null)}
        title="Delete Timetable"
        description={`Permanently delete the timetable for Class ${deleteTarget?.class}-${deleteTarget?.section}? This cannot be undone.`}
        confirmText="Delete"
        variant="destructive"
        onConfirm={handleDelete}
        isLoading={deleting}
      />
    </div>
  );
};

// Note: list API uses .select("-schedule") so schedule is NOT in list response.
// Only metadata: class, section, academicYear, isActive, effectiveFrom, effectiveTo.
const TimetableCard = ({ timetable, onView, onEdit, onDeactivate, onDelete, canEdit }) => (
  <div className="bg-white border border-gray-200 rounded-xl overflow-hidden hover:shadow-md transition-shadow">
    <div className="p-4 border-b border-gray-100">
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-2xl font-bold text-gray-900">Class {timetable.class}</span>
            <span className="text-xl font-semibold text-gray-400">– {timetable.section}</span>
          </div>
          <p className="text-xs text-gray-500 font-medium">{timetable.academicYear}</p>
        </div>
        <Badge className={timetable.isActive
          ? "bg-emerald-100 text-emerald-700 border-emerald-200"
          : "bg-gray-100 text-gray-500 border-gray-200"
        }>
          {timetable.isActive ? "Active" : "Inactive"}
        </Badge>
      </div>
    </div>

    <div className="px-4 py-3 border-b border-gray-100">
      <div className="flex gap-1.5 mb-2">
        {ALL_DAYS.map((day, i) => (
          <span key={day} className={`px-2 py-1 rounded-md border text-xs font-semibold ${DAY_COLORS[i]}`}>
            {day}
          </span>
        ))}
      </div>
      <p className="text-xs text-gray-400">View schedule for full period details</p>
    </div>

    <div className="px-4 py-3 bg-gray-50 flex items-center gap-2 text-xs text-gray-500">
      <Calendar className="w-3.5 h-3.5 flex-shrink-0" />
      {timetable.effectiveFrom ? (
        <>Effective from{" "}
          <span className="font-medium text-gray-700">
            {format(new Date(timetable.effectiveFrom), "dd MMM yyyy")}
          </span>
        </>
      ) : (
        <span>No effective date set</span>
      )}
      {timetable.effectiveTo && (
        <span className="ml-auto">to {format(new Date(timetable.effectiveTo), "dd MMM yy")}</span>
      )}
    </div>

    <div className="px-4 py-3 flex items-center gap-2 border-t border-gray-100">
      <Button size="sm" variant="outline" className="h-8 text-xs flex-1" onClick={onView}>
        <Eye className="w-3.5 h-3.5 mr-1" /> View Schedule
      </Button>
      {canEdit && (
        <>
          <Button size="icon" variant="ghost" className="h-8 w-8 text-gray-500 hover:bg-gray-100" title="Edit" onClick={onEdit}>
            <Pencil className="w-3.5 h-3.5" />
          </Button>
          {timetable.isActive && (
            <Button size="icon" variant="ghost" className="h-8 w-8 text-amber-500 hover:bg-amber-50" title="Deactivate" onClick={onDeactivate}>
              <ToggleRight className="w-4 h-4" />
            </Button>
          )}
          <Button size="icon" variant="ghost" className="h-8 w-8 text-red-500 hover:bg-red-50" title="Delete" onClick={onDelete}>
            <Trash2 className="w-3.5 h-3.5" />
          </Button>
        </>
      )}
    </div>
  </div>
);

export default TimetableListPage;
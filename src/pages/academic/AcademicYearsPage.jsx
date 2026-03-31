import { useState } from "react";
import {
  Plus, Pencil, Trash2, CheckCircle, CalendarDays,
  ChevronDown, ChevronUp, X,
} from "lucide-react";
import {
  useGetAllAcademicYearsQuery,
  useCreateAcademicYearMutation,
  useUpdateAcademicYearMutation,
  useSetActiveAcademicYearMutation,
  useDeleteAcademicYearMutation,
  useAddHolidayMutation,
  useRemoveHolidayMutation,
} from "@/features/academic/academicApi";
import PageHeader from "@/components/common/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import LoadingSpinner from "@/components/common/LoadingSpinner";
import EmptyState from "@/components/common/EmptyState";
import { usePermission } from "@/hooks/usePermission";
import { format } from "date-fns";
import { toast } from "sonner";

const STATUS_COLORS = {
  active:    "bg-emerald-100 text-emerald-700 border-emerald-200",
  upcoming:  "bg-blue-100 text-blue-700 border-blue-200",
  completed: "bg-gray-100 text-gray-500 border-gray-200",
};

const HOLIDAY_TYPES = ["national", "regional", "school", "other"];

const emptyForm = { name: "", startDate: "", endDate: "", status: "upcoming" };
const emptyHoliday = { name: "", date: "", type: "school" };

const AcademicYearsPage = () => {
  const { can } = usePermission();
  const [showForm, setShowForm] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [activateTarget, setActivateTarget] = useState(null);
  const [expandedYear, setExpandedYear] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});

  // Holiday dialog
  const [holidayYearId, setHolidayYearId] = useState(null);
  const [holidayForm, setHolidayForm] = useState(emptyHoliday);

  const { data, isLoading } = useGetAllAcademicYearsQuery();
  const [createYear, { isLoading: creating }] = useCreateAcademicYearMutation();
  const [updateYear, { isLoading: updating }] = useUpdateAcademicYearMutation();
  const [setActive, { isLoading: activating }] = useSetActiveAcademicYearMutation();
  const [deleteYear, { isLoading: deleting }] = useDeleteAcademicYearMutation();
  const [addHoliday, { isLoading: addingHoliday }] = useAddHolidayMutation();
  const [removeHoliday] = useRemoveHolidayMutation();

  // Response: data.data = array directly
  const years = data?.data || [];

  const openCreate = () => {
    setEditTarget(null);
    setForm(emptyForm);
    setErrors({});
    setShowForm(true);
  };

  const openEdit = (year) => {
    setEditTarget(year);
    setForm({
      name: year.name,
      startDate: year.startDate?.split("T")[0] || "",
      endDate: year.endDate?.split("T")[0] || "",
      status: year.status,
    });
    setErrors({});
    setShowForm(true);
  };

  const validate = () => {
    const e = {};
    if (!form.name) e.name = "Required";
    if (!form.startDate) e.startDate = "Required";
    if (!form.endDate) e.endDate = "Required";
    if (form.startDate && form.endDate && form.endDate <= form.startDate)
      e.endDate = "End date must be after start date";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    try {
      if (editTarget) {
        await updateYear({ id: editTarget._id, ...form }).unwrap();
        toast.success("Academic year updated");
      } else {
        await createYear(form).unwrap();
        toast.success("Academic year created");
      }
      setShowForm(false);
    } catch (err) {
      toast.error(err?.data?.message || "Failed to save");
    }
  };

  const handleActivate = async () => {
    try {
      await setActive(activateTarget._id).unwrap();
      toast.success(`${activateTarget.name} is now the active academic year`);
    } catch (err) {
      toast.error(err?.data?.message || "Failed to activate");
    } finally {
      setActivateTarget(null);
    }
  };

  const handleDelete = async () => {
    try {
      await deleteYear(deleteTarget._id).unwrap();
      toast.success("Academic year deleted");
    } catch (err) {
      toast.error(err?.data?.message || "Failed to delete");
    } finally {
      setDeleteTarget(null);
    }
  };

  const handleAddHoliday = async () => {
    if (!holidayForm.name || !holidayForm.date) {
      toast.error("Holiday name and date are required");
      return;
    }
    try {
      await addHoliday({ id: holidayYearId, ...holidayForm }).unwrap();
      toast.success("Holiday added");
      setHolidayForm(emptyHoliday);
    } catch (err) {
      toast.error(err?.data?.message || "Failed to add holiday");
    }
  };

  const handleRemoveHoliday = async (yearId, holidayId) => {
    try {
      await removeHoliday({ yearId, holidayId }).unwrap();
      toast.success("Holiday removed");
    } catch (err) {
      toast.error(err?.data?.message || "Failed to remove");
    }
  };

  if (isLoading) return <LoadingSpinner />;

  return (
    <div>
      <PageHeader
        title="Academic Years"
        subtitle="Manage school academic years and holidays"
        actions={
          can("academic:create") && (
            <Button onClick={openCreate}>
              <Plus className="w-4 h-4 mr-2" /> New Academic Year
            </Button>
          )
        }
      />

      {years.length === 0 ? (
        <EmptyState
          icon={<CalendarDays className="w-10 h-10 text-gray-300" />}
          title="No academic years"
          description="Create your first academic year to get started"
          action={
            can("academic:create") && (
              <Button size="sm" onClick={openCreate}>
                <Plus className="w-4 h-4 mr-1" /> New Academic Year
              </Button>
            )
          }
        />
      ) : (
        <div className="space-y-3">
          {years.map((year) => (
            <div key={year._id} className="bg-white border border-gray-200 rounded-xl overflow-hidden">
              {/* Year row */}
              <div className="flex items-center gap-4 p-5">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 flex-wrap">
                    <h3 className="font-bold text-gray-900 text-base">{year.name}</h3>
                    <Badge className={STATUS_COLORS[year.status] || STATUS_COLORS.upcoming}>
                      {year.status}
                    </Badge>
                    {year.isActive && (
                      <Badge className="bg-emerald-500 text-white border-0 flex items-center gap-1">
                        <CheckCircle className="w-3 h-3" /> Active
                      </Badge>
                    )}
                  </div>
                  <p className="text-sm text-gray-500 mt-1">
                    {year.startDate ? format(new Date(year.startDate), "dd MMM yyyy") : "—"}
                    {" → "}
                    {year.endDate ? format(new Date(year.endDate), "dd MMM yyyy") : "—"}
                    {year.holidays?.length > 0 && (
                      <span className="ml-3 text-gray-400">
                        · {year.holidays.length} holiday{year.holidays.length !== 1 ? "s" : ""}
                      </span>
                    )}
                  </p>
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  {can("academic:update") && !year.isActive && (
                    <Button size="sm" variant="outline"
                      className="h-8 text-xs text-emerald-600 border-emerald-300 hover:bg-emerald-50"
                      onClick={() => setActivateTarget(year)}>
                      Set Active
                    </Button>
                  )}
                  {can("academic:update") && (
                    <>
                      <Button size="sm" variant="outline"
                        className="h-8 text-xs text-blue-600 border-blue-200 hover:bg-blue-50"
                        onClick={() => setHolidayYearId(year._id)}>
                        + Holiday
                      </Button>
                      <Button size="icon" variant="ghost" className="h-8 w-8 text-gray-500 hover:bg-gray-100"
                        onClick={() => openEdit(year)}>
                        <Pencil className="w-3.5 h-3.5" />
                      </Button>
                    </>
                  )}
                  {can("academic:update") && !year.isActive && (
                    <Button size="icon" variant="ghost" className="h-8 w-8 text-red-500 hover:bg-red-50"
                      onClick={() => setDeleteTarget(year)}>
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  )}
                  {year.holidays?.length > 0 && (
                    <Button size="icon" variant="ghost" className="h-8 w-8 text-gray-400"
                      onClick={() => setExpandedYear(expandedYear === year._id ? null : year._id)}>
                      {expandedYear === year._id
                        ? <ChevronUp className="w-4 h-4" />
                        : <ChevronDown className="w-4 h-4" />}
                    </Button>
                  )}
                </div>
              </div>

              {/* Holidays expand */}
              {expandedYear === year._id && year.holidays?.length > 0 && (
                <div className="border-t border-gray-100 px-5 py-3">
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                    Holidays
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                    {year.holidays.map((h) => (
                      <div key={h._id}
                        className="flex items-center justify-between bg-gray-50 rounded-lg px-3 py-2">
                        <div>
                          <p className="text-xs font-medium text-gray-800">{h.name}</p>
                          <p className="text-xs text-gray-500">
                            {h.date ? format(new Date(h.date), "dd MMM yyyy") : "—"}
                            <span className="ml-2 text-gray-400 capitalize">{h.type}</span>
                          </p>
                        </div>
                        {can("academic:update") && (
                          <button
                            className="text-gray-300 hover:text-red-500 transition-colors ml-2"
                            onClick={() => handleRemoveHoliday(year._id, h._id)}>
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Create/Edit Dialog */}
      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editTarget ? "Edit Academic Year" : "New Academic Year"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <Label className="text-xs font-medium text-gray-600 mb-1">
                Year Name <span className="text-red-500">*</span>
              </Label>
              <Input className={`h-9 text-sm ${errors.name ? "border-red-300" : ""}`}
                placeholder="e.g. 2025-2026"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
              {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name}</p>}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs font-medium text-gray-600 mb-1">
                  Start Date <span className="text-red-500">*</span>
                </Label>
                <Input type="date" className={`h-9 text-sm ${errors.startDate ? "border-red-300" : ""}`}
                  value={form.startDate}
                  onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))} />
                {errors.startDate && <p className="text-xs text-red-500 mt-1">{errors.startDate}</p>}
              </div>
              <div>
                <Label className="text-xs font-medium text-gray-600 mb-1">
                  End Date <span className="text-red-500">*</span>
                </Label>
                <Input type="date" className={`h-9 text-sm ${errors.endDate ? "border-red-300" : ""}`}
                  value={form.endDate}
                  onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))} />
                {errors.endDate && <p className="text-xs text-red-500 mt-1">{errors.endDate}</p>}
              </div>
            </div>
            <div>
              <Label className="text-xs font-medium text-gray-600 mb-1">Status</Label>
              <Select value={form.status} onValueChange={(v) => setForm((f) => ({ ...f, status: v }))}>
                <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="upcoming">Upcoming</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setShowForm(false)}>Cancel</Button>
            <Button onClick={handleSubmit} disabled={creating || updating}>
              {creating || updating ? "Saving..." : editTarget ? "Update" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Holiday Dialog */}
      <Dialog open={!!holidayYearId} onOpenChange={() => { setHolidayYearId(null); setHolidayForm(emptyHoliday); }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Add Holiday</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div>
              <Label className="text-xs font-medium text-gray-600 mb-1">Holiday Name *</Label>
              <Input className="h-9 text-sm" placeholder="e.g. Diwali"
                value={holidayForm.name}
                onChange={(e) => setHolidayForm((f) => ({ ...f, name: e.target.value }))} />
            </div>
            <div>
              <Label className="text-xs font-medium text-gray-600 mb-1">Date *</Label>
              <Input type="date" className="h-9 text-sm"
                value={holidayForm.date}
                onChange={(e) => setHolidayForm((f) => ({ ...f, date: e.target.value }))} />
            </div>
            <div>
              <Label className="text-xs font-medium text-gray-600 mb-1">Type</Label>
              <Select value={holidayForm.type} onValueChange={(v) => setHolidayForm((f) => ({ ...f, type: v }))}>
                <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {HOLIDAY_TYPES.map((t) => (
                    <SelectItem key={t} value={t} className="capitalize">{t}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => { setHolidayYearId(null); setHolidayForm(emptyHoliday); }}>
              Cancel
            </Button>
            <Button onClick={handleAddHoliday} disabled={addingHoliday}>
              {addingHoliday ? "Adding..." : "Add Holiday"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!activateTarget}
        onOpenChange={() => setActivateTarget(null)}
        title="Set Active Academic Year"
        description={`Set "${activateTarget?.name}" as the active academic year? This will deactivate the current active year.`}
        confirmText="Set Active"
        onConfirm={handleActivate}
        isLoading={activating}
      />
      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={() => setDeleteTarget(null)}
        title="Delete Academic Year"
        description={`Delete "${deleteTarget?.name}"? This cannot be undone.`}
        confirmText="Delete"
        variant="destructive"
        onConfirm={handleDelete}
        isLoading={deleting}
      />
    </div>
  );
};

export default AcademicYearsPage;
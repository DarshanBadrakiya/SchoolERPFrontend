import { useState } from "react";
import { Plus, Pencil, Trash2, BookOpen, Search } from "lucide-react";
import {
  useGetAllSubjectsQuery,
  useGetAllAcademicYearsQuery,
  useCreateSubjectMutation,
  useUpdateSubjectMutation,
  useDeleteSubjectMutation,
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
import { toast } from "sonner";

const TYPE_COLORS = {
  theory:    "bg-blue-100 text-blue-700",
  practical: "bg-purple-100 text-purple-700",
  both:      "bg-teal-100 text-teal-700",
};
const CAT_COLORS = {
  core:       "bg-gray-100 text-gray-700",
  elective:   "bg-orange-100 text-orange-700",
  language:   "bg-green-100 text-green-700",
  activity:   "bg-pink-100 text-pink-700",
  vocational: "bg-yellow-100 text-yellow-700",
};

const emptyForm = {
  name: "", code: "", description: "",
  type: "theory", category: "core",
  class: "", academicYear: "",
  totalMarks: "100", passingMarks: "35",
  periodsPerWeek: "5", isOptional: false,
};

const SubjectsPage = () => {
  const { can } = usePermission();
  const [search, setSearch] = useState("");
  const [filterYear, setFilterYear] = useState("");
  const [filterClass, setFilterClass] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [deleteTarget, setDeleteTarget] = useState(null);

  const { data: yearsData } = useGetAllAcademicYearsQuery();
  const years = yearsData?.data || [];

  const queryParams = {};
  if (filterYear) queryParams.academicYear = filterYear;
  if (filterClass) queryParams.class = filterClass;

  const { data, isLoading } = useGetAllSubjectsQuery(queryParams);
  const allSubjects = data?.data || [];

  // Client-side search filter
  const subjects = search
    ? allSubjects.filter((s) =>
        s.name.toLowerCase().includes(search.toLowerCase()) ||
        s.code.toLowerCase().includes(search.toLowerCase())
      )
    : allSubjects;

  const [create, { isLoading: creating }] = useCreateSubjectMutation();
  const [update, { isLoading: updating }] = useUpdateSubjectMutation();
  const [deleteSubj, { isLoading: deleting }] = useDeleteSubjectMutation();

  const openCreate = () => {
    setEditTarget(null);
    setForm(emptyForm);
    setErrors({});
    setShowForm(true);
  };

  const openEdit = (subj) => {
    setEditTarget(subj);
    setForm({
      name: subj.name,
      code: subj.code,
      description: subj.description || "",
      type: subj.type,
      category: subj.category,
      class: subj.class,
      academicYear: subj.academicYear?._id || subj.academicYear || "",
      totalMarks: String(subj.totalMarks),
      passingMarks: String(subj.passingMarks),
      periodsPerWeek: String(subj.periodsPerWeek),
      isOptional: subj.isOptional,
    });
    setErrors({});
    setShowForm(true);
  };

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = "Required";
    if (!form.code.trim()) e.code = "Required";
    if (!form.class.trim()) e.class = "Required";
    if (!form.academicYear) e.academicYear = "Required";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    const payload = {
      name: form.name,
      code: form.code.toUpperCase(),
      description: form.description || undefined,
      type: form.type,
      category: form.category,
      class: form.class,
      academicYear: form.academicYear,
      totalMarks: Number(form.totalMarks),
      passingMarks: Number(form.passingMarks),
      periodsPerWeek: Number(form.periodsPerWeek),
      isOptional: form.isOptional,
    };
    try {
      if (editTarget) {
        await update({ id: editTarget._id, ...payload }).unwrap();
        toast.success("Subject updated");
      } else {
        await create(payload).unwrap();
        toast.success("Subject created");
      }
      setShowForm(false);
    } catch (err) {
      toast.error(err?.data?.message || "Failed to save");
    }
  };

  const handleDelete = async () => {
    try {
      await deleteSubj(deleteTarget._id).unwrap();
      toast.success("Subject deleted");
    } catch (err) {
      toast.error(err?.data?.message || "Failed to delete");
    } finally {
      setDeleteTarget(null);
    }
  };

  if (isLoading) return <LoadingSpinner />;

  return (
    <div>
      <PageHeader
        title="Subjects"
        subtitle="Manage subjects offered per class"
        actions={
          can("academic:create") && (
            <Button onClick={openCreate}>
              <Plus className="w-4 h-4 mr-2" /> New Subject
            </Button>
          )
        }
      />

      {/* Filters */}
      <div className="flex gap-3 mb-5 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input className="pl-9 h-9 text-sm" placeholder="Search subjects..."
            value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Select value={filterYear || "all"} onValueChange={(v) => setFilterYear(v === "all" ? "" : v)}>
          <SelectTrigger className="h-9 text-sm w-44"><SelectValue placeholder="All Years" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Years</SelectItem>
            {years.map((y) => <SelectItem key={y._id} value={y._id}>{y.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Input className="h-9 text-sm w-32" placeholder="Filter class..."
          value={filterClass} onChange={(e) => setFilterClass(e.target.value)} />
      </div>

      {subjects.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="w-10 h-10 text-gray-300" />}
          title="No subjects found"
          description="Create your first subject to get started"
          action={
            can("academic:create") && (
              <Button size="sm" onClick={openCreate}>
                <Plus className="w-4 h-4 mr-1" /> New Subject
              </Button>
            )
          }
        />
      ) : (
        <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50">
                <th className="text-left text-xs font-semibold text-gray-500 px-4 py-3">Subject</th>
                <th className="text-left text-xs font-semibold text-gray-500 px-4 py-3">Code</th>
                <th className="text-left text-xs font-semibold text-gray-500 px-4 py-3">Class</th>
                <th className="text-left text-xs font-semibold text-gray-500 px-4 py-3">Type</th>
                <th className="text-left text-xs font-semibold text-gray-500 px-4 py-3">Category</th>
                <th className="text-left text-xs font-semibold text-gray-500 px-4 py-3">Marks</th>
                <th className="text-left text-xs font-semibold text-gray-500 px-4 py-3">Year</th>
                {can("academic:update") && (
                  <th className="text-right text-xs font-semibold text-gray-500 px-4 py-3">Actions</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {subjects.map((subj) => (
                <tr key={subj._id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3">
                    <div>
                      <p className="text-sm font-medium text-gray-900">{subj.name}</p>
                      {subj.isOptional && (
                        <span className="text-xs text-gray-400">Optional</span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-xs font-mono bg-gray-100 text-gray-700 px-2 py-0.5 rounded">
                      {subj.code}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-sm text-gray-700">{subj.class}</span>
                  </td>
                  <td className="px-4 py-3">
                    <Badge className={`${TYPE_COLORS[subj.type]} text-xs capitalize`}>{subj.type}</Badge>
                  </td>
                  <td className="px-4 py-3">
                    <Badge className={`${CAT_COLORS[subj.category]} text-xs capitalize`}>{subj.category}</Badge>
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-500">
                    {subj.totalMarks} / pass {subj.passingMarks}
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-500">
                    {subj.academicYear?.name || "—"}
                  </td>
                  {can("academic:update") && (
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <Button size="icon" variant="ghost" className="h-7 w-7 text-gray-500 hover:bg-gray-100"
                          onClick={() => openEdit(subj)}>
                          <Pencil className="w-3.5 h-3.5" />
                        </Button>
                        <Button size="icon" variant="ghost" className="h-7 w-7 text-red-400 hover:bg-red-50"
                          onClick={() => setDeleteTarget(subj)}>
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Subject Form Dialog */}
      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editTarget ? "Edit Subject" : "New Subject"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs font-medium text-gray-600 mb-1">Name *</Label>
                <Input className={`h-9 text-sm ${errors.name ? "border-red-300" : ""}`}
                  placeholder="e.g. Mathematics"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
                {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name}</p>}
              </div>
              <div>
                <Label className="text-xs font-medium text-gray-600 mb-1">Code *</Label>
                <Input className={`h-9 text-sm uppercase ${errors.code ? "border-red-300" : ""}`}
                  placeholder="e.g. MATH101"
                  value={form.code}
                  onChange={(e) => setForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))} />
                {errors.code && <p className="text-xs text-red-500 mt-1">{errors.code}</p>}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs font-medium text-gray-600 mb-1">Class *</Label>
                <Input className={`h-9 text-sm ${errors.class ? "border-red-300" : ""}`}
                  placeholder="e.g. 10"
                  value={form.class}
                  onChange={(e) => setForm((f) => ({ ...f, class: e.target.value }))} />
                {errors.class && <p className="text-xs text-red-500 mt-1">{errors.class}</p>}
              </div>
              <div>
                <Label className="text-xs font-medium text-gray-600 mb-1">Academic Year *</Label>
                <Select value={form.academicYear || ""}
                  onValueChange={(v) => setForm((f) => ({ ...f, academicYear: v }))}>
                  <SelectTrigger className={`h-9 text-sm ${errors.academicYear ? "border-red-300" : ""}`}>
                    <SelectValue placeholder="Select year" />
                  </SelectTrigger>
                  <SelectContent>
                    {years.map((y) => <SelectItem key={y._id} value={y._id}>{y.name}</SelectItem>)}
                  </SelectContent>
                </Select>
                {errors.academicYear && <p className="text-xs text-red-500 mt-1">{errors.academicYear}</p>}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs font-medium text-gray-600 mb-1">Type</Label>
                <Select value={form.type} onValueChange={(v) => setForm((f) => ({ ...f, type: v }))}>
                  <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="theory">Theory</SelectItem>
                    <SelectItem value="practical">Practical</SelectItem>
                    <SelectItem value="both">Both</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs font-medium text-gray-600 mb-1">Category</Label>
                <Select value={form.category} onValueChange={(v) => setForm((f) => ({ ...f, category: v }))}>
                  <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {["core", "elective", "language", "activity", "vocational"].map((c) => (
                      <SelectItem key={c} value={c} className="capitalize">{c}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <Label className="text-xs font-medium text-gray-600 mb-1">Total Marks</Label>
                <Input type="number" className="h-9 text-sm"
                  value={form.totalMarks}
                  onChange={(e) => setForm((f) => ({ ...f, totalMarks: e.target.value }))} />
              </div>
              <div>
                <Label className="text-xs font-medium text-gray-600 mb-1">Passing Marks</Label>
                <Input type="number" className="h-9 text-sm"
                  value={form.passingMarks}
                  onChange={(e) => setForm((f) => ({ ...f, passingMarks: e.target.value }))} />
              </div>
              <div>
                <Label className="text-xs font-medium text-gray-600 mb-1">Periods/Week</Label>
                <Input type="number" className="h-9 text-sm"
                  value={form.periodsPerWeek}
                  onChange={(e) => setForm((f) => ({ ...f, periodsPerWeek: e.target.value }))} />
              </div>
            </div>
            <div>
              <Label className="text-xs font-medium text-gray-600 mb-1">Description</Label>
              <Input className="h-9 text-sm" placeholder="Optional description"
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
            </div>
            <div className="flex items-center gap-2">
              <input type="checkbox" id="isOptional" className="w-4 h-4 accent-blue-600"
                checked={form.isOptional}
                onChange={(e) => setForm((f) => ({ ...f, isOptional: e.target.checked }))} />
              <Label htmlFor="isOptional" className="text-sm text-gray-700 cursor-pointer">
                Optional subject
              </Label>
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

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={() => setDeleteTarget(null)}
        title="Delete Subject"
        description={`Delete "${deleteTarget?.name}"? This cannot be undone.`}
        confirmText="Delete"
        variant="destructive"
        onConfirm={handleDelete}
        isLoading={deleting}
      />
    </div>
  );
};

export default SubjectsPage;
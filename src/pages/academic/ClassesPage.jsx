import { useState } from "react";
import { Plus, Pencil, Trash2, ChevronDown, ChevronUp, X, Users } from "lucide-react";
import {
  useGetAllClassesQuery,
  useGetAllAcademicYearsQuery,
  useCreateClassMutation,
  useUpdateClassMutation,
  useDeleteClassMutation,
  useAddSectionMutation,
  useRemoveSectionMutation,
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

const emptyClassForm = { name: "", displayName: "", academicYear: "", orderIndex: "" };
const emptySectionForm = { name: "", capacity: "" };

const ClassesPage = () => {
  const { can } = usePermission();
  const [filterYear, setFilterYear] = useState("");
  const [expandedClass, setExpandedClass] = useState(null);

  // Class dialog
  const [showClassForm, setShowClassForm] = useState(false);
  const [editClass, setEditClass] = useState(null);
  const [classForm, setClassForm] = useState(emptyClassForm);
  const [classErrors, setClassErrors] = useState({});
  const [deleteTarget, setDeleteTarget] = useState(null);

  // Section dialog
  const [sectionClassId, setSectionClassId] = useState(null);
  const [sectionForm, setSectionForm] = useState(emptySectionForm);
  const [removeSectionTarget, setRemoveSectionTarget] = useState(null);

  const { data: yearsData } = useGetAllAcademicYearsQuery();
  const years = yearsData?.data || [];

  const { data, isLoading } = useGetAllClassesQuery(filterYear ? { academicYear: filterYear } : {});
  const classes = data?.data || [];

  const [createClass, { isLoading: creating }] = useCreateClassMutation();
  const [updateClass, { isLoading: updating }] = useUpdateClassMutation();
  const [deleteClass, { isLoading: deleting }] = useDeleteClassMutation();
  const [addSection, { isLoading: addingSection }] = useAddSectionMutation();
  const [removeSection] = useRemoveSectionMutation();

  const openCreateClass = () => {
    setEditClass(null);
    setClassForm(emptyClassForm);
    setClassErrors({});
    setShowClassForm(true);
  };

  const openEditClass = (cls) => {
    setEditClass(cls);
    setClassForm({
      name: cls.name,
      displayName: cls.displayName || "",
      academicYear: cls.academicYear?._id || cls.academicYear || "",
      orderIndex: cls.orderIndex ?? "",
    });
    setClassErrors({});
    setShowClassForm(true);
  };

  const validateClass = () => {
    const e = {};
    if (!classForm.name) e.name = "Required";
    if (!classForm.academicYear) e.academicYear = "Required";
    setClassErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmitClass = async () => {
    if (!validateClass()) return;
    const payload = {
      name: classForm.name,
      academicYear: classForm.academicYear,
      displayName: classForm.displayName || undefined,
      orderIndex: classForm.orderIndex !== "" ? Number(classForm.orderIndex) : undefined,
    };
    try {
      if (editClass) {
        await updateClass({ id: editClass._id, ...payload }).unwrap();
        toast.success("Class updated");
      } else {
        await createClass(payload).unwrap();
        toast.success("Class created");
      }
      setShowClassForm(false);
    } catch (err) {
      toast.error(err?.data?.message || "Failed to save class");
    }
  };

  const handleDeleteClass = async () => {
    try {
      await deleteClass(deleteTarget._id).unwrap();
      toast.success("Class deleted");
    } catch (err) {
      toast.error(err?.data?.message || "Failed to delete");
    } finally {
      setDeleteTarget(null);
    }
  };

  const handleAddSection = async () => {
    if (!sectionForm.name) { toast.error("Section name is required"); return; }
    try {
      await addSection({
        id: sectionClassId,
        name: sectionForm.name.toUpperCase(),
        capacity: sectionForm.capacity ? Number(sectionForm.capacity) : undefined,
      }).unwrap();
      toast.success("Section added");
      setSectionForm(emptySectionForm);
    } catch (err) {
      toast.error(err?.data?.message || "Failed to add section");
    }
  };

  const handleRemoveSection = async () => {
    try {
      await removeSection({
        classId: removeSectionTarget.classId,
        sectionId: removeSectionTarget.sectionId,
      }).unwrap();
      toast.success("Section removed");
    } catch (err) {
      toast.error(err?.data?.message || "Failed to remove section");
    } finally {
      setRemoveSectionTarget(null);
    }
  };

  if (isLoading) return <LoadingSpinner />;

  return (
    <div>
      <PageHeader
        title="Classes"
        subtitle="Manage classes and their sections"
        actions={
          can("academic:create") && (
            <Button onClick={openCreateClass}>
              <Plus className="w-4 h-4 mr-2" /> New Class
            </Button>
          )
        }
      />

      {/* Filter */}
      <div className="mb-5">
        <Select value={filterYear || "all"} onValueChange={(v) => setFilterYear(v === "all" ? "" : v)}>
          <SelectTrigger className="h-9 text-sm w-48">
            <SelectValue placeholder="All Academic Years" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Academic Years</SelectItem>
            {years.map((y) => <SelectItem key={y._id} value={y._id}>{y.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {classes.length === 0 ? (
        <EmptyState
          icon={<Users className="w-10 h-10 text-gray-300" />}
          title="No classes found"
          description="Create your first class to get started"
          action={
            can("academic:create") && (
              <Button size="sm" onClick={openCreateClass}>
                <Plus className="w-4 h-4 mr-1" /> New Class
              </Button>
            )
          }
        />
      ) : (
        <div className="space-y-2">
          {classes.map((cls) => (
            <div key={cls._id} className="bg-white border border-gray-200 rounded-xl overflow-hidden">
              {/* Class row */}
              <div className="flex items-center gap-4 px-5 py-4">
                <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center flex-shrink-0">
                  <span className="text-sm font-bold text-blue-600">{cls.name}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-semibold text-gray-900 text-sm">
                      {cls.displayName || `Class ${cls.name}`}
                    </h3>
                    <span className="text-xs text-gray-400">
                      {cls.academicYear?.name || "—"}
                    </span>
                    <Badge variant={cls.isActive ? "default" : "secondary"}
                      className={cls.isActive ? "bg-emerald-100 text-emerald-700 border-emerald-200" : ""}>
                      {cls.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-3 mt-1 text-xs text-gray-500">
                    <span>{cls.sections?.length || 0} section{cls.sections?.length !== 1 ? "s" : ""}</span>
                    {cls.sections?.length > 0 && (
                      <span>{cls.sections.map((s) => s.name).join(", ")}</span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1 flex-shrink-0">
                  {can("academic:update") && (
                    <>
                      <Button size="sm" variant="outline"
                        className="h-8 text-xs text-blue-600 border-blue-200 hover:bg-blue-50"
                        onClick={() => setSectionClassId(cls._id)}>
                        + Section
                      </Button>
                      <Button size="icon" variant="ghost" className="h-8 w-8 text-gray-500 hover:bg-gray-100"
                        onClick={() => openEditClass(cls)}>
                        <Pencil className="w-3.5 h-3.5" />
                      </Button>
                      <Button size="icon" variant="ghost" className="h-8 w-8 text-red-500 hover:bg-red-50"
                        onClick={() => setDeleteTarget(cls)}>
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </>
                  )}
                  {cls.sections?.length > 0 && (
                    <Button size="icon" variant="ghost" className="h-8 w-8 text-gray-400"
                      onClick={() => setExpandedClass(expandedClass === cls._id ? null : cls._id)}>
                      {expandedClass === cls._id
                        ? <ChevronUp className="w-4 h-4" />
                        : <ChevronDown className="w-4 h-4" />}
                    </Button>
                  )}
                </div>
              </div>

              {/* Sections expand */}
              {expandedClass === cls._id && cls.sections?.length > 0 && (
                <div className="border-t border-gray-100 px-5 py-3">
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Sections</p>
                  <div className="flex flex-wrap gap-2">
                    {cls.sections.map((sec) => (
                      <div key={sec._id}
                        className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-lg px-3 py-1.5">
                        <span className="text-sm font-semibold text-gray-800">{sec.name}</span>
                        {sec.capacity && (
                          <span className="text-xs text-gray-400">cap: {sec.capacity}</span>
                        )}
                        {sec.classTeacher && (
                          <span className="text-xs text-blue-600">
                            {sec.classTeacher.employeeId}
                          </span>
                        )}
                        {can("academic:update") && (
                          <button
                            className="text-gray-300 hover:text-red-500 transition-colors"
                            onClick={() => setRemoveSectionTarget({ classId: cls._id, sectionId: sec._id, name: sec.name })}>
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

      {/* Class Form Dialog */}
      <Dialog open={showClassForm} onOpenChange={setShowClassForm}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{editClass ? "Edit Class" : "New Class"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div>
              <Label className="text-xs font-medium text-gray-600 mb-1">Class Name * <span className="text-gray-400 font-normal">(e.g. 1, 10, LKG)</span></Label>
              <Input className={`h-9 text-sm ${classErrors.name ? "border-red-300" : ""}`}
                placeholder="e.g. 10"
                value={classForm.name}
                onChange={(e) => setClassForm((f) => ({ ...f, name: e.target.value }))} />
              {classErrors.name && <p className="text-xs text-red-500 mt-1">{classErrors.name}</p>}
            </div>
            <div>
              <Label className="text-xs font-medium text-gray-600 mb-1">Display Name</Label>
              <Input className="h-9 text-sm" placeholder="e.g. Class 10"
                value={classForm.displayName}
                onChange={(e) => setClassForm((f) => ({ ...f, displayName: e.target.value }))} />
            </div>
            <div>
              <Label className="text-xs font-medium text-gray-600 mb-1">Academic Year *</Label>
              <Select value={classForm.academicYear || ""}
                onValueChange={(v) => setClassForm((f) => ({ ...f, academicYear: v }))}>
                <SelectTrigger className={`h-9 text-sm ${classErrors.academicYear ? "border-red-300" : ""}`}>
                  <SelectValue placeholder="Select year" />
                </SelectTrigger>
                <SelectContent>
                  {years.map((y) => <SelectItem key={y._id} value={y._id}>{y.name}</SelectItem>)}
                </SelectContent>
              </Select>
              {classErrors.academicYear && <p className="text-xs text-red-500 mt-1">{classErrors.academicYear}</p>}
            </div>
            <div>
              <Label className="text-xs font-medium text-gray-600 mb-1">Sort Order</Label>
              <Input type="number" className="h-9 text-sm" placeholder="0"
                value={classForm.orderIndex}
                onChange={(e) => setClassForm((f) => ({ ...f, orderIndex: e.target.value }))} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setShowClassForm(false)}>Cancel</Button>
            <Button onClick={handleSubmitClass} disabled={creating || updating}>
              {creating || updating ? "Saving..." : editClass ? "Update" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Section Dialog */}
      <Dialog open={!!sectionClassId} onOpenChange={() => { setSectionClassId(null); setSectionForm(emptySectionForm); }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Add Section</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div>
              <Label className="text-xs font-medium text-gray-600 mb-1">Section Name * <span className="text-gray-400 font-normal">(e.g. A, B)</span></Label>
              <Input className="h-9 text-sm" placeholder="A"
                value={sectionForm.name}
                onChange={(e) => setSectionForm((f) => ({ ...f, name: e.target.value.toUpperCase() }))} />
            </div>
            <div>
              <Label className="text-xs font-medium text-gray-600 mb-1">Capacity</Label>
              <Input type="number" className="h-9 text-sm" placeholder="40"
                value={sectionForm.capacity}
                onChange={(e) => setSectionForm((f) => ({ ...f, capacity: e.target.value }))} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => { setSectionClassId(null); setSectionForm(emptySectionForm); }}>
              Cancel
            </Button>
            <Button onClick={handleAddSection} disabled={addingSection}>
              {addingSection ? "Adding..." : "Add Section"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={() => setDeleteTarget(null)}
        title="Delete Class"
        description={`Delete "${deleteTarget?.displayName || `Class ${deleteTarget?.name}`}"? This cannot be undone.`}
        confirmText="Delete"
        variant="destructive"
        onConfirm={handleDeleteClass}
        isLoading={deleting}
      />
      <ConfirmDialog
        open={!!removeSectionTarget}
        onOpenChange={() => setRemoveSectionTarget(null)}
        title="Remove Section"
        description={`Remove Section "${removeSectionTarget?.name}"?`}
        confirmText="Remove"
        variant="destructive"
        onConfirm={handleRemoveSection}
      />
    </div>
  );
};

export default ClassesPage;
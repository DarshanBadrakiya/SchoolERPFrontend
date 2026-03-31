import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft, Plus, Trash2, Save, BookOpen, AlertCircle,
} from "lucide-react";

import {
  useGetExamByIdQuery,
  useCreateExamMutation,
  useUpdateExamMutation,
} from "@/features/exams/examApi";
import PageHeader from "@/components/common/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import LoadingSpinner from "@/components/common/LoadingSpinner";
import { toast } from "sonner";

const CLASSES = ["1","2","3","4","5","6","7","8","9","10","11","12"];
const SECTIONS = ["A","B","C","D","E","F"];
const EXAM_TYPES = [
  { value: "unit_test", label: "Unit Test" },
  { value: "mid_term", label: "Mid Term" },
  { value: "final", label: "Final" },
  { value: "pre_board", label: "Pre Board" },
  { value: "board", label: "Board" },
  { value: "internal", label: "Internal" },
  { value: "practical", label: "Practical" },
];

const DEFAULT_GRADING = [
  { grade: "A+", minPercentage: 90, maxPercentage: 100, gradePoint: 10, remark: "Outstanding" },
  { grade: "A",  minPercentage: 80, maxPercentage: 89,  gradePoint: 9,  remark: "Excellent" },
  { grade: "B+", minPercentage: 70, maxPercentage: 79,  gradePoint: 8,  remark: "Very Good" },
  { grade: "B",  minPercentage: 60, maxPercentage: 69,  gradePoint: 7,  remark: "Good" },
  { grade: "C",  minPercentage: 50, maxPercentage: 59,  gradePoint: 6,  remark: "Average" },
  { grade: "D",  minPercentage: 40, maxPercentage: 49,  gradePoint: 5,  remark: "Below Average" },
  { grade: "F",  minPercentage: 0,  maxPercentage: 39,  gradePoint: 0,  remark: "Fail" },
];

const makeSubject = () => ({
  _key: Math.random().toString(36).slice(2),
  subject: "", date: "", startTime: "", endTime: "",
  totalMarks: "", passingMarks: "", room: "",
});

const makeGrade = () => ({
  _key: Math.random().toString(36).slice(2),
  grade: "", minPercentage: "", maxPercentage: "", gradePoint: "", remark: "",
});

const ExamFormPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = !!id;

  const { data: existing, isLoading: loadingExisting } = useGetExamByIdQuery(id, { skip: !isEdit });
  const [createExam, { isLoading: creating }] = useCreateExamMutation();
  const [updateExam, { isLoading: updating }] = useUpdateExamMutation();

  const [form, setForm] = useState({
    name: "", type: "", class: "", academicYear: "", status: "upcoming",
  });
  const [selectedSections, setSelectedSections] = useState([]);
  const [subjects, setSubjects] = useState([makeSubject()]);
  const [gradingScale, setGradingScale] = useState(DEFAULT_GRADING.map((g) => ({ ...g, _key: Math.random().toString(36).slice(2) })));
  const [showGrading, setShowGrading] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (isEdit && existing?.data) {
      const e = existing.data;
      setForm({ name: e.name, type: e.type, class: e.class, academicYear: e.academicYear, status: e.status || "upcoming" });
      setSelectedSections(e.sections || []);
      setSubjects((e.subjects || []).map((s) => ({
        _key: Math.random().toString(36).slice(2),
        subject: s.subject,
        date: s.date ? s.date.split("T")[0] : "",
        startTime: s.startTime, endTime: s.endTime,
        totalMarks: s.totalMarks, passingMarks: s.passingMarks,
        room: s.room || "",
      })));
      if (e.gradingScale?.length > 0) {
        setGradingScale(e.gradingScale.map((g) => ({ ...g, _key: Math.random().toString(36).slice(2) })));
        setShowGrading(true);
      }
    }
  }, [isEdit, existing]);

  const toggleSection = (sec) => {
    setSelectedSections((prev) =>
      prev.includes(sec) ? prev.filter((s) => s !== sec) : [...prev, sec]
    );
  };

  const addSubject = () => setSubjects((s) => [...s, makeSubject()]);
  const removeSubject = (key) => setSubjects((s) => s.filter((sub) => sub._key !== key));
  const updateSubject = (key, field, value) =>
    setSubjects((s) => s.map((sub) => sub._key === key ? { ...sub, [field]: value } : sub));

  const updateGrade = (key, field, value) =>
    setGradingScale((g) => g.map((gr) => gr._key === key ? { ...gr, [field]: value } : gr));
  const removeGrade = (key) => setGradingScale((g) => g.filter((gr) => gr._key !== key));
  const addGrade = () => setGradingScale((g) => [...g, makeGrade()]);

  const validate = () => {
    const e = {};
    if (!form.name) e.name = "Required";
    if (!form.type) e.type = "Required";
    if (!form.class) e.class = "Required";
    if (!form.academicYear || !/^\d{4}-\d{4}$/.test(form.academicYear)) e.academicYear = "Format: YYYY-YYYY";
    if (selectedSections.length === 0) e.sections = "Select at least one section";
    if (subjects.length === 0) e.subjects = "Add at least one subject";
    subjects.forEach((sub) => {
      if (!sub.subject) e[`${sub._key}_subject`] = "Required";
      if (!sub.date)    e[`${sub._key}_date`]    = "Required";
      if (!sub.startTime) e[`${sub._key}_startTime`] = "Required";
      if (!sub.endTime)   e[`${sub._key}_endTime`]   = "Required";
      if (!sub.totalMarks)   e[`${sub._key}_totalMarks`]   = "Required";
      if (!sub.passingMarks) e[`${sub._key}_passingMarks`] = "Required";
    });
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const buildPayload = () => ({
    name: form.name,
    type: form.type,
    class: form.class,
    sections: selectedSections,
    academicYear: form.academicYear,
    ...(isEdit && { status: form.status }),
    subjects: subjects.map((s) => ({
      subject: s.subject,
      date: s.date,
      startTime: s.startTime,
      endTime: s.endTime,
      totalMarks: Number(s.totalMarks),
      passingMarks: Number(s.passingMarks),
      room: s.room || undefined,
    })),
    gradingScale: showGrading ? gradingScale.map((g) => ({
      grade: g.grade,
      minPercentage: Number(g.minPercentage),
      maxPercentage: Number(g.maxPercentage),
      gradePoint: Number(g.gradePoint),
      remark: g.remark,
    })) : undefined,
  });

  const handleSubmit = async () => {
    if (!validate()) { toast.error("Please fix the errors before saving"); return; }
    try {
      if (isEdit) {
        await updateExam({ id, ...buildPayload() }).unwrap();
        toast.success("Exam updated");
      } else {
        await createExam(buildPayload()).unwrap();
        toast.success("Exam created");
      }
      navigate("/exams");
    } catch (err) {
      toast.error(err?.data?.message || "Failed to save exam");
    }
  };

  if (isEdit && loadingExisting) return <LoadingSpinner />;
  const isSaving = creating || updating;

  return (
    <div className="max-w-4xl mx-auto pb-24">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <Button variant="ghost" size="icon" className="h-9 w-9" onClick={() => navigate(-1)}>
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <PageHeader
          title={isEdit ? "Edit Exam" : "Create Exam"}
          subtitle={isEdit ? "Update exam details" : "Schedule a new exam with subject timetable"}
        />
      </div>

      {/* Basic Info */}
      <div className="bg-white border border-gray-200 rounded-xl p-5 mb-5">
        <h2 className="text-sm font-semibold text-gray-700 mb-4">Basic Information</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <Label className="text-xs font-medium text-gray-600 mb-1">Exam Name <span className="text-red-500">*</span></Label>
            <Input
              className={`h-9 text-sm ${errors.name ? "border-red-300" : ""}`}
              placeholder="e.g. Mid Term Examination 2024"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            />
            {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name}</p>}
          </div>

          <div>
            <Label className="text-xs font-medium text-gray-600 mb-1">Exam Type <span className="text-red-500">*</span></Label>
            <Select value={form.type || ""} onValueChange={(v) => setForm((f) => ({ ...f, type: v }))}>
              <SelectTrigger className={`h-9 text-sm ${errors.type ? "border-red-300" : ""}`}>
                <SelectValue placeholder="Select type" />
              </SelectTrigger>
              <SelectContent>
                {EXAM_TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
              </SelectContent>
            </Select>
            {errors.type && <p className="text-xs text-red-500 mt-1">{errors.type}</p>}
          </div>

          <div>
            <Label className="text-xs font-medium text-gray-600 mb-1">Academic Year <span className="text-red-500">*</span></Label>
            <Input
              className={`h-9 text-sm ${errors.academicYear ? "border-red-300" : ""}`}
              placeholder="2024-2025"
              value={form.academicYear}
              onChange={(e) => setForm((f) => ({ ...f, academicYear: e.target.value }))}
            />
            {errors.academicYear && <p className="text-xs text-red-500 mt-1">{errors.academicYear}</p>}
          </div>

          {/* Status — only editable when editing an existing exam */}
          {isEdit && (
            <div>
              <Label className="text-xs font-medium text-gray-600 mb-1">Status</Label>
              <Select value={form.status || "upcoming"} onValueChange={(v) => setForm((f) => ({ ...f, status: v }))}>
                <SelectTrigger className="h-9 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="upcoming">Upcoming</SelectItem>
                  <SelectItem value="ongoing">Ongoing</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                  {/* results_declared is set automatically by Publish action */}
                </SelectContent>
              </Select>
              <p className="text-xs text-gray-400 mt-1">
                Set to <strong>Completed</strong> to enable entering &amp; publishing results
              </p>
            </div>
          )}

          <div>
            <Label className="text-xs font-medium text-gray-600 mb-1">Class <span className="text-red-500">*</span></Label>
            <Select value={form.class || ""} onValueChange={(v) => setForm((f) => ({ ...f, class: v }))}>
              <SelectTrigger className={`h-9 text-sm ${errors.class ? "border-red-300" : ""}`}>
                <SelectValue placeholder="Select class" />
              </SelectTrigger>
              <SelectContent>
                {CLASSES.map((c) => <SelectItem key={c} value={c}>Class {c}</SelectItem>)}
              </SelectContent>
            </Select>
            {errors.class && <p className="text-xs text-red-500 mt-1">{errors.class}</p>}
          </div>

          <div>
            <Label className="text-xs font-medium text-gray-600 mb-2">
              Sections <span className="text-red-500">*</span>
            </Label>
            <div className="flex flex-wrap gap-2">
              {SECTIONS.map((s) => (
                <button
                  key={s} type="button"
                  onClick={() => toggleSection(s)}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-all ${
                    selectedSections.includes(s)
                      ? "bg-blue-500 text-white border-transparent ring-2 ring-blue-300"
                      : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
            {errors.sections && (
              <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
                <AlertCircle className="w-3 h-3" /> {errors.sections}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Subject Schedule */}
      <div className="bg-white border border-gray-200 rounded-xl p-5 mb-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-blue-500" />
            Subject Schedule
            <span className="text-xs font-normal text-gray-400">({subjects.length} subjects)</span>
          </h2>
          {errors.subjects && (
            <p className="text-xs text-red-500 flex items-center gap-1">
              <AlertCircle className="w-3 h-3" /> {errors.subjects}
            </p>
          )}
        </div>

        <div className="space-y-3">
          {subjects.map((sub, idx) => (
            <SubjectRow
              key={sub._key}
              subject={sub}
              index={idx}
              errors={errors}
              onChange={(field, value) => updateSubject(sub._key, field, value)}
              onRemove={() => removeSubject(sub._key)}
              canRemove={subjects.length > 1}
            />
          ))}
        </div>

        <Button type="button" variant="outline" size="sm" className="mt-3 border-dashed" onClick={addSubject}>
          <Plus className="w-3.5 h-3.5 mr-1" /> Add Subject
        </Button>
      </div>

      {/* Grading Scale (collapsible) */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden mb-5">
        <button
          type="button"
          className="w-full flex items-center justify-between px-5 py-4 hover:bg-gray-50 transition-colors"
          onClick={() => setShowGrading(!showGrading)}
        >
          <span className="text-sm font-semibold text-gray-700">
            Grading Scale
            <span className="text-xs font-normal text-gray-400 ml-2">(optional)</span>
          </span>
          <span className="text-xs text-gray-400">{showGrading ? "Hide" : "Configure"}</span>
        </button>

        {showGrading && (
          <div className="border-t border-gray-100 p-5">
            <div className="space-y-2">
              {/* Header row */}
              <div className="grid grid-cols-5 gap-2 px-1">
                {["Grade", "Min %", "Max %", "Grade Pt", "Remark"].map((h) => (
                  <span key={h} className="text-xs font-medium text-gray-500">{h}</span>
                ))}
              </div>

              {gradingScale.map((g) => (
                <div key={g._key} className="grid grid-cols-5 gap-2 items-center">
                  {[
                    { field: "grade", placeholder: "A+" },
                    { field: "minPercentage", placeholder: "90", type: "number" },
                    { field: "maxPercentage", placeholder: "100", type: "number" },
                    { field: "gradePoint", placeholder: "10", type: "number" },
                    { field: "remark", placeholder: "Outstanding" },
                  ].map(({ field, placeholder, type }) => (
                    <Input
                      key={field}
                      type={type || "text"}
                      className="h-8 text-xs"
                      placeholder={placeholder}
                      value={g[field]}
                      onChange={(e) => updateGrade(g._key, field, e.target.value)}
                    />
                  ))}
                  <Button type="button" variant="ghost" size="icon" className="h-8 w-8 text-red-400 hover:bg-red-50"
                    onClick={() => removeGrade(g._key)}>
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              ))}
            </div>
            <Button type="button" variant="outline" size="sm" className="mt-3 border-dashed text-xs" onClick={addGrade}>
              <Plus className="w-3 h-3 mr-1" /> Add Grade
            </Button>
          </div>
        )}
      </div>

      {/* Sticky Save */}
      <div className="fixed bottom-0 left-64 right-0 bg-white border-t border-gray-200 px-6 py-3 flex items-center justify-end gap-3 z-10">
        <Button variant="ghost" onClick={() => navigate(-1)}>Cancel</Button>
        <Button onClick={handleSubmit} disabled={isSaving} className="min-w-[120px]">
          {isSaving ? (
            <span className="flex items-center gap-2">
              <span className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
              Saving...
            </span>
          ) : (
            <><Save className="w-4 h-4 mr-2" />{isEdit ? "Update Exam" : "Create Exam"}</>
          )}
        </Button>
      </div>
    </div>
  );
};

// ─── Subject Row ──────────────────────────────────────────────────────────────
const SubjectRow = ({ subject, index, errors, onChange, onRemove, canRemove }) => (
  <div className="rounded-lg border border-gray-200 p-3 bg-gray-50/50">
    <div className="flex items-center gap-2 mb-3">
      <span className="text-xs font-semibold text-gray-400 w-5">{index + 1}</span>
      <Input
        className={`h-8 text-sm flex-1 ${errors[`${subject._key}_subject`] ? "border-red-300" : ""}`}
        placeholder="Subject name (e.g. Mathematics)"
        value={subject.subject}
        onChange={(e) => onChange("subject", e.target.value)}
      />
      {canRemove && (
        <Button type="button" variant="ghost" size="icon" className="h-8 w-8 text-red-400 hover:bg-red-50" onClick={onRemove}>
          <Trash2 className="w-3.5 h-3.5" />
        </Button>
      )}
    </div>

    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
      <div className="col-span-2 sm:col-span-1">
        <label className="text-xs text-gray-500 mb-1 block">Date *</label>
        <Input type="date" className={`h-8 text-xs ${errors[`${subject._key}_date`] ? "border-red-300" : ""}`}
          value={subject.date} onChange={(e) => onChange("date", e.target.value)} />
      </div>
      <div>
        <label className="text-xs text-gray-500 mb-1 block">Start *</label>
        <Input type="time" className={`h-8 text-xs ${errors[`${subject._key}_startTime`] ? "border-red-300" : ""}`}
          value={subject.startTime} onChange={(e) => onChange("startTime", e.target.value)} />
      </div>
      <div>
        <label className="text-xs text-gray-500 mb-1 block">End *</label>
        <Input type="time" className={`h-8 text-xs ${errors[`${subject._key}_endTime`] ? "border-red-300" : ""}`}
          value={subject.endTime} onChange={(e) => onChange("endTime", e.target.value)} />
      </div>
      <div>
        <label className="text-xs text-gray-500 mb-1 block">Total Marks *</label>
        <Input type="number" min={1} className={`h-8 text-xs ${errors[`${subject._key}_totalMarks`] ? "border-red-300" : ""}`}
          placeholder="100" value={subject.totalMarks} onChange={(e) => onChange("totalMarks", e.target.value)} />
      </div>
      <div>
        <label className="text-xs text-gray-500 mb-1 block">Pass Marks *</label>
        <Input type="number" min={1} className={`h-8 text-xs ${errors[`${subject._key}_passingMarks`] ? "border-red-300" : ""}`}
          placeholder="35" value={subject.passingMarks} onChange={(e) => onChange("passingMarks", e.target.value)} />
      </div>
      <div>
        <label className="text-xs text-gray-500 mb-1 block">Room</label>
        <Input className="h-8 text-xs" placeholder="Room 101"
          value={subject.room} onChange={(e) => onChange("room", e.target.value)} />
      </div>
    </div>
  </div>
);

export default ExamFormPage;
import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft, Plus, Trash2, ChevronDown, ChevronUp,
  Calendar, Clock, GripVertical, AlertCircle, Save, Search,
} from "lucide-react";

import {
  useGetTimetableByIdQuery,
  useCreateTimetableMutation,
  useUpdateTimetableMutation,
} from "@/features/timetable/timetableApi";
import { useGetTeachersQuery } from "@/features/teachers/teacherApi";
import PageHeader from "@/components/common/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import LoadingSpinner from "@/components/common/LoadingSpinner";
import { toast } from "sonner";

const DAYS_ORDER = ["monday","tuesday","wednesday","thursday","friday","saturday"];
const DAY_LABELS = {
  monday: "Monday", tuesday: "Tuesday", wednesday: "Wednesday",
  thursday: "Thursday", friday: "Friday", saturday: "Saturday",
};
const DAY_SHORT = {
  monday: "Mon", tuesday: "Tue", wednesday: "Wed",
  thursday: "Thu", friday: "Fri", saturday: "Sat",
};
const PERIOD_TYPES = ["class","break","lunch","free","activity"];
const CLASSES = ["1","2","3","4","5","6","7","8","9","10","11","12"];
const SECTIONS = ["A","B","C","D","E","F"];

const DAY_COLORS = {
  monday:    { active: "bg-blue-500 text-white",    ring: "ring-blue-300",    inactive: "bg-white border-gray-200 text-gray-600" },
  tuesday:   { active: "bg-violet-500 text-white",  ring: "ring-violet-300",  inactive: "bg-white border-gray-200 text-gray-600" },
  wednesday: { active: "bg-emerald-500 text-white", ring: "ring-emerald-300", inactive: "bg-white border-gray-200 text-gray-600" },
  thursday:  { active: "bg-amber-500 text-white",   ring: "ring-amber-300",   inactive: "bg-white border-gray-200 text-gray-600" },
  friday:    { active: "bg-rose-500 text-white",    ring: "ring-rose-300",    inactive: "bg-white border-gray-200 text-gray-600" },
  saturday:  { active: "bg-slate-500 text-white",   ring: "ring-slate-300",   inactive: "bg-white border-gray-200 text-gray-600" },
};

const makePeriod = (num = 1) => ({
  _key: Math.random().toString(36).slice(2),
  periodNumber: num,
  startTime: "",
  endTime: "",
  subject: "",
  teacher: "",   // stores teacher _id
  type: "class",
  room: "",
});

const makeDaySchedule = (day) => ({
  day,
  isHoliday: false,
  holidayReason: "",
  periods: [makePeriod(1)],
});

// ─── Teacher Dropdown ──────────────────────────────────────────────────────────
// A searchable dropdown that loads teachers from the API
const TeacherSelect = ({ value, onChange }) => {
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);

  const { data } = useGetTeachersQuery(
    { limit: 100, search: search || undefined },
    { skip: false }
  );
  const teachers = data?.data?.teachers || [];

  // Find selected teacher name for display
  const selected = teachers.find((t) => t._id === value);
  const displayName = selected
    ? `${selected.user?.firstName} ${selected.user?.lastName} (${selected.employeeId})`
    : value
    ? "Teacher selected"
    : "";

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className={`w-full h-8 px-2 text-xs text-left rounded-md border flex items-center justify-between gap-1 ${
          open ? "border-blue-400 ring-1 ring-blue-200" : "border-gray-300"
        } bg-white`}
      >
        <span className={displayName ? "text-gray-800 truncate" : "text-gray-400"}>
          {displayName || "Select teacher (optional)"}
        </span>
        <ChevronDown className={`w-3 h-3 text-gray-400 flex-shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="absolute z-50 mt-1 w-72 bg-white border border-gray-200 rounded-lg shadow-lg overflow-hidden">
          {/* Search */}
          <div className="p-2 border-b border-gray-100">
            <div className="relative">
              <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-gray-400" />
              <input
                autoFocus
                className="w-full pl-6 pr-2 py-1.5 text-xs border border-gray-200 rounded-md focus:outline-none focus:border-blue-400"
                placeholder="Search by name or ID..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onClick={(e) => e.stopPropagation()}
              />
            </div>
          </div>

          {/* Options */}
          <div className="max-h-48 overflow-y-auto">
            {/* None option */}
            <button
              type="button"
              className="w-full px-3 py-2 text-xs text-left hover:bg-gray-50 text-gray-500 italic"
              onClick={() => { onChange(""); setOpen(false); setSearch(""); }}
            >
              — No teacher assigned —
            </button>

            {teachers.length === 0 && (
              <p className="px-3 py-4 text-xs text-gray-400 text-center">No teachers found</p>
            )}

            {teachers.map((t) => {
              const name = `${t.user?.firstName || ""} ${t.user?.lastName || ""}`.trim();
              const isSelected = t._id === value;
              return (
                <button
                  key={t._id}
                  type="button"
                  className={`w-full px-3 py-2 text-xs text-left hover:bg-blue-50 flex items-center justify-between ${
                    isSelected ? "bg-blue-50 text-blue-700 font-medium" : "text-gray-700"
                  }`}
                  onClick={() => { onChange(t._id); setOpen(false); setSearch(""); }}
                >
                  <span>{name}</span>
                  <span className="text-gray-400 font-mono">{t.employeeId}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Backdrop to close */}
      {open && (
        <div className="fixed inset-0 z-40" onClick={() => { setOpen(false); setSearch(""); }} />
      )}
    </div>
  );
};

// ─── Main Form ─────────────────────────────────────────────────────────────────
const TimetableFormPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = !!id;

  const { data: existing, isLoading: loadingExisting } = useGetTimetableByIdQuery(id, {
    skip: !isEdit,
  });
  const [createTimetable, { isLoading: creating }] = useCreateTimetableMutation();
  const [updateTimetable, { isLoading: updating }] = useUpdateTimetableMutation();

  const [form, setForm] = useState({
    class: "",
    section: "",
    academicYear: "",
    effectiveFrom: "",
    effectiveTo: "",
  });

  const [schedule, setSchedule] = useState([]);
  const [selectedDays, setSelectedDays] = useState({
    monday: false, tuesday: false, wednesday: false,
    thursday: false, friday: false, saturday: false,
  });
  const [expandedDay, setExpandedDay] = useState(null);
  const [errors, setErrors] = useState({});

  // Populate from existing timetable on edit
  useEffect(() => {
    if (isEdit && existing?.data) {
      const tt = existing.data;
      setForm({
        class: tt.class || "",
        section: tt.section || "",
        academicYear: tt.academicYear || "",
        effectiveFrom: tt.effectiveFrom ? tt.effectiveFrom.split("T")[0] : "",
        effectiveTo: tt.effectiveTo ? tt.effectiveTo.split("T")[0] : "",
      });
      const dayMap = {};
      tt.schedule?.forEach((d) => { dayMap[d.day] = d; });

      const newSelected = {};
      DAYS_ORDER.forEach((day) => { newSelected[day] = !!dayMap[day]; });
      setSelectedDays(newSelected);

      const newSchedule = DAYS_ORDER
        .filter((d) => dayMap[d])
        .map((day) => {
          const d = dayMap[day];
          return {
            day,
            isHoliday: d.isHoliday || false,
            holidayReason: d.holidayReason || "",
            periods: (d.periods || []).map((p) => ({
              _key: Math.random().toString(36).slice(2),
              periodNumber: p.periodNumber,
              startTime: p.startTime || "",
              endTime: p.endTime || "",
              subject: p.subject || "",
              teacher: p.teacher?._id || p.teacher || "",
              type: p.type || "class",
              room: p.room || "",
            })),
          };
        });
      setSchedule(newSchedule);
      const firstDay = DAYS_ORDER.find((d) => newSelected[d]);
      if (firstDay) setExpandedDay(firstDay);
    }
  }, [isEdit, existing]);

  const toggleDay = (day) => {
    setSelectedDays((prev) => {
      const next = { ...prev, [day]: !prev[day] };
      if (!prev[day]) {
        setSchedule((s) => {
          const exists = s.find((d) => d.day === day);
          if (!exists) return [...s, makeDaySchedule(day)];
          return s;
        });
        setExpandedDay(day);
      } else {
        setSchedule((s) => s.filter((d) => d.day !== day));
        setExpandedDay((e) => (e === day ? null : e));
      }
      return next;
    });
  };

  const updateDayField = (day, field, value) =>
    setSchedule((s) => s.map((d) => d.day === day ? { ...d, [field]: value } : d));

  const addPeriod = (day) =>
    setSchedule((s) => s.map((d) => {
      if (d.day !== day) return d;
      const maxNum = Math.max(0, ...d.periods.map((p) => p.periodNumber));
      return { ...d, periods: [...d.periods, makePeriod(maxNum + 1)] };
    }));

  const removePeriod = (day, key) =>
    setSchedule((s) => s.map((d) => {
      if (d.day !== day) return d;
      return { ...d, periods: d.periods.filter((p) => p._key !== key) };
    }));

  const updatePeriod = (day, key, field, value) =>
    setSchedule((s) => s.map((d) => {
      if (d.day !== day) return d;
      return { ...d, periods: d.periods.map((p) => p._key === key ? { ...p, [field]: value } : p) };
    }));

  const copyDayToAll = (fromDay) => {
    const source = schedule.find((d) => d.day === fromDay);
    if (!source) return;
    setSchedule((s) => s.map((d) => {
      if (d.day === fromDay) return d;
      return {
        ...d,
        isHoliday: source.isHoliday,
        holidayReason: source.holidayReason,
        periods: source.periods.map((p) => ({ ...p, _key: Math.random().toString(36).slice(2) })),
      };
    }));
    toast.success("Schedule copied to all selected days");
  };

  const validate = () => {
    const e = {};
    if (!form.class) e.class = "Required";
    if (!form.section) e.section = "Required";
    if (!form.academicYear || !/^\d{4}-\d{4}$/.test(form.academicYear)) e.academicYear = "Format: YYYY-YYYY";
    if (!form.effectiveFrom) e.effectiveFrom = "Required";
    const selDays = DAYS_ORDER.filter((d) => selectedDays[d]);
    if (selDays.length === 0) e.days = "Select at least one day";
    schedule.forEach((dayData) => {
      if (dayData.isHoliday) return;
      dayData.periods.forEach((p) => {
        if (!p.startTime) e[`${dayData.day}_${p._key}_start`] = "Required";
        if (!p.endTime)   e[`${dayData.day}_${p._key}_end`]   = "Required";
      });
    });
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const buildPayload = () => ({
    class: form.class,
    section: form.section,
    academicYear: form.academicYear,
    effectiveFrom: form.effectiveFrom,
    effectiveTo: form.effectiveTo || undefined,
    schedule: schedule
      .filter((d) => selectedDays[d.day])
      .map((d) => ({
        day: d.day,
        isHoliday: d.isHoliday,
        holidayReason: d.isHoliday ? d.holidayReason : undefined,
        periods: d.isHoliday ? [] : d.periods.map((p) => ({
          periodNumber: p.periodNumber,
          startTime: p.startTime,
          endTime: p.endTime,
          subject: p.subject || undefined,
          teacher: p.teacher || undefined,
          type: p.type,
          room: p.room || undefined,
        })),
      })),
  });

  const handleSubmit = async () => {
    if (!validate()) { toast.error("Please fix the errors before saving"); return; }
    try {
      if (isEdit) {
        await updateTimetable({ id, ...buildPayload() }).unwrap();
        toast.success("Timetable updated");
      } else {
        await createTimetable(buildPayload()).unwrap();
        toast.success("Timetable created");
      }
      navigate("/timetable");
    } catch (err) {
      toast.error(err?.data?.message || "Failed to save timetable");
    }
  };

  if (isEdit && loadingExisting) return <LoadingSpinner />;

  const isSaving = creating || updating;
  const selDayCount = Object.values(selectedDays).filter(Boolean).length;

  return (
    <div className="max-w-4xl mx-auto pb-24">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <Button variant="ghost" size="icon" className="h-9 w-9" onClick={() => navigate(-1)}>
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <PageHeader
          title={isEdit ? "Edit Timetable" : "Create Timetable"}
          subtitle={isEdit ? "Update class schedule" : "Set up a recurring weekly schedule for a class"}
        />
      </div>

      {/* Holiday explanation banner */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-5">
        <div className="flex gap-3">
          <Calendar className="w-5 h-5 text-blue-500 flex-shrink-0 mt-0.5" />
          <div className="text-sm text-blue-800">
            <p className="font-semibold mb-1">How this timetable works</p>
            <p className="text-xs text-blue-700 leading-relaxed">
              This is a <strong>recurring weekly template</strong> — the same schedule repeats every week
              for the full academic year (from "Effective From" date). Marking a day as
              <strong> Holiday</strong> means that day of the week is <strong>always off</strong>
              (e.g. if Saturday is set as a holiday, every Saturday is free).
              For one-off holidays like Diwali or Independence Day, use the
              <strong> Communication / Announcements</strong> module instead.
            </p>
          </div>
        </div>
      </div>

      {/* Basic Info */}
      <div className="bg-white border border-gray-200 rounded-xl p-5 mb-5">
        <h2 className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2">
          <Calendar className="w-4 h-4 text-blue-500" />
          Basic Information
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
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
            <Label className="text-xs font-medium text-gray-600 mb-1">Section <span className="text-red-500">*</span></Label>
            <Select value={form.section || ""} onValueChange={(v) => setForm((f) => ({ ...f, section: v }))}>
              <SelectTrigger className={`h-9 text-sm ${errors.section ? "border-red-300" : ""}`}>
                <SelectValue placeholder="Select section" />
              </SelectTrigger>
              <SelectContent>
                {SECTIONS.map((s) => <SelectItem key={s} value={s}>Section {s}</SelectItem>)}
              </SelectContent>
            </Select>
            {errors.section && <p className="text-xs text-red-500 mt-1">{errors.section}</p>}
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

          <div>
            <Label className="text-xs font-medium text-gray-600 mb-1">Effective From <span className="text-red-500">*</span></Label>
            <Input
              type="date" className={`h-9 text-sm ${errors.effectiveFrom ? "border-red-300" : ""}`}
              value={form.effectiveFrom}
              onChange={(e) => setForm((f) => ({ ...f, effectiveFrom: e.target.value }))}
            />
            {errors.effectiveFrom && <p className="text-xs text-red-500 mt-1">{errors.effectiveFrom}</p>}
          </div>

          <div>
            <Label className="text-xs font-medium text-gray-600 mb-1">Effective To <span className="text-gray-400">(optional)</span></Label>
            <Input
              type="date" className="h-9 text-sm"
              value={form.effectiveTo}
              onChange={(e) => setForm((f) => ({ ...f, effectiveTo: e.target.value }))}
            />
          </div>
        </div>
      </div>

      {/* Day Selector */}
      <div className="bg-white border border-gray-200 rounded-xl p-5 mb-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
            <Clock className="w-4 h-4 text-blue-500" />
            Working Days
            <span className="text-xs font-normal text-gray-400">({selDayCount} selected)</span>
          </h2>
          {errors.days && (
            <p className="text-xs text-red-500 flex items-center gap-1">
              <AlertCircle className="w-3 h-3" /> {errors.days}
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {DAYS_ORDER.map((day) => {
            const cfg = DAY_COLORS[day];
            const isSelected = selectedDays[day];
            return (
              <button
                key={day}
                type="button"
                onClick={() => toggleDay(day)}
                className={`px-4 py-2 rounded-lg text-sm font-medium border transition-all ${
                  isSelected
                    ? `${cfg.active} border-transparent ring-2 ${cfg.ring}`
                    : `${cfg.inactive} hover:bg-gray-50`
                }`}
              >
                {DAY_SHORT[day]}
              </button>
            );
          })}
        </div>
      </div>

      {/* Schedule Builder */}
      {selDayCount > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-gray-700 px-1">Schedule Builder</h2>
          {DAYS_ORDER.filter((d) => selectedDays[d]).map((day) => {
            const dayData = schedule.find((d) => d.day === day);
            if (!dayData) return null;
            const isExpanded = expandedDay === day;
            const cfg = DAY_COLORS[day];

            return (
              <div key={day} className="bg-white border border-gray-200 rounded-xl overflow-hidden">
                {/* Day Header */}
                <div
                  className="flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-gray-50 transition-colors"
                  onClick={() => setExpandedDay(isExpanded ? null : day)}
                >
                  <span className={`px-3 py-1 rounded-full text-xs font-bold text-white ${cfg.active.split(" ")[0]}`}>
                    {DAY_SHORT[day]}
                  </span>
                  <span className="text-sm font-semibold text-gray-800 flex-1">{DAY_LABELS[day]}</span>

                  {!dayData.isHoliday && (
                    <span className="text-xs text-gray-400">
                      {dayData.periods.length} period{dayData.periods.length !== 1 ? "s" : ""}
                    </span>
                  )}

                  {dayData.isHoliday && (
                    <span className="text-xs text-red-500 font-medium bg-red-50 px-2 py-0.5 rounded-full">
                      Holiday (always off)
                    </span>
                  )}

                  {/* Holiday toggle — inline, no external Switch component */}
                  <div
                    className="flex items-center gap-2 mr-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <span className="text-xs text-gray-500">Holiday</span>
                    <button
                      type="button"
                      onClick={() => updateDayField(day, "isHoliday", !dayData.isHoliday)}
                      className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors focus:outline-none ${
                        dayData.isHoliday ? "bg-red-500" : "bg-gray-200"
                      }`}
                    >
                      <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${
                        dayData.isHoliday ? "translate-x-4" : "translate-x-1"
                      }`} />
                    </button>
                  </div>

                  {isExpanded ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
                </div>

                {/* Expanded */}
                {isExpanded && (
                  <div className="border-t border-gray-100 p-4">
                    {dayData.isHoliday ? (
                      <div className="space-y-2">
                        <p className="text-xs text-gray-500 mb-3">
                          This day will be off <strong>every week</strong> throughout the academic year.
                          Good for regular days off like Sunday, Saturday, etc.
                        </p>
                        <Label className="text-xs text-gray-600">Reason (optional)</Label>
                        <Input
                          className="h-9 text-sm max-w-sm"
                          placeholder="e.g. Weekend, No classes on Saturday..."
                          value={dayData.holidayReason}
                          onChange={(e) => updateDayField(day, "holidayReason", e.target.value)}
                        />
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {dayData.periods.map((period, idx) => (
                          <PeriodRow
                            key={period._key}
                            period={period}
                            index={idx}
                            day={day}
                            errors={errors}
                            onChange={(field, value) => updatePeriod(day, period._key, field, value)}
                            onRemove={() => removePeriod(day, period._key)}
                            canRemove={dayData.periods.length > 1}
                          />
                        ))}
                        <div className="flex items-center gap-3 pt-1">
                          <Button
                            type="button" variant="outline" size="sm"
                            className="h-8 text-xs border-dashed"
                            onClick={() => addPeriod(day)}
                          >
                            <Plus className="w-3.5 h-3.5 mr-1" /> Add Period
                          </Button>
                          {selDayCount > 1 && (
                            <Button
                              type="button" variant="ghost" size="sm"
                              className="h-8 text-xs text-gray-500"
                              onClick={() => copyDayToAll(day)}
                            >
                              Copy to all days
                            </Button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Sticky Save Bar */}
      <div className="fixed bottom-0 left-64 right-0 bg-white border-t border-gray-200 px-6 py-3 flex items-center justify-end gap-3 z-10">
        <Button variant="ghost" onClick={() => navigate(-1)}>Cancel</Button>
        <Button onClick={handleSubmit} disabled={isSaving} className="min-w-[140px]">
          {isSaving ? (
            <span className="flex items-center gap-2">
              <span className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
              Saving...
            </span>
          ) : (
            <><Save className="w-4 h-4 mr-2" />{isEdit ? "Update Timetable" : "Create Timetable"}</>
          )}
        </Button>
      </div>
    </div>
  );
};

// ─── Period Row ────────────────────────────────────────────────────────────────
const PeriodRow = ({ period, index, day, errors, onChange, onRemove, canRemove }) => {
  const isClassType = period.type === "class";
  const startErr = errors[`${day}_${period._key}_start`];
  const endErr   = errors[`${day}_${period._key}_end`];

  return (
    <div className="rounded-lg border border-gray-200 p-3 bg-gray-50/50">
      <div className="flex items-center gap-2 mb-3">
        <GripVertical className="w-3.5 h-3.5 text-gray-300 flex-shrink-0" />
        <span className="text-xs font-semibold text-gray-500 w-6">P{index + 1}</span>

        {/* Period number */}
        <div className="w-16">
          <Input
            type="number" min={1}
            className="h-7 text-xs text-center"
            value={period.periodNumber}
            onChange={(e) => onChange("periodNumber", parseInt(e.target.value) || 1)}
          />
        </div>

        {/* Type */}
        <Select value={period.type} onValueChange={(v) => onChange("type", v)}>
          <SelectTrigger className="h-7 text-xs w-28 flex-shrink-0">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {PERIOD_TYPES.map((t) => (
              <SelectItem key={t} value={t} className="text-xs capitalize">{t}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        {canRemove && (
          <Button
            type="button" variant="ghost" size="icon"
            className="h-7 w-7 text-red-400 hover:text-red-600 hover:bg-red-50 ml-auto"
            onClick={onRemove}
          >
            <Trash2 className="w-3.5 h-3.5" />
          </Button>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <div>
          <label className="text-xs text-gray-500 mb-1 block">Start Time *</label>
          <Input
            type="time"
            className={`h-8 text-xs ${startErr ? "border-red-300 bg-red-50" : ""}`}
            value={period.startTime}
            onChange={(e) => onChange("startTime", e.target.value)}
          />
          {startErr && <p className="text-xs text-red-500 mt-0.5">{startErr}</p>}
        </div>

        <div>
          <label className="text-xs text-gray-500 mb-1 block">End Time *</label>
          <Input
            type="time"
            className={`h-8 text-xs ${endErr ? "border-red-300 bg-red-50" : ""}`}
            value={period.endTime}
            onChange={(e) => onChange("endTime", e.target.value)}
          />
          {endErr && <p className="text-xs text-red-500 mt-0.5">{endErr}</p>}
        </div>

        {isClassType && (
          <>
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Subject</label>
              <Input
                className="h-8 text-xs"
                placeholder="Mathematics..."
                value={period.subject}
                onChange={(e) => onChange("subject", e.target.value)}
              />
            </div>
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Room</label>
              <Input
                className="h-8 text-xs"
                placeholder="Room 101"
                value={period.room}
                onChange={(e) => onChange("room", e.target.value)}
              />
            </div>
            <div className="col-span-2 sm:col-span-4">
              <label className="text-xs text-gray-500 mb-1 block">Teacher</label>
              <TeacherSelect
                value={period.teacher}
                onChange={(v) => onChange("teacher", v)}
              />
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default TimetableFormPage;
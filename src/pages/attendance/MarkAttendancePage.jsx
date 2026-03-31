import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Loader2, Save, ArrowLeft, Users, CheckCircle2, XCircle, Clock } from "lucide-react";

import { useMarkAttendanceMutation } from "@/features/attendance/attendanceApi";
import { useGetStudentsQuery } from "@/features/students/studentApi";
import PageHeader from "@/components/common/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Select, SelectContent, SelectItem,
  SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { getInitials } from "@/utils/formatters";

const CLASS_OPTIONS = [
  "LKG","UKG","1","2","3","4","5","6","7","8","9","10","11","12",
];
const SECTION_OPTIONS = ["A","B","C","D","E"];

const STATUS_OPTIONS = [
  { value: "present",  label: "Present",  icon: CheckCircle2, color: "text-green-600 bg-green-50 border-green-200" },
  { value: "absent",   label: "Absent",   icon: XCircle,      color: "text-red-600 bg-red-50 border-red-200" },
  { value: "late",     label: "Late",     icon: Clock,        color: "text-yellow-600 bg-yellow-50 border-yellow-200" },
  { value: "half_day", label: "Half Day", icon: Clock,        color: "text-orange-600 bg-orange-50 border-orange-200" },
  { value: "excused",  label: "Excused",  icon: CheckCircle2, color: "text-blue-600 bg-blue-50 border-blue-200" },
];

const MarkAttendancePage = () => {
  const navigate = useNavigate();

  const [step, setStep] = useState(1); // 1 = select class, 2 = mark attendance
  const [classInfo, setClassInfo] = useState({
    class: "", section: "", date: new Date().toISOString().split("T")[0],
    academicYear: "", type: "general",
  });
  const [attendance, setAttendance] = useState({}); // { studentId: { status, remark } }

  const [markAttendance, { isLoading: isSubmitting }] = useMarkAttendanceMutation();

  // Only fetch students once class+section selected
  const { data: studentsData, isLoading: loadingStudents } = useGetStudentsQuery(
    { class: classInfo.class, section: classInfo.section, limit: 100 },
    { skip: !classInfo.class || !classInfo.section }
  );

  const students = studentsData?.data?.students || [];

  // Initialize all students as "present" when list loads
  useEffect(() => {
    if (students.length > 0) {
      const initial = {};
      students.forEach((s) => {
        initial[s._id] = { status: "present", remark: "" };
      });
      setAttendance(initial);
    }
  }, [students]);

  const handleClassSubmit = () => {
    if (!classInfo.class || !classInfo.section || !classInfo.date || !classInfo.academicYear) {
      toast.error("Please fill all required fields.");
      return;
    }
    setStep(2);
  };

  const setStatus = (studentId, status) => {
    setAttendance((prev) => ({
      ...prev,
      [studentId]: { ...prev[studentId], status },
    }));
  };

  const setRemark = (studentId, remark) => {
    setAttendance((prev) => ({
      ...prev,
      [studentId]: { ...prev[studentId], remark },
    }));
  };

  const markAll = (status) => {
    const updated = {};
    students.forEach((s) => {
      updated[s._id] = { status, remark: attendance[s._id]?.remark || "" };
    });
    setAttendance(updated);
  };

  const getSummary = () => {
    const counts = { present: 0, absent: 0, late: 0, half_day: 0, excused: 0 };
    Object.values(attendance).forEach(({ status }) => {
      if (counts[status] !== undefined) counts[status]++;
    });
    return counts;
  };

  const handleSubmit = async () => {
    if (students.length === 0) {
      toast.error("No students found for this class/section.");
      return;
    }

    const records = students.map((s) => ({
      student: s._id,
      status: attendance[s._id]?.status || "present",
      remark: attendance[s._id]?.remark || undefined,
    }));

    try {
      await markAttendance({
        class: classInfo.class,
        section: classInfo.section,
        date: classInfo.date,
        academicYear: classInfo.academicYear,
        type: classInfo.type,
        records,
      }).unwrap();
      toast.success("Attendance marked successfully!");
      navigate("/attendance");
    } catch (err) {
      toast.error(err?.data?.message || "Failed to mark attendance.");
    }
  };

  const summary = getSummary();

  return (
    <div>
      <PageHeader
        title="Mark Attendance"
        subtitle={step === 2 ? `Class ${classInfo.class}-${classInfo.section} · ${classInfo.date}` : "Select class to begin"}
        actions={
          <Button variant="outline" size="sm" onClick={() => step === 2 ? setStep(1) : navigate("/attendance")} className="gap-2">
            <ArrowLeft className="w-4 h-4" />
            {step === 2 ? "Change Class" : "Back"}
          </Button>
        }
      />

      {/* Step 1 — Select Class */}
      {step === 1 && (
        <Card className="max-w-lg border-gray-200 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-base text-gray-800">Class Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Class <span className="text-red-500">*</span></Label>
                <Select value={classInfo.class} onValueChange={(v) => setClassInfo((c) => ({ ...c, class: v }))}>
                  <SelectTrigger><SelectValue placeholder="Select class" /></SelectTrigger>
                  <SelectContent>
                    {CLASS_OPTIONS.map((c) => (
                      <SelectItem key={c} value={c}>Class {c}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Section <span className="text-red-500">*</span></Label>
                <Select value={classInfo.section} onValueChange={(v) => setClassInfo((c) => ({ ...c, section: v }))}>
                  <SelectTrigger><SelectValue placeholder="Select section" /></SelectTrigger>
                  <SelectContent>
                    {SECTION_OPTIONS.map((s) => (
                      <SelectItem key={s} value={s}>Section {s}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Date <span className="text-red-500">*</span></Label>
              <Input
                type="date"
                value={classInfo.date}
                max={new Date().toISOString().split("T")[0]}
                onChange={(e) => setClassInfo((c) => ({ ...c, date: e.target.value }))}
              />
            </div>

            <div className="space-y-1.5">
              <Label>Academic Year <span className="text-red-500">*</span></Label>
              <Input
                placeholder="e.g. 2024-2025"
                value={classInfo.academicYear}
                onChange={(e) => setClassInfo((c) => ({ ...c, academicYear: e.target.value }))}
              />
            </div>

            <div className="space-y-1.5">
              <Label>Attendance Type</Label>
              <Select value={classInfo.type} onValueChange={(v) => setClassInfo((c) => ({ ...c, type: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="general">General</SelectItem>
                  <SelectItem value="subject_wise">Subject Wise</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Button
              className="w-full bg-blue-600 hover:bg-blue-700 gap-2"
              onClick={handleClassSubmit}
            >
              <Users className="w-4 h-4" />
              Load Students
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Step 2 — Mark Attendance */}
      {step === 2 && (
        <div className="space-y-4">
          {/* Summary bar */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 flex-1">
              {Object.entries(summary).map(([status, count]) => (
                <span key={status} className={`text-xs px-3 py-1 rounded-full font-medium border ${
                  status === "present" ? "bg-green-50 text-green-700 border-green-200" :
                  status === "absent"  ? "bg-red-50 text-red-700 border-red-200" :
                  status === "late"    ? "bg-yellow-50 text-yellow-700 border-yellow-200" :
                  "bg-gray-50 text-gray-600 border-gray-200"
                }`}>
                  {status.replace("_", " ")}: {count}
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" className="text-green-600 border-green-300 text-xs"
                onClick={() => markAll("present")}>All Present</Button>
              <Button size="sm" variant="outline" className="text-red-600 border-red-300 text-xs"
                onClick={() => markAll("absent")}>All Absent</Button>
            </div>
          </div>

          {/* Student list */}
          {loadingStudents ? (
            <div className="flex items-center justify-center h-40 text-gray-500">
              <Loader2 className="w-6 h-6 animate-spin mr-2" /> Loading students...
            </div>
          ) : students.length === 0 ? (
            <div className="text-center py-16 text-gray-500">
              No students found for Class {classInfo.class}-{classInfo.section}.
            </div>
          ) : (
            <div className="space-y-2">
              {students.map((student, index) => {
                const user = student.user || {};
                const currentStatus = attendance[student._id]?.status || "present";
                return (
                  <Card key={student._id} className="border-gray-200 shadow-none">
                    <CardContent className="py-3 px-4">
                      <div className="flex items-center gap-4">
                        {/* Index */}
                        <span className="text-xs text-gray-400 w-6 text-right">{index + 1}</span>

                        {/* Avatar + Name */}
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          <Avatar className="h-8 w-8 shrink-0">
                            <AvatarFallback className="bg-blue-100 text-blue-700 text-xs font-semibold">
                              {getInitials(user.firstName, user.lastName)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-gray-900 truncate">
                              {user.firstName} {user.lastName}
                            </p>
                            <p className="text-xs text-gray-500">Roll: {student.rollNumber}</p>
                          </div>
                        </div>

                        {/* Status buttons */}
                        <div className="flex items-center gap-1.5">
                          {STATUS_OPTIONS.map((opt) => (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => setStatus(student._id, opt.value)}
                              className={`px-3 py-1 text-xs rounded-full border font-medium transition-all ${
                                currentStatus === opt.value
                                  ? opt.color + " ring-1 ring-offset-1 ring-current"
                                  : "bg-white text-gray-400 border-gray-200 hover:border-gray-300"
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>

                        {/* Remark (show only for absent/excused) */}
                        {(currentStatus === "absent" || currentStatus === "excused") && (
                          <Input
                            placeholder="Remark..."
                            className="w-36 h-7 text-xs"
                            value={attendance[student._id]?.remark || ""}
                            onChange={(e) => setRemark(student._id, e.target.value)}
                          />
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}

          {/* Submit */}
          {students.length > 0 && (
            <div className="flex items-center gap-3 pt-2 pb-8">
              <Button
                className="bg-blue-600 hover:bg-blue-700 gap-2 px-6"
                onClick={handleSubmit}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /> Saving...</>
                ) : (
                  <><Save className="w-4 h-4" /> Save Attendance</>
                )}
              </Button>
              <Button variant="outline" onClick={() => navigate("/attendance")}>
                Cancel
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default MarkAttendancePage;
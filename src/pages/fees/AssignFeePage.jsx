import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { ArrowLeft, Loader2, Save } from "lucide-react";

import {
  useAssignFeeMutation,
  useGetFeeStructuresQuery,
} from "@/features/fees/feeApi";
import { useGetStudentsQuery } from "@/features/students/studentApi";
import PageHeader from "@/components/common/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select, SelectContent, SelectItem,
  SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { formatCurrency } from "@/utils/formatters";

const CLASS_OPTIONS = ["LKG","UKG","1","2","3","4","5","6","7","8","9","10","11","12"];
const SECTION_OPTIONS = ["A","B","C","D","E"];

const schema = z.object({
  feeStructure: z.string().min(1, "Please select a fee structure"),
  academicYear: z.string().regex(/^\d{4}-\d{4}$/, "Format: YYYY-YYYY"),
  dueDate:      z.string().min(1, "Due date is required"),
});

const AssignFeePage = () => {
  const navigate = useNavigate();
  const [assignFee, { isLoading: isSubmitting }] = useAssignFeeMutation();

  const [selectedStudents, setSelectedStudents] = useState([]);
  const [classFilter, setClassFilter] = useState({ class: "", section: "" });

  // Load fee structures
  const { data: structuresData } = useGetFeeStructuresQuery({});
  const structures = structuresData?.data?.structures || [];

  // Load students when class+section selected
  const { data: studentsData } = useGetStudentsQuery(
    { class: classFilter.class, section: classFilter.section, limit: 100 },
    { skip: !classFilter.class || !classFilter.section }
  );
  const students = studentsData?.data?.students || [];

  const {
    register, handleSubmit, watch, setValue,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema) });

  // Show selected structure details
  const selectedStructureId = watch("feeStructure");
  const selectedStructure = structures.find((s) => s._id === selectedStructureId);

  const toggleStudent = (id) =>
    setSelectedStudents((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
    );

  const toggleAll = () =>
    setSelectedStudents(
      selectedStudents.length === students.length ? [] : students.map((s) => s._id)
    );

  const onSubmit = async (data) => {
    if (selectedStudents.length === 0) {
      toast.error("Please select at least one student.");
      return;
    }

    // Assign one by one (backend only supports single student per call)
    let successCount = 0;
    let failCount = 0;

    for (const studentId of selectedStudents) {
      try {
        await assignFee({
          student:      studentId,
          feeStructure: data.feeStructure,
          academicYear: data.academicYear,
          dueDate:      data.dueDate,
        }).unwrap();
        successCount++;
      } catch (err) {
        failCount++;
      }
    }

    if (successCount > 0) toast.success(`Fee assigned to ${successCount} student(s)!`);
    if (failCount > 0)    toast.error(`Failed for ${failCount} student(s) (already assigned?).`);
    if (successCount > 0) navigate("/fees");
  };

  return (
    <div>
      <PageHeader
        title="Assign Fee"
        subtitle="Assign a fee structure to students"
        actions={
          <Button variant="outline" size="sm"
            onClick={() => navigate("/fees")} className="gap-2">
            <ArrowLeft className="w-4 h-4" /> Back
          </Button>
        }
      />

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 max-w-4xl">

        {/* Fee Structure + Dates */}
        <Card className="border-gray-200 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-base text-gray-800">Fee Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            {/* Structure picker */}
            <div className="space-y-1.5">
              <Label>Fee Structure <span className="text-red-500">*</span></Label>
              <Select
                value={watch("feeStructure") || ""}
                onValueChange={(v) => setValue("feeStructure", v, { shouldValidate: true })}
              >
                <SelectTrigger className={errors.feeStructure ? "border-red-400" : ""}>
                  <SelectValue placeholder="Select a fee structure" />
                </SelectTrigger>
                <SelectContent>
                  {structures.length === 0 && (
                    <SelectItem value="_none" disabled>
                      No structures found — create one first
                    </SelectItem>
                  )}
                  {structures.map((s) => (
                    <SelectItem key={s._id} value={s._id}>
                      {s.name} — Class {s.class} ({s.academicYear})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.feeStructure && (
                <p className="text-xs text-red-500">{errors.feeStructure.message}</p>
              )}
            </div>

            {/* Show structure breakdown */}
            {selectedStructure && (
              <div className="bg-gray-50 rounded-lg p-4 space-y-2">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                  Structure Preview
                </p>
                {selectedStructure.components?.map((c, i) => (
                  <div key={i} className="flex justify-between text-sm">
                    <span className="text-gray-600">{c.name}</span>
                    <span className="font-medium">{formatCurrency(c.amount)}</span>
                  </div>
                ))}
                <div className="flex justify-between text-sm font-semibold border-t border-gray-200 pt-2 mt-2">
                  <span>Total</span>
                  <span>{formatCurrency(selectedStructure.totalAmount)}</span>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="space-y-1.5">
                <Label>Academic Year <span className="text-red-500">*</span></Label>
                <Input placeholder="e.g. 2024-2025" {...register("academicYear")}
                  className={errors.academicYear ? "border-red-400" : ""} />
                {errors.academicYear && (
                  <p className="text-xs text-red-500">{errors.academicYear.message}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label>Due Date <span className="text-red-500">*</span></Label>
                <Input type="date" {...register("dueDate")}
                  className={errors.dueDate ? "border-red-400" : ""} />
                {errors.dueDate && (
                  <p className="text-xs text-red-500">{errors.dueDate.message}</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Select Students */}
        <Card className="border-gray-200 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-base text-gray-800">Select Students</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-3">
              <Select value={classFilter.class}
                onValueChange={(v) => setClassFilter((f) => ({ ...f, class: v }))}>
                <SelectTrigger className="w-36">
                  <SelectValue placeholder="Class" />
                </SelectTrigger>
                <SelectContent>
                  {CLASS_OPTIONS.map((c) => (
                    <SelectItem key={c} value={c}>Class {c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={classFilter.section}
                onValueChange={(v) => setClassFilter((f) => ({ ...f, section: v }))}>
                <SelectTrigger className="w-36">
                  <SelectValue placeholder="Section" />
                </SelectTrigger>
                <SelectContent>
                  {SECTION_OPTIONS.map((s) => (
                    <SelectItem key={s} value={s}>Section {s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {classFilter.class && classFilter.section && students.length === 0 && (
              <p className="text-sm text-gray-400 py-3">
                No students found for Class {classFilter.class}-{classFilter.section}.
              </p>
            )}

            {students.length > 0 && (
              <>
                <div className="flex items-center justify-between text-sm">
                  <button type="button" onClick={toggleAll}
                    className="text-blue-600 hover:underline">
                    {selectedStudents.length === students.length ? "Deselect All" : "Select All"}
                  </button>
                  <span className="text-gray-500">
                    {selectedStudents.length} / {students.length} selected
                  </span>
                </div>
                <div className="max-h-64 overflow-y-auto space-y-1 border border-gray-100 rounded-lg p-2">
                  {students.map((s) => {
                    const u = s.user || {};
                    const isSelected = selectedStudents.includes(s._id);
                    return (
                      <label key={s._id}
                        className={`flex items-center gap-3 px-3 py-2 rounded-md cursor-pointer transition-colors ${
                          isSelected ? "bg-blue-50" : "hover:bg-gray-50"
                        }`}>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleStudent(s._id)}
                          className="rounded border-gray-300"
                        />
                        <span className="text-sm text-gray-800 flex-1">
                          {u.firstName} {u.lastName}
                        </span>
                        <span className="text-xs text-gray-400">Roll: {s.rollNumber}</span>
                      </label>
                    );
                  })}
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Submit */}
        <div className="flex items-center gap-3 pb-8">
          <Button
            type="submit"
            className="bg-blue-600 hover:bg-blue-700 gap-2 px-6"
            disabled={isSubmitting}
          >
            {isSubmitting
              ? <><Loader2 className="w-4 h-4 animate-spin" /> Assigning...</>
              : <><Save className="w-4 h-4" /> Assign Fee</>
            }
          </Button>
          <Button type="button" variant="outline" onClick={() => navigate("/fees")}>
            Cancel
          </Button>
        </div>
      </form>
    </div>
  );
};

export default AssignFeePage;
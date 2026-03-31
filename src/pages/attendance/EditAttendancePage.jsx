import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { ArrowLeft, Loader2, Save } from "lucide-react";
import { format } from "date-fns";

import {
  useGetAttendanceByIdQuery,
  useUpdateAttendanceMutation,
} from "@/features/attendance/attendanceApi";
import PageHeader from "@/components/common/PageHeader";
import LoadingSpinner from "@/components/common/LoadingSpinner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { getInitials } from "@/utils/formatters";

const STATUS_OPTIONS = [
  { value: "present",  label: "Present",  color: "text-green-600 bg-green-50 border-green-200" },
  { value: "absent",   label: "Absent",   color: "text-red-600 bg-red-50 border-red-200" },
  { value: "late",     label: "Late",     color: "text-yellow-600 bg-yellow-50 border-yellow-200" },
  { value: "half_day", label: "Half Day", color: "text-orange-600 bg-orange-50 border-orange-200" },
  { value: "excused",  label: "Excused",  color: "text-blue-600 bg-blue-50 border-blue-200" },
];

const EditAttendancePage = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const { data, isLoading } = useGetAttendanceByIdQuery(id);
  const [updateAttendance, { isLoading: isSubmitting }] = useUpdateAttendanceMutation();

  const [attendance, setAttendance] = useState({});

  const record = data?.data;

  useEffect(() => {
    if (record?.records) {
      const initial = {};
      record.records.forEach((r) => {
        const studentId = r.student?._id || r.student;
        initial[studentId] = { status: r.status, remark: r.remark || "" };
      });
      setAttendance(initial);
    }
  }, [record]);

  const setStatus = (studentId, status) => {
    setAttendance((prev) => ({ ...prev, [studentId]: { ...prev[studentId], status } }));
  };

  const setRemark = (studentId, remark) => {
    setAttendance((prev) => ({ ...prev, [studentId]: { ...prev[studentId], remark } }));
  };

  const handleSubmit = async () => {
    const records = (record?.records || []).map((r) => {
      const studentId = r.student?._id || r.student;
      return {
        student: studentId,
        status: attendance[studentId]?.status || r.status,
        remark: attendance[studentId]?.remark || undefined,
      };
    });

    try {
      await updateAttendance({ id, records }).unwrap();
      toast.success("Attendance updated successfully!");
      navigate(`/attendance/${id}`);
    } catch (err) {
      toast.error(err?.data?.message || "Failed to update. Can only edit within 24 hours.");
    }
  };

  if (isLoading) return <LoadingSpinner />;

  return (
    <div>
      <PageHeader
        title={`Edit Attendance — Class ${record?.class}-${record?.section}`}
        subtitle={record?.date ? format(new Date(record.date), "EEEE, dd MMMM yyyy") : ""}
        actions={
          <Button variant="outline" size="sm"
            onClick={() => navigate(`/attendance/${id}`)} className="gap-2">
            <ArrowLeft className="w-4 h-4" /> Back
          </Button>
        }
      />

      <div className="space-y-2 max-w-4xl">
        {(record?.records || []).map((r, index) => {
          const student = r.student || {};
          const user = student.user || {};
          const studentId = student._id || r.student;
          const currentStatus = attendance[studentId]?.status || r.status;

          return (
            <Card key={studentId} className="border-gray-200 shadow-none">
              <CardContent className="py-3 px-4">
                <div className="flex items-center gap-4">
                  <span className="text-xs text-gray-400 w-6">{index + 1}</span>
                  <Avatar className="h-8 w-8 shrink-0">
                    <AvatarFallback className="bg-blue-100 text-blue-700 text-xs font-semibold">
                      {getInitials(user.firstName, user.lastName)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {user.firstName} {user.lastName}
                    </p>
                    <p className="text-xs text-gray-500">Roll: {student.rollNumber}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {STATUS_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setStatus(studentId, opt.value)}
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
                  {(currentStatus === "absent" || currentStatus === "excused") && (
                    <Input
                      placeholder="Remark..."
                      className="w-36 h-7 text-xs"
                      value={attendance[studentId]?.remark || ""}
                      onChange={(e) => setRemark(studentId, e.target.value)}
                    />
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="flex items-center gap-3 pt-4 pb-8">
        <Button
          className="bg-blue-600 hover:bg-blue-700 gap-2 px-6"
          onClick={handleSubmit}
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <><Loader2 className="w-4 h-4 animate-spin" /> Saving...</>
          ) : (
            <><Save className="w-4 h-4" /> Update Attendance</>
          )}
        </Button>
        <Button variant="outline" onClick={() => navigate(`/attendance/${id}`)}>
          Cancel
        </Button>
      </div>
    </div>
  );
};

export default EditAttendancePage;
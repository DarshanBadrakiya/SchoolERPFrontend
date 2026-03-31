import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { useState } from "react";
import { ArrowLeft, Pencil, Trash2, GraduationCap, Briefcase } from "lucide-react";

import {
  useGetTeacherByIdQuery,
  useDeleteTeacherMutation,
} from "@/features/teachers/teacherApi";
import { usePermission } from "@/hooks/usePermission";
import PageHeader from "@/components/common/PageHeader";
import LoadingSpinner from "@/components/common/LoadingSpinner";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { formatDate, getInitials, formatCurrency } from "@/utils/formatters";
import { STATUS_COLORS } from "@/utils/constants";

const InfoRow = ({ label, value }) => (
  <div>
    <p className="text-xs text-gray-500 mb-0.5">{label}</p>
    <p className="text-sm font-medium text-gray-800">{value || "—"}</p>
  </div>
);

const TeacherDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { can } = usePermission();
  const [showDelete, setShowDelete] = useState(false);

  const { data, isLoading } = useGetTeacherByIdQuery(id);
  const [deleteTeacher, { isLoading: isDeleting }] = useDeleteTeacherMutation();

  if (isLoading) return <LoadingSpinner />;

  const teacher = data?.data;
  const user = teacher?.user || {};
  const status = teacher?.status || "active";

  const handleDelete = async () => {
    try {
      await deleteTeacher(id).unwrap();
      toast.success("Teacher deleted successfully!");
      navigate("/teachers");
    } catch (err) {
      toast.error(err?.data?.message || "Failed to delete teacher.");
    }
  };

  return (
    <div>
      <PageHeader
        title="Teacher Details"
        actions={
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => navigate("/teachers")} className="gap-2">
              <ArrowLeft className="w-4 h-4" /> Back
            </Button>
            {can("teacher:update") && (
              <Button variant="outline" size="sm"
                onClick={() => navigate(`/teachers/${id}/edit`)}
                className="gap-2 text-amber-600 border-amber-300 hover:bg-amber-50">
                <Pencil className="w-4 h-4" /> Edit
              </Button>
            )}
            {can("teacher:delete") && (
              <Button variant="outline" size="sm"
                onClick={() => setShowDelete(true)}
                className="gap-2 text-red-600 border-red-300 hover:bg-red-50">
                <Trash2 className="w-4 h-4" /> Delete
              </Button>
            )}
          </div>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left — Profile Card */}
        <Card className="border-gray-200 shadow-sm">
          <CardContent className="pt-6 flex flex-col items-center text-center">
            <Avatar className="h-20 w-20 mb-4">
              <AvatarFallback className="bg-blue-100 text-blue-700 text-2xl font-bold">
                {getInitials(user.firstName, user.lastName)}
              </AvatarFallback>
            </Avatar>
            <h2 className="text-lg font-semibold text-gray-900">
              {user.firstName} {user.lastName}
            </h2>
            <p className="text-sm text-gray-500 mb-2">{user.email}</p>
            <Badge className={`${STATUS_COLORS[status]} border-0 capitalize mb-4`}>
              {status.replace("_", " ")}
            </Badge>
            <Separator className="mb-4" />
            <div className="w-full space-y-3 text-left">
              <InfoRow label="Employee ID" value={teacher?.employeeId} />
              <InfoRow label="Department" value={teacher?.department} />
              <InfoRow label="Experience" value={teacher?.experience != null ? `${teacher.experience} years` : null} />
              <InfoRow label="Employment Type" value={teacher?.employmentType?.replace("_", " ")} />
              <InfoRow label="Joining Date" value={formatDate(teacher?.joiningDate)} />
            </div>
          </CardContent>
        </Card>

        {/* Right — Details */}
        <div className="lg:col-span-2 space-y-5">
          {/* Personal Info */}
          <Card className="border-gray-200 shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold text-gray-700 uppercase tracking-wide">
                Personal Information
              </CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-4">
              <InfoRow label="Phone" value={user.phone} />
              <InfoRow label="Gender" value={user.gender} />
              <InfoRow label="Date of Birth" value={formatDate(user.dateOfBirth)} />
              <InfoRow label="Blood Group" value={user.bloodGroup} />
              <div className="col-span-2">
                <InfoRow
                  label="Address"
                  value={
                    user.address
                      ? [user.address.street, user.address.city, user.address.state, user.address.pincode]
                          .filter(Boolean).join(", ")
                      : null
                  }
                />
              </div>
            </CardContent>
          </Card>

          {/* Subjects & Classes */}
          <Card className="border-gray-200 shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold text-gray-700 uppercase tracking-wide">
                Subjects & Classes
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-xs text-gray-500 mb-2">Subjects</p>
                <div className="flex flex-wrap gap-2">
                  {(teacher?.subjects || []).map((s) => (
                    <Badge key={s} variant="secondary">{s}</Badge>
                  ))}
                  {!teacher?.subjects?.length && <span className="text-sm text-gray-400">—</span>}
                </div>
              </div>
              <div>
                <p className="text-xs text-gray-500 mb-2">Classes Assigned</p>
                <div className="flex flex-wrap gap-2">
                  {(teacher?.classesAssigned || []).map((c, i) => (
                    <Badge key={i} variant="outline">
                      Class {c.class}-{c.section}
                    </Badge>
                  ))}
                  {!teacher?.classesAssigned?.length && <span className="text-sm text-gray-400">—</span>}
                </div>
              </div>
              {teacher?.isClassTeacher && teacher?.classTeacherOf?.class && (
                <div className="flex items-center gap-2 text-sm text-blue-700 bg-blue-50 rounded-md px-3 py-2">
                  <GraduationCap className="w-4 h-4" />
                  Class Teacher of {teacher.classTeacherOf.class}-{teacher.classTeacherOf.section}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Qualifications */}
          {teacher?.qualifications?.length > 0 && (
            <Card className="border-gray-200 shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold text-gray-700 uppercase tracking-wide">
                  Qualifications
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {teacher.qualifications.map((q, i) => (
                  <div key={i} className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                    <Briefcase className="w-4 h-4 text-gray-400 mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-gray-800">{q.degree}</p>
                      <p className="text-xs text-gray-500">{q.institution} {q.passingYear ? `· ${q.passingYear}` : ""}</p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {/* Salary */}
          {teacher?.salary && (
            <Card className="border-gray-200 shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold text-gray-700 uppercase tracking-wide">
                  Salary Information
                </CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-3 gap-4">
                <InfoRow label="Basic" value={formatCurrency(teacher.salary.basic)} />
                <InfoRow label="Allowances" value={formatCurrency(teacher.salary.allowances)} />
                <InfoRow label="Deductions" value={formatCurrency(teacher.salary.deductions)} />
                <div className="col-span-3 pt-2 border-t border-gray-100">
                  <InfoRow
                    label="Net Salary"
                    value={formatCurrency(
                      (teacher.salary.basic || 0) +
                      (teacher.salary.allowances || 0) -
                      (teacher.salary.deductions || 0)
                    )}
                  />
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={showDelete}
        onOpenChange={setShowDelete}
        onConfirm={handleDelete}
        isLoading={isDeleting}
        title="Delete Teacher"
        description="This will permanently delete the teacher and their login account."
        confirmLabel="Delete"
        variant="destructive"
      />
    </div>
  );
};

export default TeacherDetailPage;
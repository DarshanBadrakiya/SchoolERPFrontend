import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import {
  ArrowLeft, Pencil, Trash2, GraduationCap,
  Phone, Mail, MapPin, Calendar, Droplets,
  User, BookOpen, Users,
} from "lucide-react";

import { useGetStudentByIdQuery, useDeleteStudentMutation }
  from "@/features/students/studentApi";
import { usePermission } from "@/hooks/usePermission";
import PageHeader from "@/components/common/PageHeader";
import LoadingSpinner from "@/components/common/LoadingSpinner";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { formatDate, getInitials } from "@/utils/formatters";
import { useState } from "react";

const InfoRow = ({ icon: Icon, label, value }) => (
  <div className="flex items-start gap-3 py-2.5">
    <div className="w-8 h-8 bg-gray-100 rounded-lg flex items-center
      justify-center shrink-0 mt-0.5">
      <Icon className="w-4 h-4 text-gray-500" />
    </div>
    <div>
      <p className="text-xs text-gray-500 font-medium">{label}</p>
      <p className="text-sm text-gray-900 font-medium mt-0.5">
        {value || "—"}
      </p>
    </div>
  </div>
);

const StudentDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { can } = usePermission();
  const [deleteDialog, setDeleteDialog] = useState(false);

  const { data, isLoading } = useGetStudentByIdQuery(id);
  const [deleteStudent, { isLoading: isDeleting }] = useDeleteStudentMutation();

  const student = data?.data;
  const user = student?.user;

  const handleDelete = async () => {
    try {
      await deleteStudent(id).unwrap();
      toast.success("Student deleted successfully.");
      navigate("/students");
    } catch (err) {
      toast.error(err?.data?.message || "Failed to delete student.");
    }
  };

  if (isLoading) return <LoadingSpinner />;
  if (!student) return (
    <div className="text-center py-16 text-gray-500">Student not found.</div>
  );

  return (
    <div>
      <PageHeader
        title="Student Profile"
        subtitle="View complete student information"
        actions={
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate("/students")}
              className="gap-2"
            >
              <ArrowLeft className="w-4 h-4" /> Back
            </Button>
            {can("student:update") && (
              <Button
                size="sm"
                className="bg-blue-600 hover:bg-blue-700 gap-2"
                onClick={() => navigate(`/students/${id}/edit`)}
              >
                <Pencil className="w-4 h-4" /> Edit
              </Button>
            )}
            {can("student:delete") && (
              <Button
                size="sm"
                variant="destructive"
                className="gap-2"
                onClick={() => setDeleteDialog(true)}
              >
                <Trash2 className="w-4 h-4" /> Delete
              </Button>
            )}
          </div>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left — Profile Card */}
        <Card className="border-gray-200 shadow-sm">
          <CardContent className="pt-6">
            <div className="flex flex-col items-center text-center">
              <Avatar className="w-24 h-24 mb-4">
                <AvatarFallback className="bg-blue-100 text-blue-700
                  text-2xl font-bold">
                  {getInitials(user?.firstName, user?.lastName)}
                </AvatarFallback>
              </Avatar>
              <h2 className="text-lg font-bold text-gray-900">
                {user?.firstName} {user?.lastName}
              </h2>
              <p className="text-sm text-gray-500 mt-0.5">{user?.email}</p>
              <div className="flex gap-2 mt-3">
                <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100">
                  Class {student.class} - {student.section}
                </Badge>
                <Badge
                  className={
                    user?.isActive
                      ? "bg-green-100 text-green-700 hover:bg-green-100"
                      : "bg-red-100 text-red-700 hover:bg-red-100"
                  }
                >
                  {user?.isActive ? "Active" : "Inactive"}
                </Badge>
              </div>

              <Separator className="my-4 w-full" />

              <div className="w-full space-y-1">
                <div className="flex justify-between text-sm py-1.5">
                  <span className="text-gray-500">Admission No.</span>
                  <span className="font-mono font-medium text-gray-900">
                    {student.admissionNumber || "—"}
                  </span>
                </div>
                <div className="flex justify-between text-sm py-1.5">
                  <span className="text-gray-500">Roll No.</span>
                  <span className="font-medium text-gray-900">
                    {student.rollNumber || "—"}
                  </span>
                </div>
                <div className="flex justify-between text-sm py-1.5">
                  <span className="text-gray-500">Blood Group</span>
                  <span className="font-medium text-red-600">
                    {student.bloodGroup || "—"}
                  </span>
                </div>
                <div className="flex justify-between text-sm py-1.5">
                  <span className="text-gray-500">Gender</span>
                  <span className="font-medium text-gray-900 capitalize">
                    {user?.gender || "—"}
                  </span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Right — Details */}
        <div className="lg:col-span-2 space-y-5">
          {/* Personal Info */}
          <Card className="border-gray-200 shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <User className="w-4 h-4 text-blue-600" />
                Personal Information
              </CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-x-6">
              <InfoRow
                icon={Calendar}
                label="Date of Birth"
                value={formatDate(user?.dateOfBirth)}
              />
              <InfoRow
                icon={Phone}
                label="Phone"
                value={user?.phone}
              />
              <InfoRow
                icon={Mail}
                label="Email"
                value={user?.email}
              />
              <InfoRow
                icon={Droplets}
                label="Blood Group"
                value={student.bloodGroup}
              />
              <InfoRow
                icon={MapPin}
                label="Address"
                value={user?.address
                  ? `${user.address.street || ""} ${user.address.city || ""}
                    ${user.address.state || ""}`.trim()
                  : null}
              />
            </CardContent>
          </Card>

          {/* Academic Info */}
          <Card className="border-gray-200 shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-green-600" />
                Academic Information
              </CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-x-6">
              <InfoRow
                icon={GraduationCap}
                label="Class & Section"
                value={`Class ${student.class} - Section ${student.section}`}
              />
              <InfoRow
                icon={BookOpen}
                label="Academic Year"
                value={student.academicYear}
              />
              <InfoRow
                icon={User}
                label="Admission Date"
                value={formatDate(student.admissionDate)}
              />
              {student.previousSchool && (
                <InfoRow
                  icon={GraduationCap}
                  label="Previous School"
                  value={student.previousSchool}
                />
              )}
            </CardContent>
          </Card>

          {/* Parent Info */}
          {student.parents && student.parents.length > 0 && (
            <Card className="border-gray-200 shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <Users className="w-4 h-4 text-purple-600" />
                  Parent / Guardian Information
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {student.parents.map((parent, index) => (
                    <div
                      key={index}
                      className="p-4 bg-gray-50 rounded-lg border border-gray-100"
                    >
                      <p className="text-xs text-gray-500 font-medium
                        capitalize mb-2">
                        {parent.relation || `Guardian ${index + 1}`}
                      </p>
                      <p className="text-sm font-semibold text-gray-900">
                        {parent.name || "—"}
                      </p>
                      {parent.phone && (
                        <p className="text-sm text-gray-600 flex items-center
                          gap-1.5 mt-1">
                          <Phone className="w-3.5 h-3.5" />
                          {parent.phone}
                        </p>
                      )}
                      {parent.email && (
                        <p className="text-sm text-gray-600 flex items-center
                          gap-1.5 mt-1">
                          <Mail className="w-3.5 h-3.5" />
                          {parent.email}
                        </p>
                      )}
                      {parent.occupation && (
                        <p className="text-xs text-gray-500 mt-1.5">
                          {parent.occupation}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Delete Dialog */}
      <ConfirmDialog
        open={deleteDialog}
        onOpenChange={setDeleteDialog}
        title="Delete Student"
        description={`Are you sure you want to delete ${user?.firstName} ${user?.lastName}? This action cannot be undone.`}
        confirmLabel="Delete"
        isLoading={isDeleting}
        onConfirm={handleDelete}
      />
    </div>
  );
};

export default StudentDetailPage;
import { useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { ArrowLeft, Loader2, Save, Plus, Trash2 } from "lucide-react";
import { useFieldArray } from "react-hook-form";

import {
  useCreateTeacherMutation,
  useUpdateTeacherMutation,
  useGetTeacherByIdQuery,
} from "@/features/teachers/teacherApi";
import PageHeader from "@/components/common/PageHeader";
import LoadingSpinner from "@/components/common/LoadingSpinner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { GENDER_OPTIONS } from "@/utils/constants";

const EMPLOYMENT_TYPES = [
  { label: "Full Time", value: "full_time" },
  { label: "Part Time", value: "part_time" },
  { label: "Contract", value: "contract" },
  { label: "Substitute", value: "substitute" },
];

const DEPARTMENT_OPTIONS = [
  "Science", "Mathematics", "English", "Social Studies",
  "Hindi", "Computer Science", "Physical Education", "Arts", "Music",
];

const createSchema = z.object({
  firstName: z.string().min(2, "Min 2 characters"),
  lastName: z.string().min(2, "Min 2 characters"),
  email: z.string().email("Valid email required"),
  phone: z.string().optional(),
  gender: z.string().min(1, "Gender is required"),
  dateOfBirth: z.string().min(1, "Date of birth is required"),
  password: z
    .string()
    .min(8, "Min 8 characters")
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/,
      "Must have uppercase, lowercase, number & special char"
    ),
  employeeId: z.string().min(1, "Employee ID is required"),
  joiningDate: z.string().min(1, "Joining date is required"),
  employmentType: z.string().min(1, "Employment type is required"),
  department: z.string().optional(),
  subjects: z.string().min(1, "At least one subject required"),
  experience: z.string().optional(),
});

const editSchema = z.object({
  firstName: z.string().min(2, "Min 2 characters"),
  lastName: z.string().min(2, "Min 2 characters"),
  phone: z.string().optional(),
  gender: z.string().optional(),
  dateOfBirth: z.string().optional(),
  department: z.string().optional(),
  subjects: z.string().optional(),
  employmentType: z.string().optional(),
  experience: z.string().optional(),
});

const FormField = ({ label, error, required, children }) => (
  <div className="space-y-1.5">
    <Label>
      {label}
      {required && <span className="text-red-500 ml-0.5">*</span>}
    </Label>
    {children}
    {error && <p className="text-xs text-red-500">{error.message}</p>}
  </div>
);

const TeacherFormPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditing = Boolean(id);

  const { data: existingData, isLoading: isFetching } =
    useGetTeacherByIdQuery(id, { skip: !isEditing });

  const [createTeacher, { isLoading: isCreating }] = useCreateTeacherMutation();
  const [updateTeacher, { isLoading: isUpdating }] = useUpdateTeacherMutation();
  const isSubmitting = isCreating || isUpdating;

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(isEditing ? editSchema : createSchema),
    defaultValues: { employmentType: "full_time" },
  });

  useEffect(() => {
    if (isEditing && existingData?.data) {
      const t = existingData.data;
      const u = t.user || {};
      reset({
        firstName: u.firstName || "",
        lastName: u.lastName || "",
        phone: u.phone || "",
        gender: u.gender || "",
        dateOfBirth: u.dateOfBirth
          ? new Date(u.dateOfBirth).toISOString().split("T")[0]
          : "",
        department: t.department || "",
        subjects: (t.subjects || []).join(", "),
        employmentType: t.employmentType || "full_time",
        experience: t.experience?.toString() || "",
      });
    }
  }, [existingData, isEditing, reset]);

  const onSubmit = async (data) => {
    // Parse subjects from comma-separated string to array
    const subjectsArray = data.subjects
      ? data.subjects.split(",").map((s) => s.trim()).filter(Boolean)
      : [];

    try {
      if (isEditing) {
        const payload = {};
        if (data.firstName) payload.firstName = data.firstName;
        if (data.lastName) payload.lastName = data.lastName;
        if (data.phone?.trim()) payload.phone = data.phone.trim();
        if (data.gender) payload.gender = data.gender;
        if (data.dateOfBirth) payload.dateOfBirth = data.dateOfBirth;
        if (data.department?.trim()) payload.department = data.department.trim();
        if (subjectsArray.length) payload.subjects = subjectsArray;
        if (data.employmentType) payload.employmentType = data.employmentType;
        if (data.experience) payload.experience = Number(data.experience);

        await updateTeacher({ id, ...payload }).unwrap();
        toast.success("Teacher updated successfully!");
      } else {
        const payload = {
          firstName: data.firstName,
          lastName: data.lastName,
          email: data.email,
          phone: data.phone || undefined,
          password: data.password,
          gender: data.gender,
          dateOfBirth: data.dateOfBirth,
          employeeId: data.employeeId,
          joiningDate: data.joiningDate,
          employmentType: data.employmentType,
          department: data.department || undefined,
          subjects: subjectsArray,
          experience: data.experience ? Number(data.experience) : 0,
        };
        await createTeacher(payload).unwrap();
        toast.success("Teacher created successfully!");
      }
      navigate("/teachers");
    } catch (err) {
      const backendErrors = err?.data?.errors;
      if (backendErrors?.length > 0) {
        backendErrors.forEach((e) => toast.error(e));
      } else {
        toast.error(err?.data?.message || "Something went wrong.");
      }
    }
  };

  if (isEditing && isFetching) return <LoadingSpinner />;

  return (
    <div>
      <PageHeader
        title={isEditing ? "Edit Teacher" : "Add New Teacher"}
        subtitle={isEditing ? "Update teacher information" : "Register a new teacher"}
        actions={
          <Button variant="outline" size="sm" onClick={() => navigate("/teachers")} className="gap-2">
            <ArrowLeft className="w-4 h-4" /> Back
          </Button>
        }
      />

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 max-w-4xl">
        {/* Personal Information */}
        <Card className="border-gray-200 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-base text-gray-800">Personal Information</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <FormField label="First Name" error={errors.firstName} required>
              <Input placeholder="Enter first name" {...register("firstName")}
                className={errors.firstName ? "border-red-400" : ""} />
            </FormField>

            <FormField label="Last Name" error={errors.lastName} required>
              <Input placeholder="Enter last name" {...register("lastName")}
                className={errors.lastName ? "border-red-400" : ""} />
            </FormField>

            {!isEditing && (
              <FormField label="Email Address" error={errors.email} required>
                <Input type="email" placeholder="teacher@school.com" {...register("email")}
                  className={errors.email ? "border-red-400" : ""} />
              </FormField>
            )}

            <FormField label="Phone" error={errors.phone}>
              <Input placeholder="e.g. 9876543210" {...register("phone")} />
            </FormField>

            <FormField label="Gender" error={errors.gender} required={!isEditing}>
              <Select value={watch("gender")} onValueChange={(v) => setValue("gender", v)}>
                <SelectTrigger className={errors.gender ? "border-red-400" : ""}>
                  <SelectValue placeholder="Select gender" />
                </SelectTrigger>
                <SelectContent>
                  {GENDER_OPTIONS.map((g) => (
                    <SelectItem key={g.value} value={g.value}>{g.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>

            <FormField label="Date of Birth" error={errors.dateOfBirth} required={!isEditing}>
              <Input type="date" {...register("dateOfBirth")}
                className={errors.dateOfBirth ? "border-red-400" : ""} />
            </FormField>

            {!isEditing && (
              <FormField label="Password" error={errors.password} required>
                <Input type="password" placeholder="Min 8 chars, uppercase, number, symbol"
                  {...register("password")}
                  className={errors.password ? "border-red-400" : ""} />
              </FormField>
            )}
          </CardContent>
        </Card>

        {/* Professional Information */}
        <Card className="border-gray-200 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-base text-gray-800">Professional Information</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {!isEditing && (
              <>
                <FormField label="Employee ID" error={errors.employeeId} required>
                  <Input placeholder="e.g. EMP-2024-001" {...register("employeeId")}
                    className={errors.employeeId ? "border-red-400" : ""} />
                </FormField>

                <FormField label="Joining Date" error={errors.joiningDate} required>
                  <Input type="date" {...register("joiningDate")}
                    className={errors.joiningDate ? "border-red-400" : ""} />
                </FormField>
              </>
            )}

            <FormField label="Department" error={errors.department}>
              <Select value={watch("department")} onValueChange={(v) => setValue("department", v)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select department" />
                </SelectTrigger>
                <SelectContent>
                  {DEPARTMENT_OPTIONS.map((d) => (
                    <SelectItem key={d} value={d}>{d}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>

            <FormField label="Employment Type" error={errors.employmentType} required={!isEditing}>
              <Select value={watch("employmentType")} onValueChange={(v) => setValue("employmentType", v)}>
                <SelectTrigger className={errors.employmentType ? "border-red-400" : ""}>
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  {EMPLOYMENT_TYPES.map((t) => (
                    <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>

            <FormField
              label="Subjects (comma separated)"
              error={errors.subjects}
              required={!isEditing}
            >
              <Input
                placeholder="e.g. Physics, Chemistry, Mathematics"
                {...register("subjects")}
                className={errors.subjects ? "border-red-400" : ""}
              />
            </FormField>

            <FormField label="Years of Experience" error={errors.experience}>
              <Input type="number" min="0" placeholder="e.g. 5" {...register("experience")} />
            </FormField>
          </CardContent>
        </Card>

        {/* Submit */}
        <div className="flex items-center gap-3 pb-8">
          <Button
            type="submit"
            className="bg-blue-600 hover:bg-blue-700 gap-2 px-6"
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                {isEditing ? "Updating..." : "Creating..."}
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                {isEditing ? "Update Teacher" : "Create Teacher"}
              </>
            )}
          </Button>
          <Button type="button" variant="outline" onClick={() => navigate("/teachers")}>
            Cancel
          </Button>
        </div>
      </form>
    </div>
  );
};

export default TeacherFormPage;
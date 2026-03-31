import { useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { ArrowLeft, Loader2, Save } from "lucide-react";

import {
    useCreateStudentMutation,
    useUpdateStudentMutation,
    useGetStudentByIdQuery,
} from "@/features/students/studentApi";
import PageHeader from "@/components/common/PageHeader";
import LoadingSpinner from "@/components/common/LoadingSpinner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { GENDER_OPTIONS, BLOOD_GROUP_OPTIONS } from "@/utils/constants";

// ── Validation Schema ─────────────────────────────────────
const createSchema = z.object({
    firstName: z.string().min(2, "First name must be at least 2 characters"),
    lastName: z.string().min(2, "Last name must be at least 2 characters"),
    email: z.string().email("Please enter a valid email"),
    phone: z.string().optional(),
    gender: z.string().min(1, "Gender is required"),
    dateOfBirth: z.string().min(1, "Date of birth is required"),
    // Password required only when creating
    password: z
        .string()
        .min(8, "Password must be at least 8 characters")
        .regex(
            /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/,
            "Password must have uppercase, lowercase, number and special character (@$!%*?&)"
        ),
    admissionNumber: z.string().min(1, "Admission number is required"),
    admissionDate: z.string().min(1, "Admission date is required"),
    class: z.string().min(1, "Class is required"),
    section: z.string().min(1, "Section is required"),
    rollNumber: z.string().min(1, "Roll number is required"),
    academicYear: z
        .string()
        .regex(/^\d{4}-\d{4}$/, "Format must be YYYY-YYYY (e.g. 2024-2025)"),
    bloodGroup: z.string().optional(),
    // Parent fields (flattened for form simplicity)
    parentName: z.string().min(1, "Parent name is required"),
    parentRelation: z.string().min(1, "Relation is required"),
    parentPhone: z.string().optional(),
    parentEmail: z.string().optional(),
    parentOccupation: z.string().optional(),
});

const editSchema = z.object({
    firstName: z.string().min(2, "First name must be at least 2 characters"),
    lastName: z.string().min(2, "Last name must be at least 2 characters"),
    phone: z.string().optional(),
    gender: z.string().optional(),
    dateOfBirth: z.string().optional(),
    class: z.string().optional(),
    section: z.string().optional(),
    rollNumber: z.string().optional(),
    academicYear: z
        .string()
        .regex(/^\d{4}-\d{4}$/, "Format must be YYYY-YYYY")
        .optional()
        .or(z.literal("")),
    bloodGroup: z.string().optional(),
});

// ── Reusable Form Field ───────────────────────────────────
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

const CLASS_OPTIONS = [
    "LKG", "UKG", "1", "2", "3", "4", "5",
    "6", "7", "8", "9", "10", "11", "12",
];
const SECTION_OPTIONS = ["A", "B", "C", "D", "E"];
const RELATION_OPTIONS = [
    { label: "Father", value: "father" },
    { label: "Mother", value: "mother" },
    { label: "Guardian", value: "guardian" },
];

const StudentFormPage = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const isEditing = Boolean(id);

    const { data: existingData, isLoading: isFetching } =
        useGetStudentByIdQuery(id, { skip: !isEditing });

    const [createStudent, { isLoading: isCreating }] = useCreateStudentMutation();
    const [updateStudent, { isLoading: isUpdating }] = useUpdateStudentMutation();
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
    });

    // Pre-fill form when editing
    useEffect(() => {
        if (isEditing && existingData?.data) {
            const s = existingData.data;
            const u = s.user;
            reset({
                firstName: u?.firstName || "",
                lastName: u?.lastName || "",
                phone: u?.phone || "",
                gender: u?.gender || "",
                dateOfBirth: u?.dateOfBirth
                    ? new Date(u.dateOfBirth).toISOString().split("T")[0]
                    : "",
                class: s.class || "",
                section: s.section || "",
                rollNumber: s.rollNumber || "",
                academicYear: s.academicYear || "",
                bloodGroup: s.bloodGroup || "",
            });
        }
    }, [existingData, isEditing, reset]);

    const onSubmit = async (data) => {
        try {
            if (isEditing) {
                // Only include fields that have actual values — strip empty strings
                const payload = {};
                if (data.firstName) payload.firstName = data.firstName;
                if (data.lastName) payload.lastName = data.lastName;
                if (data.phone?.trim()) payload.phone = data.phone.trim();
                if (data.gender) payload.gender = data.gender;
                if (data.dateOfBirth) payload.dateOfBirth = data.dateOfBirth;
                if (data.class) payload.class = data.class;
                if (data.section) payload.section = data.section;
                if (data.rollNumber?.trim()) payload.rollNumber = data.rollNumber.trim();
                if (data.academicYear?.trim()) payload.academicYear = data.academicYear.trim();
                if (data.bloodGroup) payload.bloodGroup = data.bloodGroup;

                await updateStudent({ id, ...payload }).unwrap();
                toast.success("Student updated successfully!");
                navigate("/students");
            } else {
                // ... create logic stays the same
            }
        } catch (err) {
            // ← navigate("/students") must NOT be here for edit failures
            const backendErrors = err?.data?.errors;
            if (backendErrors?.length > 0) {
                backendErrors.forEach((e) => toast.error(e));
            } else {
                toast.error(err?.data?.message || "Something went wrong.");
            }
            // Don't navigate on error!
        }
    };

    if (isEditing && isFetching) return <LoadingSpinner />;

    return (
        <div>
            <PageHeader
                title={isEditing ? "Edit Student" : "Add New Student"}
                subtitle={
                    isEditing
                        ? "Update student information"
                        : "Fill in the details to register a new student"
                }
                actions={
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => navigate("/students")}
                        className="gap-2"
                    >
                        <ArrowLeft className="w-4 h-4" /> Back
                    </Button>
                }
            />

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 max-w-4xl">
                {/* Personal Information */}
                <Card className="border-gray-200 shadow-sm">
                    <CardHeader className="pb-3">
                        <CardTitle className="text-base text-gray-800">
                            Personal Information
                        </CardTitle>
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
                                <Input type="email" placeholder="student@school.com"
                                    {...register("email")}
                                    className={errors.email ? "border-red-400" : ""} />
                            </FormField>
                        )}

                        <FormField label="Phone Number" error={errors.phone}>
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

                        <FormField label="Blood Group" error={errors.bloodGroup}>
                            <Select value={watch("bloodGroup")} onValueChange={(v) => setValue("bloodGroup", v)}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select blood group" />
                                </SelectTrigger>
                                <SelectContent>
                                    {BLOOD_GROUP_OPTIONS.map((bg) => (
                                        <SelectItem key={bg.value} value={bg.value}>{bg.label}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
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

                {/* Academic Information */}
                <Card className="border-gray-200 shadow-sm">
                    <CardHeader className="pb-3">
                        <CardTitle className="text-base text-gray-800">
                            Academic Information
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                        {!isEditing && (
                            <>
                                <FormField label="Admission Number" error={errors.admissionNumber} required>
                                    <Input placeholder="e.g. ADM-2024-001" {...register("admissionNumber")}
                                        className={errors.admissionNumber ? "border-red-400" : ""} />
                                </FormField>

                                <FormField label="Admission Date" error={errors.admissionDate} required>
                                    <Input type="date" {...register("admissionDate")}
                                        className={errors.admissionDate ? "border-red-400" : ""} />
                                </FormField>
                            </>
                        )}

                        <FormField label="Academic Year" error={errors.academicYear} required={!isEditing}>
                            <Input placeholder="e.g. 2024-2025" {...register("academicYear")}
                                className={errors.academicYear ? "border-red-400" : ""} />
                        </FormField>

                        <FormField label="Class" error={errors.class} required={!isEditing}>
                            <Select value={watch("class")} onValueChange={(v) => setValue("class", v)}>
                                <SelectTrigger className={errors.class ? "border-red-400" : ""}>
                                    <SelectValue placeholder="Select class" />
                                </SelectTrigger>
                                <SelectContent>
                                    {CLASS_OPTIONS.map((c) => (
                                        <SelectItem key={c} value={c}>Class {c}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </FormField>

                        <FormField label="Section" error={errors.section} required={!isEditing}>
                            <Select value={watch("section")} onValueChange={(v) => setValue("section", v)}>
                                <SelectTrigger className={errors.section ? "border-red-400" : ""}>
                                    <SelectValue placeholder="Select section" />
                                </SelectTrigger>
                                <SelectContent>
                                    {SECTION_OPTIONS.map((s) => (
                                        <SelectItem key={s} value={s}>Section {s}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </FormField>

                        <FormField label="Roll Number" error={errors.rollNumber} required={!isEditing}>
                            <Input placeholder="e.g. 01" {...register("rollNumber")}
                                className={errors.rollNumber ? "border-red-400" : ""} />
                        </FormField>
                    </CardContent>
                </Card>

                {/* Parent Information — only shown when creating */}
                {!isEditing && (
                    <Card className="border-gray-200 shadow-sm">
                        <CardHeader className="pb-3">
                            <CardTitle className="text-base text-gray-800">
                                Parent / Guardian Information
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                            <FormField label="Parent / Guardian Name" error={errors.parentName} required>
                                <Input placeholder="Enter full name" {...register("parentName")}
                                    className={errors.parentName ? "border-red-400" : ""} />
                            </FormField>

                            <FormField label="Relation" error={errors.parentRelation} required>
                                <Select value={watch("parentRelation")}
                                    onValueChange={(v) => setValue("parentRelation", v)}>
                                    <SelectTrigger className={errors.parentRelation ? "border-red-400" : ""}>
                                        <SelectValue placeholder="Select relation" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {RELATION_OPTIONS.map((r) => (
                                            <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </FormField>

                            <FormField label="Parent Phone" error={errors.parentPhone}>
                                <Input placeholder="e.g. 9876543210" {...register("parentPhone")} />
                            </FormField>

                            <FormField label="Parent Email" error={errors.parentEmail}>
                                <Input type="email" placeholder="parent@email.com" {...register("parentEmail")} />
                            </FormField>

                            <FormField label="Occupation" error={errors.parentOccupation}>
                                <Input placeholder="e.g. Business" {...register("parentOccupation")} />
                            </FormField>
                        </CardContent>
                    </Card>
                )}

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
                                {isEditing ? "Update Student" : "Create Student"}
                            </>
                        )}
                    </Button>
                    <Button type="button" variant="outline" onClick={() => navigate("/students")}>
                        Cancel
                    </Button>
                </div>
            </form>
        </div>
    );
};

export default StudentFormPage;
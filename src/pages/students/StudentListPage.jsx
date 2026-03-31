import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  Plus, Search, Filter, Eye, Pencil,
  Trash2, GraduationCap, Phone,
} from "lucide-react";

import {
  useGetStudentsQuery,
  useDeleteStudentMutation,
} from "@/features/students/studentApi";
import { usePermission } from "@/hooks/usePermission";
import PageHeader from "@/components/common/PageHeader";
import DataTable from "@/components/common/DataTable";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { getInitials, formatDate } from "@/utils/formatters";

const CLASS_OPTIONS = [
  "All", "LKG", "UKG", "1", "2", "3", "4", "5",
  "6", "7", "8", "9", "10", "11", "12",
];
const SECTION_OPTIONS = ["All", "A", "B", "C", "D"];

const StudentListPage = () => {
  const navigate = useNavigate();
  const { can } = usePermission();

  // Filters & pagination state
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [selectedClass, setSelectedClass] = useState("");
  const [selectedSection, setSelectedSection] = useState("");

  // Delete dialog state
  const [deleteDialog, setDeleteDialog] = useState({
    open: false,
    studentId: null,
    studentName: "",
  });

  // API calls
  const { data, isLoading } = useGetStudentsQuery({
    page,
    limit: 10,
    search: search || undefined,
    class: selectedClass || undefined,
    section: selectedSection || undefined,
  });

  const [deleteStudent, { isLoading: isDeleting }] = useDeleteStudentMutation();

  const students = data?.data?.students || [];
  const pagination = data?.data?.pagination;

  // Handle search on Enter key
  const handleSearch = (e) => {
    if (e.key === "Enter") {
      setSearch(searchInput);
      setPage(1);
    }
  };

  // Handle delete
  const handleDeleteConfirm = async () => {
    try {
      await deleteStudent(deleteDialog.studentId).unwrap();
      toast.success(`${deleteDialog.studentName} deleted successfully.`);
      setDeleteDialog({ open: false, studentId: null, studentName: "" });
    } catch (err) {
      toast.error(err?.data?.message || "Failed to delete student.");
    }
  };

  // Table columns
  const columns = [
    {
      accessorKey: "user",
      header: "Student",
      cell: ({ row }) => {
        const student = row.original;
        const user = student.user;
        return (
          <div className="flex items-center gap-3">
            <Avatar className="w-9 h-9">
              <AvatarFallback className="bg-blue-100 text-blue-700 text-xs font-semibold">
                {getInitials(user?.firstName, user?.lastName)}
              </AvatarFallback>
            </Avatar>
            <div>
              <p className="font-medium text-gray-900 text-sm">
                {user?.firstName} {user?.lastName}
              </p>
              <p className="text-xs text-gray-500">{user?.email}</p>
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: "admissionNumber",
      header: "Admission No.",
      cell: ({ getValue }) => (
        <span className="font-mono text-xs bg-gray-100 px-2 py-1 rounded">
          {getValue() || "—"}
        </span>
      ),
    },
    {
      accessorKey: "class",
      header: "Class",
      cell: ({ row }) => (
        <Badge variant="secondary" className="bg-blue-50 text-blue-700">
          Class {row.original.class} - {row.original.section}
        </Badge>
      ),
    },
    {
      accessorKey: "rollNumber",
      header: "Roll No.",
      cell: ({ getValue }) => (
        <span className="text-gray-600">{getValue() || "—"}</span>
      ),
    },
    {
      accessorKey: "user.phone",
      header: "Contact",
      cell: ({ row }) => (
        <div className="flex items-center gap-1.5 text-gray-600 text-sm">
          <Phone className="w-3.5 h-3.5" />
          {row.original.user?.phone || "—"}
        </div>
      ),
    },
    {
      accessorKey: "user.isActive",
      header: "Status",
      cell: ({ row }) => (
        <Badge
          className={
            row.original.user?.isActive
              ? "bg-green-100 text-green-700 hover:bg-green-100"
              : "bg-red-100 text-red-700 hover:bg-red-100"
          }
        >
          {row.original.user?.isActive ? "Active" : "Inactive"}
        </Badge>
      ),
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => {
        const student = row.original;
        return (
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="w-8 h-8 text-gray-500 hover:text-blue-600"
              onClick={() => navigate(`/students/${student._id}`)}
            >
              <Eye className="w-4 h-4" />
            </Button>
            {can("student:update") && (
              <Button
                variant="ghost"
                size="icon"
                className="w-8 h-8 text-gray-500 hover:text-green-600"
                onClick={() => navigate(`/students/${student._id}/edit`)}
              >
                <Pencil className="w-4 h-4" />
              </Button>
            )}
            {can("student:delete") && (
              <Button
                variant="ghost"
                size="icon"
                className="w-8 h-8 text-gray-500 hover:text-red-600"
                onClick={() =>
                  setDeleteDialog({
                    open: true,
                    studentId: student._id,
                    studentName: `${student.user?.firstName} ${student.user?.lastName}`,
                  })
                }
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <div>
      <PageHeader
        title="Students"
        subtitle={`${pagination?.total || 0} total students`}
        actions={
          can("student:create") && (
            <Button
              className="bg-blue-600 hover:bg-blue-700 gap-2"
              onClick={() => navigate("/students/new")}
            >
              <Plus className="w-4 h-4" />
              Add Student
            </Button>
          )
        }
      />

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 mb-6">
        {/* Search */}
        <div className="relative flex-1 min-w-60">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2
            w-4 h-4 text-gray-400" />
          <Input
            placeholder="Search by name or email... (press Enter)"
            className="pl-9 h-9"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={handleSearch}
          />
        </div>

        {/* Class filter */}
        <Select
          value={selectedClass || "all"}
          onValueChange={(v) => {
            setSelectedClass(v === "all" ? "" : v);
            setPage(1);
          }}
        >
          <SelectTrigger className="w-36 h-9">
            <SelectValue placeholder="All Classes" />
          </SelectTrigger>
          <SelectContent>
            {CLASS_OPTIONS.map((c) => (
              <SelectItem key={c} value={c === "All" ? "all" : c}>
                {c === "All" ? "All Classes" : `Class ${c}`}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Section filter */}
        <Select
          value={selectedSection || "all"}
          onValueChange={(v) => {
            setSelectedSection(v === "all" ? "" : v);
            setPage(1);
          }}
        >
          <SelectTrigger className="w-36 h-9">
            <SelectValue placeholder="All Sections" />
          </SelectTrigger>
          <SelectContent>
            {SECTION_OPTIONS.map((s) => (
              <SelectItem key={s} value={s === "All" ? "all" : s}>
                {s === "All" ? "All Sections" : `Section ${s}`}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Clear filters */}
        {(search || selectedClass || selectedSection) && (
          <Button
            variant="ghost"
            size="sm"
            className="h-9 text-gray-500"
            onClick={() => {
              setSearch("");
              setSearchInput("");
              setSelectedClass("");
              setSelectedSection("");
              setPage(1);
            }}
          >
            Clear filters
          </Button>
        )}
      </div>

      {/* Table */}
      <DataTable
        columns={columns}
        data={students}
        isLoading={isLoading}
        pagination={pagination ? { ...pagination, limit: 10 } : null}
        onPageChange={setPage}
        emptyTitle="No students found"
        emptyDescription="Add your first student to get started."
      />

      {/* Delete Confirm Dialog */}
      <ConfirmDialog
        open={deleteDialog.open}
        onOpenChange={(open) => setDeleteDialog((d) => ({ ...d, open }))}
        title="Delete Student"
        description={`Are you sure you want to delete ${deleteDialog.studentName}? This will permanently remove their profile and all associated data.`}
        confirmLabel="Delete"
        isLoading={isDeleting}
        onConfirm={handleDeleteConfirm}
      />
    </div>
  );
};

export default StudentListPage;
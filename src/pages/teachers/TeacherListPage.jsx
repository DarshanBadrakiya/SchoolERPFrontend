import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Plus, Search, Eye, Pencil, Trash2, X } from "lucide-react";

import {
  useGetTeachersQuery,
  useDeleteTeacherMutation,
} from "@/features/teachers/teacherApi";
import { usePermission } from "@/hooks/usePermission";
import PageHeader from "@/components/common/PageHeader";
import DataTable from "@/components/common/DataTable";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getInitials } from "@/utils/formatters";
import { STATUS_COLORS } from "@/utils/constants";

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

const TeacherListPage = () => {
  const navigate = useNavigate();
  const { can } = usePermission();

  const [searchInput, setSearchInput] = useState("");
  const [filters, setFilters] = useState({ search: "", department: "", employmentType: "" });
  const [page, setPage] = useState(1);
  const [deleteId, setDeleteId] = useState(null);

  const queryParams = {
    page,
    limit: 10,
    ...(filters.search && { search: filters.search }),
    ...(filters.department && { department: filters.department }),
    ...(filters.employmentType && { employmentType: filters.employmentType }),
  };

  const { data, isLoading } = useGetTeachersQuery(queryParams);
  const [deleteTeacher, { isLoading: isDeleting }] = useDeleteTeacherMutation();

  const teachers = data?.data?.teachers || [];
  const pagination = data?.data?.pagination || {};

  const handleSearch = (e) => {
    if (e.key === "Enter") {
      setFilters((f) => ({ ...f, search: searchInput }));
      setPage(1);
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters((f) => ({ ...f, [key]: value === "all" ? "" : value }));
    setPage(1);
  };

  const clearFilters = () => {
    setSearchInput("");
    setFilters({ search: "", department: "", employmentType: "" });
    setPage(1);
  };

  const hasActiveFilters =
    filters.search || filters.department || filters.employmentType;

  const handleDelete = async () => {
    try {
      await deleteTeacher(deleteId).unwrap();
      toast.success("Teacher deleted successfully!");
      setDeleteId(null);
    } catch (err) {
      toast.error(err?.data?.message || "Failed to delete teacher.");
    }
  };

  const columns = [
    {
      header: "Teacher",
      cell: ({ row }) => {
        const t = row.original;
        const user = t.user || {};
        return (
          <div className="flex items-center gap-3">
            <Avatar className="h-9 w-9">
              <AvatarFallback className="bg-blue-100 text-blue-700 text-xs font-semibold">
                {getInitials(user.firstName, user.lastName)}
              </AvatarFallback>
            </Avatar>
            <div>
              <p className="font-medium text-gray-900 text-sm">
                {user.firstName} {user.lastName}
              </p>
              <p className="text-xs text-gray-500">{user.email}</p>
            </div>
          </div>
        );
      },
    },
    {
      header: "Employee ID",
      cell: ({ row }) => (
        <span className="text-sm font-mono text-gray-700">{row.original.employeeId}</span>
      ),
    },
    {
      header: "Department",
      cell: ({ row }) => (
        <span className="text-sm text-gray-700">{row.original.department || "—"}</span>
      ),
    },
    {
      header: "Subjects",
      cell: ({ row }) => {
        const subjects = row.original.subjects || [];
        return (
          <div className="flex flex-wrap gap-1">
            {subjects.slice(0, 2).map((s) => (
              <Badge key={s} variant="secondary" className="text-xs">
                {s}
              </Badge>
            ))}
            {subjects.length > 2 && (
              <Badge variant="outline" className="text-xs">
                +{subjects.length - 2}
              </Badge>
            )}
          </div>
        );
      },
    },
    {
      header: "Type",
      cell: ({ row }) => {
        const type = row.original.employmentType || "";
        return (
          <span className="text-sm text-gray-700 capitalize">
            {type.replace("_", " ")}
          </span>
        );
      },
    },
    {
      header: "Status",
      cell: ({ row }) => {
        const status = row.original.status || "active";
        return (
          <Badge className={`${STATUS_COLORS[status]} border-0 text-xs capitalize`}>
            {status.replace("_", " ")}
          </Badge>
        );
      },
    },
    {
      header: "Actions",
      cell: ({ row }) => (
        <div className="flex items-center gap-1">
          <Button
            size="icon"
            variant="ghost"
            className="h-8 w-8 text-gray-500 hover:text-blue-600"
            onClick={() => navigate(`/teachers/${row.original._id}`)}
          >
            <Eye className="w-4 h-4" />
          </Button>
          {can("teacher:update") && (
            <Button
              size="icon"
              variant="ghost"
              className="h-8 w-8 text-gray-500 hover:text-amber-600"
              onClick={() => navigate(`/teachers/${row.original._id}/edit`)}
            >
              <Pencil className="w-4 h-4" />
            </Button>
          )}
          {can("teacher:delete") && (
            <Button
              size="icon"
              variant="ghost"
              className="h-8 w-8 text-gray-500 hover:text-red-600"
              onClick={() => setDeleteId(row.original._id)}
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Teachers"
        subtitle={`${pagination.total || 0} teachers registered`}
        actions={
          can("teacher:create") && (
            <Button
              className="bg-blue-600 hover:bg-blue-700 gap-2"
              onClick={() => navigate("/teachers/new")}
            >
              <Plus className="w-4 h-4" /> Add Teacher
            </Button>
          )
        }
      />

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 mb-5">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            placeholder="Search by name / employee ID..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={handleSearch}
            className="pl-9 w-64"
          />
        </div>

        <Select
          value={filters.department || "all"}
          onValueChange={(v) => handleFilterChange("department", v)}
        >
          <SelectTrigger className="w-44">
            <SelectValue placeholder="Department" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Departments</SelectItem>
            {DEPARTMENT_OPTIONS.map((d) => (
              <SelectItem key={d} value={d}>{d}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={filters.employmentType || "all"}
          onValueChange={(v) => handleFilterChange("employmentType", v)}
        >
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Employment Type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            {EMPLOYMENT_TYPES.map((t) => (
              <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        {hasActiveFilters && (
          <Button variant="ghost" size="sm" onClick={clearFilters} className="gap-1 text-gray-500">
            <X className="w-3.5 h-3.5" /> Clear
          </Button>
        )}
      </div>

      <DataTable
        columns={columns}
        data={teachers}
        isLoading={isLoading}
        pagination={pagination}
        onPageChange={setPage}
      />

      <ConfirmDialog
        open={!!deleteId}
        onOpenChange={(open) => !open && setDeleteId(null)}
        onConfirm={handleDelete}
        isLoading={isDeleting}
        title="Delete Teacher"
        description="This will permanently delete the teacher and their login account. This action cannot be undone."
        confirmLabel="Delete"
        variant="destructive"
      />
    </div>
  );
};

export default TeacherListPage;
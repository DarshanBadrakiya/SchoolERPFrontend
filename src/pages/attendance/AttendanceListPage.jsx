import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { CalendarDays, Plus, Eye, Pencil, X } from "lucide-react";
import { format } from "date-fns";

import { useGetAttendanceQuery } from "@/features/attendance/attendanceApi";
import { usePermission } from "@/hooks/usePermission";
import PageHeader from "@/components/common/PageHeader";
import DataTable from "@/components/common/DataTable";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select, SelectContent, SelectItem,
  SelectTrigger, SelectValue,
} from "@/components/ui/select";

const CLASS_OPTIONS = [
  "LKG","UKG","1","2","3","4","5","6","7","8","9","10","11","12",
];
const SECTION_OPTIONS = ["A","B","C","D","E"];

const AttendanceListPage = () => {
  const navigate = useNavigate();
  const { can } = usePermission();

  const [filters, setFilters] = useState({
    class: "", section: "", date: "", fromDate: "", toDate: "",
  });
  const [page, setPage] = useState(1);

  const queryParams = {
    page,
    limit: 10,
    ...(filters.class && { class: filters.class }),
    ...(filters.section && { section: filters.section }),
    ...(filters.date && { date: filters.date }),
    ...(filters.fromDate && { fromDate: filters.fromDate }),
    ...(filters.toDate && { toDate: filters.toDate }),
  };

  const { data, isLoading } = useGetAttendanceQuery(queryParams);
  const records = data?.data?.records || [];
  const pagination = data?.data?.pagination || {};

  const handleFilterChange = (key, value) => {
    setFilters((f) => ({ ...f, [key]: value === "all" ? "" : value }));
    setPage(1);
  };

  const clearFilters = () => {
    setFilters({ class: "", section: "", date: "", fromDate: "", toDate: "" });
    setPage(1);
  };

  const hasActiveFilters = Object.values(filters).some(Boolean);

  const columns = [
    {
      header: "Date",
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <CalendarDays className="w-4 h-4 text-gray-400" />
          <span className="text-sm font-medium text-gray-800">
            {format(new Date(row.original.date), "dd MMM yyyy")}
          </span>
        </div>
      ),
    },
    {
      header: "Class",
      cell: ({ row }) => (
        <Badge variant="outline" className="font-semibold">
          {row.original.class}-{row.original.section}
        </Badge>
      ),
    },
    {
      header: "Type",
      cell: ({ row }) => (
        <span className="text-sm capitalize text-gray-600">
          {row.original.type?.replace("_", " ")}
        </span>
      ),
    },
    {
      header: "Summary",
      cell: ({ row }) => {
        const s = row.original.summary || {};
        return (
          <div className="flex items-center gap-2 text-xs">
            <span className="bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium">
              P: {s.present || 0}
            </span>
            <span className="bg-red-100 text-red-700 px-2 py-0.5 rounded-full font-medium">
              A: {s.absent || 0}
            </span>
            {s.late > 0 && (
              <span className="bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-full font-medium">
                L: {s.late}
              </span>
            )}
            <span className="text-gray-400">/ {s.total || 0}</span>
          </div>
        );
      },
    },
    {
      header: "Marked By",
      cell: ({ row }) => {
        const u = row.original.markedBy || {};
        return (
          <span className="text-sm text-gray-600">
            {u.firstName} {u.lastName}
          </span>
        );
      },
    },
    {
      header: "Edited",
      cell: ({ row }) =>
        row.original.isEdited ? (
          <Badge variant="secondary" className="text-xs">Edited</Badge>
        ) : null,
    },
    {
      header: "Actions",
      cell: ({ row }) => (
        <div className="flex items-center gap-1">
          <Button
            size="icon" variant="ghost"
            className="h-8 w-8 text-gray-500 hover:text-blue-600"
            onClick={() => navigate(`/attendance/${row.original._id}`)}
          >
            <Eye className="w-4 h-4" />
          </Button>
          {can("attendance:update") && (
            <Button
              size="icon" variant="ghost"
              className="h-8 w-8 text-gray-500 hover:text-amber-600"
              onClick={() => navigate(`/attendance/${row.original._id}/edit`)}
            >
              <Pencil className="w-4 h-4" />
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Attendance"
        subtitle="View and manage daily attendance records"
        actions={
          can("attendance:create") && (
            <Button
              className="bg-blue-600 hover:bg-blue-700 gap-2"
              onClick={() => navigate("/attendance/mark")}
            >
              <Plus className="w-4 h-4" /> Mark Attendance
            </Button>
          )
        }
      />

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 mb-5">
        <Select value={filters.class || "all"} onValueChange={(v) => handleFilterChange("class", v)}>
          <SelectTrigger className="w-36">
            <SelectValue placeholder="Class" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Classes</SelectItem>
            {CLASS_OPTIONS.map((c) => (
              <SelectItem key={c} value={c}>Class {c}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={filters.section || "all"} onValueChange={(v) => handleFilterChange("section", v)}>
          <SelectTrigger className="w-36">
            <SelectValue placeholder="Section" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Sections</SelectItem>
            {SECTION_OPTIONS.map((s) => (
              <SelectItem key={s} value={s}>Section {s}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div className="flex items-center gap-2">
          <Input
            type="date"
            className="w-40"
            value={filters.date}
            onChange={(e) => handleFilterChange("date", e.target.value)}
            placeholder="Specific date"
          />
          <span className="text-gray-400 text-sm">or</span>
          <Input
            type="date"
            className="w-40"
            value={filters.fromDate}
            onChange={(e) => handleFilterChange("fromDate", e.target.value)}
            placeholder="From date"
          />
          <span className="text-gray-400 text-sm">—</span>
          <Input
            type="date"
            className="w-40"
            value={filters.toDate}
            onChange={(e) => handleFilterChange("toDate", e.target.value)}
            placeholder="To date"
          />
        </div>

        {hasActiveFilters && (
          <Button variant="ghost" size="sm" onClick={clearFilters} className="gap-1 text-gray-500">
            <X className="w-3.5 h-3.5" /> Clear
          </Button>
        )}
      </div>

      <DataTable
        columns={columns}
        data={records}
        isLoading={isLoading}
        pagination={pagination}
        onPageChange={setPage}
      />
    </div>
  );
};

export default AttendanceListPage;
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Eye, Plus, X, DollarSign } from "lucide-react";

import { useGetAllPaymentsQuery } from "@/features/fees/feeApi";  // ← FIXED
import { usePermission } from "@/hooks/usePermission";
import PageHeader from "@/components/common/PageHeader";
import DataTable from "@/components/common/DataTable";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Select, SelectContent, SelectItem,
  SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { formatCurrency, getInitials } from "@/utils/formatters";

const CLASS_OPTIONS = [
  "LKG","UKG","1","2","3","4","5","6","7","8","9","10","11","12",
];

const STATUS_COLORS = {
  paid:    "bg-green-100 text-green-700",
  partial: "bg-yellow-100 text-yellow-700",
  pending: "bg-blue-100 text-blue-700",
  overdue: "bg-red-200 text-red-800",
  waived:  "bg-gray-100 text-gray-600",
};

const FeeListPage = () => {
  const navigate = useNavigate();
  const { can } = usePermission();

  const [filters, setFilters] = useState({
    class: "", academicYear: "", status: "",
  });
  const [page, setPage] = useState(1);

  const queryParams = {
    page,
    limit: 10,
    ...(filters.class        && { class: filters.class }),
    ...(filters.academicYear && { academicYear: filters.academicYear }),
    ...(filters.status       && { status: filters.status }),
  };

  const { data, isLoading } = useGetAllPaymentsQuery(queryParams);

  // Backend returns: { data: { payments: [], pagination: {} } }
  const fees       = data?.data?.payments   || [];
  const pagination = data?.data?.pagination || {};

  const handleFilterChange = (key, value) => {
    setFilters((f) => ({ ...f, [key]: value === "all" ? "" : value }));
    setPage(1);
  };

  const clearFilters = () => {
    setFilters({ class: "", academicYear: "", status: "" });
    setPage(1);
  };

  const hasActiveFilters = Object.values(filters).some(Boolean);

  const columns = [
    {
      header: "Student",
      cell: ({ row }) => {
        const student = row.original.student || {};
        const user    = student.user || {};
        return (
          <div className="flex items-center gap-3">
            <Avatar className="h-8 w-8">
              <AvatarFallback className="bg-blue-100 text-blue-700 text-xs font-semibold">
                {getInitials(user.firstName, user.lastName)}
              </AvatarFallback>
            </Avatar>
            <div>
              <p className="text-sm font-medium text-gray-900">
                {user.firstName} {user.lastName}
              </p>
              <p className="text-xs text-gray-500">{student.admissionNumber}</p>
            </div>
          </div>
        );
      },
    },
    {
      header: "Fee Structure",
      cell: ({ row }) => {
        const structure = row.original.feeStructure || {};
        return (
          <div>
            <p className="text-sm font-medium text-gray-800">{structure.name || "—"}</p>
            <p className="text-xs text-gray-500">Class {structure.class}</p>
          </div>
        );
      },
    },
    {
      header: "Academic Year",
      cell: ({ row }) => (
        <span className="text-sm text-gray-700">{row.original.academicYear}</span>
      ),
    },
    {
      header: "Total",
      cell: ({ row }) => (
        <span className="text-sm font-semibold text-gray-800">
          {formatCurrency(row.original.totalAmount)}
        </span>
      ),
    },
    {
      header: "Paid",
      cell: ({ row }) => (
        <span className="text-sm text-green-700 font-medium">
          {formatCurrency(row.original.paidAmount)}
        </span>
      ),
    },
    {
      header: "Balance",
      cell: ({ row }) => {
        const due = row.original.dueAmount || 0;
        return (
          <span className={`text-sm font-medium ${due > 0 ? "text-red-600" : "text-gray-500"}`}>
            {formatCurrency(due)}
          </span>
        );
      },
    },
    {
      header: "Status",
      cell: ({ row }) => {
        const status = row.original.status || "pending";
        return (
          <Badge className={`${STATUS_COLORS[status]} border-0 text-xs capitalize`}>
            {status}
          </Badge>
        );
      },
    },
    {
      header: "Actions",
      cell: ({ row }) => (
        <div className="flex items-center gap-1">
          <Button
            size="icon" variant="ghost"
            className="h-8 w-8 text-gray-500 hover:text-blue-600"
            onClick={() => navigate(`/fees/${row.original._id}`)}
          >
            <Eye className="w-4 h-4" />
          </Button>
          {can("fees:update") && row.original.status !== "paid" && row.original.status !== "waived" && (
            <Button
              size="sm" variant="ghost"
              className="h-8 px-2 text-xs text-green-600 hover:text-green-700 hover:bg-green-50"
              onClick={() => navigate(`/fees/${row.original._id}/pay`)}
            >
              <DollarSign className="w-3.5 h-3.5 mr-1" /> Pay
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Fee Payments"
        subtitle="Manage student fee records and payments"
        actions={
          <div className="flex gap-2">
            {can("fees:create") && (
              <Button
                className="bg-blue-600 hover:bg-blue-700 gap-2"
                onClick={() => navigate("/fees/assign")}
              >
                <Plus className="w-4 h-4" /> Assign Fee
              </Button>
            )}
          </div>
        }
      />

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 mb-5">
        <Select
          value={filters.class || "all"}
          onValueChange={(v) => handleFilterChange("class", v)}
        >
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

        <Select
          value={filters.status || "all"}
          onValueChange={(v) => handleFilterChange("status", v)}
        >
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="paid">Paid</SelectItem>
            <SelectItem value="partial">Partial</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="overdue">Overdue</SelectItem>
            <SelectItem value="waived">Waived</SelectItem>
          </SelectContent>
        </Select>

        <Select
          value={filters.academicYear || "all"}
          onValueChange={(v) => handleFilterChange("academicYear", v)}
        >
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Academic Year" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Years</SelectItem>
            <SelectItem value="2024-2025">2024-2025</SelectItem>
            <SelectItem value="2025-2026">2025-2026</SelectItem>
            <SelectItem value="2023-2024">2023-2024</SelectItem>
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
        data={fees}
        isLoading={isLoading}
        pagination={pagination}
        onPageChange={setPage}
      />
    </div>
  );
};

export default FeeListPage;
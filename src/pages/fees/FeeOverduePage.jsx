// src/pages/fees/FeeOverduePage.jsx
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Eye, DollarSign } from "lucide-react";

import { useGetOverdueFeesQuery } from "@/features/fees/feeApi";
import PageHeader from "@/components/common/PageHeader";
import DataTable from "@/components/common/DataTable";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { formatCurrency, getInitials } from "@/utils/formatters";
import { format } from "date-fns";

const FeeOverduePage = () => {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);

  const { data, isLoading } = useGetOverdueFeesQuery({ page, limit: 10 });
  const fees       = data?.data?.payments   || data?.data?.fees || [];
  const pagination = data?.data?.pagination || {};

  const columns = [
    {
      header: "Student",
      cell: ({ row }) => {
        const student = row.original.student || {};
        const user    = student.user || {};
        return (
          <div className="flex items-center gap-3">
            <Avatar className="h-8 w-8">
              <AvatarFallback className="bg-red-100 text-red-700 text-xs font-semibold">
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
      header: "Class",
      cell: ({ row }) => {
        const s = row.original.student || {};
        return <Badge variant="outline">{s.class}-{s.section}</Badge>;
      },
    },
    {
      header: "Academic Year",
      cell: ({ row }) => (
        <span className="text-sm text-gray-700">{row.original.academicYear}</span>
      ),
    },
    {
      header: "Due Date",
      cell: ({ row }) => (
        <span className="text-sm text-red-600 font-medium">
          {row.original.dueDate
            ? format(new Date(row.original.dueDate), "dd MMM yyyy")
            : "—"}
        </span>
      ),
    },
    {
      header: "Balance Due",
      cell: ({ row }) => (
        <span className="text-sm font-bold text-red-600">
          {formatCurrency(row.original.dueAmount)}
        </span>
      ),
    },
    {
      header: "Actions",
      cell: ({ row }) => (
        <div className="flex items-center gap-1">
          <Button size="icon" variant="ghost"
            className="h-8 w-8 text-gray-500 hover:text-blue-600"
            onClick={() => navigate(`/fees/${row.original._id}`)}>
            <Eye className="w-4 h-4" />
          </Button>
          <Button size="sm" variant="ghost"
            className="h-8 px-2 text-xs text-green-600 hover:bg-green-50"
            onClick={() => navigate(`/fees/${row.original._id}/pay`)}>
            <DollarSign className="w-3.5 h-3.5 mr-1" /> Pay
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Overdue Fees"
        subtitle="Students with outstanding payments past due date"
      />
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

export default FeeOverduePage;
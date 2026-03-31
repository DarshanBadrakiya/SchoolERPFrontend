import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Pencil } from "lucide-react";
import { format } from "date-fns";

import { useGetAttendanceByIdQuery } from "@/features/attendance/attendanceApi";
import { usePermission } from "@/hooks/usePermission";
import PageHeader from "@/components/common/PageHeader";
import LoadingSpinner from "@/components/common/LoadingSpinner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { getInitials } from "@/utils/formatters";

const STATUS_STYLES = {
  present:  "bg-green-100 text-green-700",
  absent:   "bg-red-100 text-red-700",
  late:     "bg-yellow-100 text-yellow-700",
  half_day: "bg-orange-100 text-orange-700",
  excused:  "bg-blue-100 text-blue-700",
  holiday:  "bg-gray-100 text-gray-700",
};

const AttendanceDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { can } = usePermission();

  const { data, isLoading } = useGetAttendanceByIdQuery(id);

  if (isLoading) return <LoadingSpinner />;

  const record = data?.data;
  const summary = record?.summary || {};
  const markedBy = record?.markedBy || {};

  return (
    <div>
      <PageHeader
        title={`Attendance — Class ${record?.class}-${record?.section}`}
        subtitle={record?.date ? format(new Date(record.date), "EEEE, dd MMMM yyyy") : ""}
        actions={
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => navigate("/attendance")} className="gap-2">
              <ArrowLeft className="w-4 h-4" /> Back
            </Button>
            {can("attendance:update") && (
              <Button variant="outline" size="sm"
                onClick={() => navigate(`/attendance/${id}/edit`)}
                className="gap-2 text-amber-600 border-amber-300 hover:bg-amber-50">
                <Pencil className="w-4 h-4" /> Edit
              </Button>
            )}
          </div>
        }
      />

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-6">
        {[
          { label: "Total",    value: summary.total || 0,   color: "bg-gray-50 text-gray-700" },
          { label: "Present",  value: summary.present || 0, color: "bg-green-50 text-green-700" },
          { label: "Absent",   value: summary.absent || 0,  color: "bg-red-50 text-red-700" },
          { label: "Late",     value: summary.late || 0,    color: "bg-yellow-50 text-yellow-700" },
          { label: "Excused",  value: summary.excused || 0, color: "bg-blue-50 text-blue-700" },
        ].map((item) => (
          <Card key={item.label} className={`border-0 shadow-none ${item.color}`}>
            <CardContent className="pt-4 pb-3 text-center">
              <p className="text-2xl font-bold">{item.value}</p>
              <p className="text-xs font-medium mt-0.5">{item.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Meta info */}
      <div className="flex flex-wrap items-center gap-4 mb-5 text-sm text-gray-500">
        <span>Marked by <strong className="text-gray-700">{markedBy.firstName} {markedBy.lastName}</strong></span>
        <span>Type: <strong className="text-gray-700 capitalize">{record?.type?.replace("_", " ")}</strong></span>
        {record?.isEdited && <Badge variant="secondary">Edited</Badge>}
      </div>

      {/* Student Records */}
      <Card className="border-gray-200 shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold text-gray-700 uppercase tracking-wide">
            Student Records ({record?.records?.length || 0})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-gray-100">
            {(record?.records || []).map((r, i) => {
              const student = r.student || {};
              const user = student.user || {};
              return (
                <div key={r._id || i} className="flex items-center gap-4 px-5 py-3">
                  <span className="text-xs text-gray-400 w-6">{i + 1}</span>
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="bg-blue-100 text-blue-700 text-xs font-semibold">
                      {getInitials(user.firstName, user.lastName)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-800">
                      {user.firstName} {user.lastName}
                    </p>
                    <p className="text-xs text-gray-500">Roll: {student.rollNumber}</p>
                  </div>
                  <Badge className={`${STATUS_STYLES[r.status]} border-0 capitalize text-xs`}>
                    {r.status?.replace("_", " ")}
                  </Badge>
                  {r.remark && (
                    <span className="text-xs text-gray-500 italic">{r.remark}</span>
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AttendanceDetailPage;
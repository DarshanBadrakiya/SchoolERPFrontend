import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, DollarSign } from "lucide-react";
import { format } from "date-fns";

import { useGetPaymentByIdQuery } from "@/features/fees/feeApi";  // ← FIXED
import { usePermission } from "@/hooks/usePermission";
import PageHeader from "@/components/common/PageHeader";
import LoadingSpinner from "@/components/common/LoadingSpinner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/utils/formatters";

const STATUS_COLORS = {
  paid:    "bg-green-100 text-green-700",
  partial: "bg-yellow-100 text-yellow-700",
  pending: "bg-blue-100 text-blue-700",
  overdue: "bg-red-200 text-red-800",
  waived:  "bg-gray-100 text-gray-600",
};

const InfoRow = ({ label, value }) => (
  <div className="flex justify-between items-center py-2 border-b border-gray-50 last:border-0">
    <span className="text-sm text-gray-500">{label}</span>
    <span className="text-sm font-medium text-gray-800">{value || "—"}</span>
  </div>
);

const FeeDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { can } = usePermission();

  const { data, isLoading } = useGetPaymentByIdQuery(id);  // ← FIXED

  if (isLoading) return <LoadingSpinner />;

  // Backend returns: { data: { payment object } }
  const fee       = data?.data;
  const student   = fee?.student   || {};
  const user      = student.user   || {};
  const structure = fee?.feeStructure || {};
  const status    = fee?.status    || "pending";  // ← backend uses "status" not "paymentStatus"

  return (
    <div>
      <PageHeader
        title="Fee Details"
        actions={
          <div className="flex gap-2">
            <Button variant="outline" size="sm"
              onClick={() => navigate("/fees")} className="gap-2">
              <ArrowLeft className="w-4 h-4" /> Back
            </Button>
            {can("fees:update") && status !== "paid" && status !== "waived" && (
              <Button
                className="bg-green-600 hover:bg-green-700 gap-2"
                onClick={() => navigate(`/fees/${id}/pay`)}
              >
                <DollarSign className="w-4 h-4" /> Record Payment
              </Button>
            )}
          </div>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Student Info */}
        <Card className="border-gray-200 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold text-gray-700 uppercase tracking-wide">
              Student Info
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="text-center pb-3 border-b border-gray-100">
              <p className="text-base font-semibold text-gray-900">
                {user.firstName} {user.lastName}
              </p>
              <p className="text-sm text-gray-500">{student.admissionNumber}</p>
              <Badge variant="outline" className="mt-1">
                Class {student.class}-{student.section}
              </Badge>
            </div>
            <InfoRow label="Fee Structure" value={structure.name} />
            <InfoRow label="Academic Year" value={fee?.academicYear} />
            <InfoRow label="Due Date"
              value={fee?.dueDate ? format(new Date(fee.dueDate), "dd MMM yyyy") : "—"} />
            <div className="flex justify-between items-center py-2">
              <span className="text-sm text-gray-500">Status</span>
              <Badge className={`${STATUS_COLORS[status]} border-0 capitalize`}>
                {status}
              </Badge>
            </div>
          </CardContent>
        </Card>

        {/* Right side */}
        <div className="lg:col-span-2 space-y-5">
          {/* Amount Cards */}
          <div className="grid grid-cols-3 gap-4">
            {[
              { label: "Total Amount", value: fee?.totalAmount,  color: "bg-gray-50" },
              { label: "Amount Paid",  value: fee?.paidAmount,   color: "bg-green-50" },
              { label: "Balance Due",  value: fee?.dueAmount,    color: fee?.dueAmount > 0 ? "bg-red-50" : "bg-gray-50" },
            ].map((item) => (
              <Card key={item.label} className={`border-0 shadow-none ${item.color}`}>
                <CardContent className="pt-4 pb-3 text-center">
                  <p className="text-xl font-bold text-gray-800">
                    {formatCurrency(item.value)}
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">{item.label}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Fee Components from structure */}
          {structure?.components?.length > 0 && (
            <Card className="border-gray-200 shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold text-gray-700 uppercase tracking-wide">
                  Fee Breakdown
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="divide-y divide-gray-50">
                  {structure.components.map((comp, i) => (
                    <div key={i} className="flex justify-between items-center px-5 py-3">
                      <span className="text-sm text-gray-700">{comp.name}</span>
                      <span className="text-sm font-medium text-gray-800">
                        {formatCurrency(comp.amount)}
                      </span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Discount (if any) */}
          {fee?.discount?.amount > 0 && (
            <Card className="border-yellow-100 shadow-sm">
              <CardContent className="py-3 px-5 flex justify-between items-center">
                <div>
                  <p className="text-sm font-medium text-gray-700">Discount Applied</p>
                  <p className="text-xs text-gray-500">{fee.discount.reason || "—"}</p>
                </div>
                <span className="text-sm font-semibold text-yellow-700">
                  - {formatCurrency(fee.discount.amount)}
                </span>
              </CardContent>
            </Card>
          )}

          {/* Payment History (installments) */}
          <Card className="border-gray-200 shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold text-gray-700 uppercase tracking-wide">
                Payment History ({fee?.installments?.length || 0})
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {!fee?.installments?.length ? (
                <p className="text-sm text-gray-400 text-center py-6">
                  No payments recorded yet.
                </p>
              ) : (
                <div className="divide-y divide-gray-50">
                  {fee.installments.map((p, i) => (
                    <div key={i} className="flex items-center justify-between px-5 py-3">
                      <div>
                        <p className="text-sm font-medium text-gray-800">
                          {formatCurrency(p.amount)}
                        </p>
                        <p className="text-xs text-gray-500 capitalize">
                          {p.paymentMode?.replace("_", " ")} ·{" "}
                          {p.paymentDate
                            ? format(new Date(p.paymentDate), "dd MMM yyyy")
                            : ""}
                        </p>
                      </div>
                      <div className="text-right">
                        {p.receiptNumber && (
                          <p className="text-xs text-gray-400 font-mono">
                            #{p.receiptNumber}
                          </p>
                        )}
                        {p.remarks && (
                          <p className="text-xs text-gray-400 italic">{p.remarks}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default FeeDetailPage;
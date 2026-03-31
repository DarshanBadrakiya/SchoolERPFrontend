import { useParams, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { ArrowLeft, Loader2, Save } from "lucide-react";

import {
  useGetPaymentByIdQuery,    // ← FIXED
  useCollectPaymentMutation, // ← FIXED
} from "@/features/fees/feeApi";
import PageHeader from "@/components/common/PageHeader";
import LoadingSpinner from "@/components/common/LoadingSpinner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select, SelectContent, SelectItem,
  SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { formatCurrency } from "@/utils/formatters";

const schema = z.object({
  amount:      z.string().min(1, "Amount is required"),
  paymentMode: z.string().min(1, "Payment method is required"),  // ← backend uses "paymentMode"
  transactionId: z.string().optional(),
  remarks:     z.string().optional(),   // ← backend uses "remarks" not "remark"
  paymentDate: z.string().optional(),   // ← backend uses "paymentDate" not "paidAt"
});

const PAYMENT_METHODS = [
  { label: "Cash",          value: "cash" },
  { label: "Cheque",        value: "cheque" },
  { label: "Online",        value: "online" },
  { label: "UPI",           value: "upi" },
  { label: "Bank Transfer", value: "bank_transfer" },
  { label: "DD",            value: "dd" },
];

const RecordPaymentPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const { data, isLoading }                          = useGetPaymentByIdQuery(id);
  const [collectPayment, { isLoading: isSubmitting }] = useCollectPaymentMutation();  // ← FIXED

  const {
    register, handleSubmit, setValue, watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      paymentMode: "cash",
      paymentDate: new Date().toISOString().split("T")[0],
    },
  });

  if (isLoading) return <LoadingSpinner />;

  const fee      = data?.data;
  const student  = fee?.student  || {};
  const user     = student.user  || {};
  const balance  = fee?.dueAmount || 0;  // ← backend uses "dueAmount"

  const onSubmit = async (formData) => {
    const amount = parseFloat(formData.amount);
    if (isNaN(amount) || amount <= 0) {
      toast.error("Please enter a valid amount.");
      return;
    }
    if (amount > balance) {
      toast.error(`Amount cannot exceed balance of ${formatCurrency(balance)}.`);
      return;
    }

    try {
      await collectPayment({
        id,
        amount,
        paymentMode:   formData.paymentMode,
        paymentDate:   formData.paymentDate   || undefined,
        transactionId: formData.transactionId || undefined,
        remarks:       formData.remarks       || undefined,
      }).unwrap();
      toast.success("Payment recorded successfully!");
      navigate(`/fees/${id}`);
    } catch (err) {
      toast.error(err?.data?.message || "Failed to record payment.");
    }
  };

  return (
    <div>
      <PageHeader
        title="Record Payment"
        subtitle={`${user.firstName} ${user.lastName} · Class ${student.class}-${student.section}`}
        actions={
          <Button variant="outline" size="sm"
            onClick={() => navigate(`/fees/${id}`)} className="gap-2">
            <ArrowLeft className="w-4 h-4" /> Back
          </Button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 max-w-4xl">
        {/* Balance Summary */}
        <Card className="border-gray-200 shadow-sm lg:col-span-1">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold text-gray-700 uppercase tracking-wide">
              Fee Summary
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Total Fee</span>
              <span className="font-medium">{formatCurrency(fee?.totalAmount)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Paid So Far</span>
              <span className="font-medium text-green-700">{formatCurrency(fee?.paidAmount)}</span>
            </div>
            {fee?.discount?.amount > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Discount</span>
                <span className="font-medium text-yellow-600">
                  - {formatCurrency(fee.discount.amount)}
                </span>
              </div>
            )}
            <div className="flex justify-between text-sm border-t border-gray-100 pt-3">
              <span className="text-gray-700 font-semibold">Balance Due</span>
              <span className="font-bold text-red-600">{formatCurrency(balance)}</span>
            </div>
          </CardContent>
        </Card>

        {/* Payment Form */}
        <Card className="border-gray-200 shadow-sm lg:col-span-2">
          <CardHeader className="pb-3">
            <CardTitle className="text-base text-gray-800">Payment Details</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-2 gap-5">
              <div className="space-y-1.5 col-span-2 sm:col-span-1">
                <Label>Amount <span className="text-red-500">*</span></Label>
                <Input
                  type="number"
                  placeholder={`Max: ${balance}`}
                  min="1"
                  max={balance}
                  step="0.01"
                  {...register("amount")}
                  className={errors.amount ? "border-red-400" : ""}
                />
                {errors.amount && (
                  <p className="text-xs text-red-500">{errors.amount.message}</p>
                )}
              </div>

              <div className="space-y-1.5 col-span-2 sm:col-span-1">
                <Label>Payment Method <span className="text-red-500">*</span></Label>
                <Select
                  value={watch("paymentMode")}
                  onValueChange={(v) => setValue("paymentMode", v)}
                >
                  <SelectTrigger className={errors.paymentMode ? "border-red-400" : ""}>
                    <SelectValue placeholder="Select method" />
                  </SelectTrigger>
                  <SelectContent>
                    {PAYMENT_METHODS.map((m) => (
                      <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5 col-span-2 sm:col-span-1">
                <Label>Payment Date</Label>
                <Input type="date" {...register("paymentDate")} />
              </div>

              <div className="space-y-1.5 col-span-2 sm:col-span-1">
                <Label>Transaction ID</Label>
                <Input placeholder="For online/UPI payments" {...register("transactionId")} />
              </div>

              <div className="space-y-1.5 col-span-2">
                <Label>Remarks</Label>
                <Input placeholder="Optional note..." {...register("remarks")} />
              </div>

              <div className="col-span-2 flex gap-3 pt-2">
                <Button
                  type="submit"
                  className="bg-green-600 hover:bg-green-700 gap-2 px-6"
                  disabled={isSubmitting}
                >
                  {isSubmitting
                    ? <><Loader2 className="w-4 h-4 animate-spin" /> Saving...</>
                    : <><Save className="w-4 h-4" /> Record Payment</>
                  }
                </Button>
                <Button type="button" variant="outline"
                  onClick={() => navigate(`/fees/${id}`)}>
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default RecordPaymentPage;
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, X, Trash2, Loader2, Save, Building2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";

import {
  useGetFeeStructuresQuery,
  useCreateFeeStructureMutation,
  useDeleteFeeStructureMutation,
} from "@/features/fees/feeApi";
import { usePermission } from "@/hooks/usePermission";
import PageHeader from "@/components/common/PageHeader";
import LoadingSpinner from "@/components/common/LoadingSpinner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog, DialogContent, DialogHeader,
  DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem,
  SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { formatCurrency } from "@/utils/formatters";

const CLASS_OPTIONS = ["LKG","UKG","1","2","3","4","5","6","7","8","9","10","11","12"];

const schema = z.object({
  name:         z.string().min(1, "Name is required"),
  class:        z.string().min(1, "Class is required"),
  academicYear: z.string().regex(/^\d{4}-\d{4}$/, "Format: YYYY-YYYY"),
  frequency:    z.string().optional(),
});

const FeeStructurePage = () => {
  const navigate = useNavigate();
  const { can } = usePermission();

  const [showDialog, setShowDialog] = useState(false);
  const [components, setComponents] = useState([{ name: "Tuition Fee", amount: "" }]);

  const { data, isLoading } = useGetFeeStructuresQuery({});
  const [createFeeStructure, { isLoading: isCreating }] = useCreateFeeStructureMutation();
  const [deleteFeeStructure, { isLoading: isDeleting }] = useDeleteFeeStructureMutation();

  // Backend returns { data: { structures: [] } } or { data: [] } — handle both
  const structures = data?.data?.structures || data?.data || [];

  const {
    register, handleSubmit, reset, setValue, watch,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema) });

  const totalAmount = components.reduce(
    (sum, c) => sum + (parseFloat(c.amount) || 0), 0
  );

  const addComponent    = () => setComponents((p) => [...p, { name: "", amount: "" }]);
  const removeComponent = (i) => setComponents((p) => p.filter((_, idx) => idx !== i));
  const updateComponent = (i, field, value) =>
    setComponents((p) => p.map((c, idx) => idx === i ? { ...c, [field]: value } : c));

  const openDialog = () => {
    reset();
    setComponents([{ name: "Tuition Fee", amount: "" }]);
    setShowDialog(true);
  };

  const onSubmit = async (data) => {
    if (components.some((c) => !c.name || !c.amount)) {
      toast.error("Please fill all fee components.");
      return;
    }
    try {
      await createFeeStructure({
        name:         data.name,
        class:        data.class,
        academicYear: data.academicYear,
        frequency:    data.frequency || undefined,
        components:   components.map((c) => ({
          name:   c.name,
          amount: parseFloat(c.amount),
        })),
      }).unwrap();
      toast.success("Fee structure created!");
      setShowDialog(false);
    } catch (err) {
      toast.error(err?.data?.message || "Failed to create.");
    }
  };

  const handleDelete = async (id, name) => {
    if (!confirm(`Delete "${name}"?`)) return;
    try {
      await deleteFeeStructure(id).unwrap();
      toast.success("Deleted successfully.");
    } catch {
      toast.error("Failed to delete.");
    }
  };

  if (isLoading) return <LoadingSpinner />;

  return (
    <div>
      <PageHeader
        title="Fee Structures"
        subtitle="Manage reusable fee templates for different classes"
        actions={
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => navigate("/fees")}>
              ← Back to Payments
            </Button>
            {can("fees:create") && (
              <Button className="bg-blue-600 hover:bg-blue-700 gap-2" onClick={openDialog}>
                <Plus className="w-4 h-4" /> Create Structure
              </Button>
            )}
          </div>
        }
      />

      {structures.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-gray-400">
          <Building2 className="w-12 h-12 mb-3 opacity-30" />
          <p className="text-sm font-medium">No fee structures yet.</p>
          {can("fees:create") && (
            <Button variant="outline" size="sm" className="mt-4 gap-2" onClick={openDialog}>
              <Plus className="w-4 h-4" /> Create your first structure
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {structures.map((s) => (
            <Card key={s._id} className="border-gray-200 shadow-sm hover:shadow-md transition-shadow">
              <CardHeader className="pb-2 flex flex-row items-start justify-between">
                <div>
                  <CardTitle className="text-base text-gray-800">{s.name}</CardTitle>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge variant="outline" className="text-xs">Class {s.class}</Badge>
                    <span className="text-xs text-gray-400">{s.academicYear}</span>
                  </div>
                </div>
                {can("fees:delete") && (
                  <Button
                    size="icon" variant="ghost"
                    className="h-7 w-7 text-gray-400 hover:text-red-500 -mt-1 -mr-1"
                    onClick={() => handleDelete(s._id, s.name)}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                )}
              </CardHeader>
              <CardContent className="space-y-1.5">
                {(s.components || []).map((comp, i) => (
                  <div key={i} className="flex justify-between text-sm">
                    <span className="text-gray-500">{comp.name}</span>
                    <span className="font-medium text-gray-800">{formatCurrency(comp.amount)}</span>
                  </div>
                ))}
                <div className="flex justify-between text-sm font-semibold border-t border-gray-100 pt-2 mt-2">
                  <span className="text-gray-700">Total</span>
                  <span className="text-blue-700">{formatCurrency(s.totalAmount)}</span>
                </div>
                {s.frequency && (
                  <p className="text-xs text-gray-400 capitalize pt-1">
                    Frequency: {s.frequency}
                  </p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create Fee Structure</DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 pt-2">
            {/* Name */}
            <div className="space-y-1.5">
              <Label>Structure Name <span className="text-red-500">*</span></Label>
              <Input placeholder="e.g. Annual Fee 2024-25" {...register("name")}
                className={errors.name ? "border-red-400" : ""} />
              {errors.name && <p className="text-xs text-red-500">{errors.name.message}</p>}
            </div>

            {/* Class + Academic Year */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Class <span className="text-red-500">*</span></Label>
                <Select
                  value={watch("class") || ""}
                  onValueChange={(v) => setValue("class", v, { shouldValidate: true })}
                >
                  <SelectTrigger className={errors.class ? "border-red-400" : ""}>
                    <SelectValue placeholder="Select class" />
                  </SelectTrigger>
                  <SelectContent>
                    {CLASS_OPTIONS.map((c) => (
                      <SelectItem key={c} value={c}>Class {c}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.class && <p className="text-xs text-red-500">{errors.class.message}</p>}
              </div>

              <div className="space-y-1.5">
                <Label>Academic Year <span className="text-red-500">*</span></Label>
                <Input placeholder="2024-2025" {...register("academicYear")}
                  className={errors.academicYear ? "border-red-400" : ""} />
                {errors.academicYear && (
                  <p className="text-xs text-red-500">{errors.academicYear.message}</p>
                )}
              </div>
            </div>

            {/* Frequency (optional) */}
            <div className="space-y-1.5">
              <Label>Frequency <span className="text-gray-400 text-xs">(optional)</span></Label>
              <Select
                value={watch("frequency") || ""}
                onValueChange={(v) => setValue("frequency", v)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select frequency" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="monthly">Monthly</SelectItem>
                  <SelectItem value="quarterly">Quarterly</SelectItem>
                  <SelectItem value="half_yearly">Half Yearly</SelectItem>
                  <SelectItem value="annually">Annually</SelectItem>
                  <SelectItem value="one_time">One Time</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Fee Components */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Fee Components <span className="text-red-500">*</span></Label>
                <Button type="button" variant="outline" size="sm"
                  onClick={addComponent} className="gap-1 h-7 text-xs">
                  <Plus className="w-3 h-3" /> Add
                </Button>
              </div>
              {components.map((comp, i) => (
                <div key={i} className="flex items-center gap-2">
                  <Input
                    placeholder="e.g. Tuition Fee"
                    value={comp.name}
                    onChange={(e) => updateComponent(i, "name", e.target.value)}
                    className="flex-1"
                  />
                  <Input
                    type="number" placeholder="Amount" min="0"
                    value={comp.amount}
                    onChange={(e) => updateComponent(i, "amount", e.target.value)}
                    className="w-28"
                  />
                  {components.length > 1 && (
                    <Button type="button" size="icon" variant="ghost"
                      className="h-9 w-9 text-red-400 hover:text-red-600 shrink-0"
                      onClick={() => removeComponent(i)}>
                      <X className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              ))}
              <div className="flex justify-end pt-1 border-t border-gray-100">
                <span className="text-sm font-semibold text-gray-800">
                  Total: {formatCurrency(totalAmount)}
                </span>
              </div>
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setShowDialog(false)}>
                Cancel
              </Button>
              <Button type="submit"
                className="bg-blue-600 hover:bg-blue-700 gap-2"
                disabled={isCreating}>
                {isCreating
                  ? <><Loader2 className="w-4 h-4 animate-spin" /> Creating...</>
                  : <><Save className="w-4 h-4" /> Create</>
                }
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default FeeStructurePage;
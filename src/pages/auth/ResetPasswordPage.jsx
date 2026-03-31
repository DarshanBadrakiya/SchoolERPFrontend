// src/pages/auth/ResetPasswordPage.jsx
import { useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { Lock, Eye, EyeOff, CheckCircle, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useResetPasswordMutation } from "@/features/auth/authApi";
import { toast } from "sonner";

const PasswordStrength = ({ password }) => {
  const checks = [
    { label: "At least 8 characters", ok: password.length >= 8 },
    { label: "Contains a number",      ok: /\d/.test(password) },
    { label: "Contains uppercase",     ok: /[A-Z]/.test(password) },
  ];
  return (
    <div className="mt-2 space-y-1">
      {checks.map((c) => (
        <div key={c.label} className={`flex items-center gap-1.5 text-xs ${c.ok ? "text-green-600" : "text-gray-400"}`}>
          {c.ok ? <CheckCircle className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
          {c.label}
        </div>
      ))}
    </div>
  );
};

const ResetPasswordPage = () => {
  const { token } = useParams();
  const navigate  = useNavigate();
  const [form, setForm]       = useState({ newPassword: "", confirm: "" });
  const [showPw, setShowPw]   = useState(false);
  const [done, setDone]       = useState(false);
  const [errors, setErrors]   = useState({});
  const [resetPassword, { isLoading }] = useResetPasswordMutation();

  const validate = () => {
    const e = {};
    if (form.newPassword.length < 8) e.newPassword = "Password must be at least 8 characters";
    if (form.newPassword !== form.confirm) e.confirm = "Passwords do not match";
    setErrors(e);
    return !Object.keys(e).length;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    try {
      await resetPassword({ token, newPassword: form.newPassword }).unwrap();
      setDone(true);
    } catch (err) {
      toast.error(err?.data?.message || "Reset link is invalid or has expired.");
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="w-14 h-14 bg-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
            <span className="text-white font-bold text-xl">SE</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">School ERP</h1>
        </div>

        <div className="bg-white rounded-2xl shadow-xl p-8">
          {done ? (
            <div className="text-center py-4">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle className="w-8 h-8 text-green-600" />
              </div>
              <h2 className="text-xl font-bold text-gray-900 mb-2">Password updated!</h2>
              <p className="text-gray-500 text-sm mb-6">
                Your password has been reset successfully. You can now log in.
              </p>
              <Button className="w-full" onClick={() => navigate("/login")}>
                Go to login
              </Button>
            </div>
          ) : (
            <>
              <div className="mb-6">
                <h2 className="text-xl font-bold text-gray-900 mb-1">Set new password</h2>
                <p className="text-gray-500 text-sm">Choose a strong password for your account.</p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label className="text-sm font-medium text-gray-700">New password</Label>
                  <div className="relative mt-1">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <Input
                      type={showPw ? "text" : "password"}
                      placeholder="Enter new password"
                      className={`pl-10 pr-10 ${errors.newPassword ? "border-red-300" : ""}`}
                      value={form.newPassword}
                      onChange={(e) => setForm((f) => ({ ...f, newPassword: e.target.value }))}
                    />
                    <button type="button" onClick={() => setShowPw(!showPw)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                      {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {form.newPassword && <PasswordStrength password={form.newPassword} />}
                  {errors.newPassword && <p className="text-xs text-red-500 mt-1">{errors.newPassword}</p>}
                </div>

                <div>
                  <Label className="text-sm font-medium text-gray-700">Confirm password</Label>
                  <div className="relative mt-1">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <Input
                      type={showPw ? "text" : "password"}
                      placeholder="Confirm new password"
                      className={`pl-10 ${errors.confirm ? "border-red-300" : ""}`}
                      value={form.confirm}
                      onChange={(e) => setForm((f) => ({ ...f, confirm: e.target.value }))}
                    />
                  </div>
                  {errors.confirm && <p className="text-xs text-red-500 mt-1">{errors.confirm}</p>}
                </div>

                <Button type="submit" className="w-full" disabled={isLoading}>
                  {isLoading ? "Updating..." : "Update password"}
                </Button>
              </form>

              <Link to="/login" className="block text-center mt-4 text-sm text-gray-500 hover:text-gray-700">
                Back to login
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default ResetPasswordPage;
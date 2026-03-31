// src/pages/auth/ForgotPasswordPage.jsx
import { useState } from "react";
import { Link } from "react-router-dom";
import { Mail, ArrowLeft, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useForgotPasswordMutation } from "@/features/auth/authApi";

const isValidEmail = (val) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);

const ForgotPasswordPage = () => {
  const [email, setEmail]           = useState("");
  const [submitted, setSubmitted]   = useState(false);
  const [fieldError, setFieldError] = useState("");
  const [apiError, setApiError]     = useState("");

  const [forgotPassword, { isLoading }] = useForgotPasswordMutation();

  const handleChange = (e) => {
    setEmail(e.target.value);
    setFieldError("");
    setApiError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // 1. Empty check
    if (!email.trim()) {
      setFieldError("Please enter your email address.");
      return;
    }

    // 2. Format check
    if (!isValidEmail(email.trim())) {
      setFieldError("Please enter a valid email address.");
      return;
    }

    setFieldError("");
    setApiError("");

    try {
      await forgotPassword({ email: email.trim() }).unwrap();
      setSubmitted(true);
    } catch (err) {
      setApiError(err?.data?.message || "Something went wrong. Please try again.");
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
          {submitted ? (
            <div className="text-center py-4">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle className="w-8 h-8 text-green-600" />
              </div>
              <h2 className="text-xl font-bold text-gray-900 mb-2">Check your email</h2>
              <p className="text-gray-500 text-sm mb-1">A password reset link has been sent to</p>
              <p className="font-semibold text-gray-800 text-sm mb-6">{email}</p>
              <p className="text-xs text-gray-400 mb-6">
                Link expires in 15 minutes. Check your spam folder if you don't see it.
              </p>
              <Button variant="outline" className="w-full" onClick={() => { setSubmitted(false); setEmail(""); }}>
                Try a different email
              </Button>
              <Link to="/login" className="block mt-3 text-sm text-blue-600 hover:underline">
                Back to login
              </Link>
            </div>
          ) : (
            <>
              <div className="mb-6">
                <h2 className="text-xl font-bold text-gray-900 mb-1">Forgot password?</h2>
                <p className="text-gray-500 text-sm">Enter your registered email and we'll send a reset link.</p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <div>
                  <Label className="text-sm font-medium text-gray-700">Email address</Label>
                  <div className="relative mt-1">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <Input
                      type="email"
                      placeholder="you@school.com"
                      className={`pl-10 ${fieldError || apiError ? "border-red-400" : ""}`}
                      value={email}
                      onChange={handleChange}
                      autoComplete="email"
                      autoFocus
                    />
                  </div>

                  {/* Inline field error (empty / invalid format) */}
                  {fieldError && (
                    <p className="text-xs text-red-500 mt-1.5">{fieldError}</p>
                  )}

                  {/* API error (email not registered) */}
                  {apiError && (
                    <div className="mt-2 p-2.5 bg-red-50 border border-red-200 rounded-lg">
                      <p className="text-xs text-red-600">{apiError}</p>
                    </div>
                  )}
                </div>

                <Button type="submit" className="w-full" disabled={isLoading}>
                  {isLoading ? (
                    <span className="flex items-center gap-2">
                      <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                      Sending...
                    </span>
                  ) : "Send reset link"}
                </Button>
              </form>

              <Link to="/login" className="flex items-center justify-center gap-1.5 mt-5 text-sm text-gray-500 hover:text-gray-700">
                <ArrowLeft className="w-3.5 h-3.5" /> Back to login
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default ForgotPasswordPage;
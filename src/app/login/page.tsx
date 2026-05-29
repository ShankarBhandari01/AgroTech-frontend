"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Eye, EyeOff, Leaf } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { loginSchema } from "@/lib/validation-schemas";
import { ZodError } from "zod";

export const dynamic = 'force-dynamic';

export default function LoginPage() {
  const router = useRouter();
  const { login, isLoading, error: authError, clearError } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({ email: "", password: "" });
  const [submitError, setSubmitError] = useState<string>("");

  useEffect(() => {
    if (authError) {
      setSubmitError(authError.message);
    }
  }, [authError]);

  const validateForm = () => {
    try {
      loginSchema.parse({ email, password });
      setErrors({ email: "", password: "" });
      return true;
    } catch (err) {
      if (err instanceof ZodError) {
        const fieldErrors = err.flatten().fieldErrors as Record<string, string[] | undefined>;
        setErrors({
          email: fieldErrors.email?.[0] || "",
          password: fieldErrors.password?.[0] || "",
        });
      }
      return false;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError("");

    if (!validateForm()) return;

    try {
      await login(email, password);
      // Successfully logged in - redirect to dashboard
      router.push("/dashboard");
    } catch (err) {
      // Error is already handled in useAuth and set via authError
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-stone-50 flex flex-col justify-center items-center px-4 py-12">
      <Link
        href="/"
        className="absolute top-6 left-6 flex items-center gap-2 text-stone-600 hover:text-stone-900 transition"
      >
        <ArrowLeft className="w-4 h-4" />
        <span className="text-sm font-medium">Back to Home</span>
      </Link>

      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="flex justify-center mb-4">
            <div className="w-12 h-12 bg-green-600 rounded-lg flex items-center justify-center">
              <Leaf className="w-7 h-7 text-white" />
            </div>
          </div>
          <h1 className="text-3xl font-bold text-stone-900 mb-2">
            Welcome Back
          </h1>
          <p className="text-stone-600">Sign in to FarmerXential to continue</p>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-stone-200 p-8 mb-6">
          <form onSubmit={handleSubmit} className="space-y-5">
            {submitError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
                {submitError}
              </div>
            )}
            <div>
              <label
                htmlFor="email"
                className="block text-sm font-semibold text-stone-900 mb-2"
              >
                Email Address
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className={`w-full px-4 py-2.5 rounded-lg border transition-all focus:outline-none focus:ring-2 focus:ring-green-500 ${
                  errors.email
                    ? "border-red-300 bg-red-50"
                    : "border-stone-300 bg-stone-50 focus:bg-white"
                }`}
              />
              {errors.email && (
                <p className="text-sm text-red-600 mt-1.5">{errors.email}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-sm font-semibold text-stone-900 mb-2"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className={`w-full px-4 py-2.5 rounded-lg border transition-all focus:outline-none focus:ring-2 focus:ring-green-500 ${
                    errors.password
                      ? "border-red-300 bg-red-50"
                      : "border-stone-300 bg-stone-50 focus:bg-white"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-500 hover:text-stone-700 transition"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="text-sm text-red-600 mt-1.5">{errors.password}</p>
              )}
            </div>

            <div className="flex items-center justify-between text-sm">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  className="w-4 h-4 rounded border-stone-300 text-green-600 focus:ring-green-500"
                />
                <span className="text-stone-600">Remember me</span>
              </label>
              <a
                href="#"
                className="text-green-600 hover:text-green-700 font-medium transition"
              >
                Forgot Password?
              </a>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-green-600 text-white py-2.5 rounded-lg font-semibold hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Signing in...</span>
                </>
              ) : (
                "Sign In"
              )}
            </button>
          </form>
        </div>

        <div className="text-center">
          <p className="text-stone-600">
            Don't have an account?{" "}
            <Link
              href="/register"
              className="text-green-600 hover:text-green-700 font-semibold transition"
            >
              Create one
            </Link>
          </p>
        </div>

        <div className="mt-8 pt-8 border-t border-stone-200">
          <p className="text-xs text-stone-500 text-center">
            By signing in, you agree to our Terms of Service and Privacy Policy
          </p>
        </div>
      </div>
    </div>
  );
}

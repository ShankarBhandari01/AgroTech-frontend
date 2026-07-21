'use client';
import React from 'react';
import { Formik, Form, } from 'formik';
import Link from 'next/link';
import { Leaf, Loader2, AlertCircle } from 'lucide-react';
import { LoginFormValues, loginSchema } from "@/validation/login.schema";
import { useRouter } from 'next/navigation';
import FormInput from '../register/FormInput';
import PasswordInput from '../register/PasswordInput';
import { useLoginMutation } from '../../../lib/queries/login/auth';
import { enqueueSnackbar } from 'notistack';

const initialValues: LoginFormValues = {
  email: '',
  password: '',
  remember: true,
}

const LoginForm: React.FC = () => {
  const loginMutation = useLoginMutation();
  const router = useRouter()

  const handleSumbit = async (values: LoginFormValues, { setSubmitting, }: any
  ) => {
    try {
      setSubmitting(true)
      await loginMutation.mutateAsync({
        email: values.email,
        password: values.password,
        remember: values.remember,
      });
      enqueueSnackbar("Login successful!", { variant: "success" });
      router.push('/dashboard')
    } catch (error: any) {
      enqueueSnackbar(error?.message || "Login failed. Please try again.", { variant: "error" });
    } finally {
      setSubmitting(false);
    }
  };
  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-stone-50 to-stone-100 px-4 sm:px-6 lg:px-8 flex items-center justify-center py-12 overflow-y-auto">
      <div className="mx-auto w-full max-w-2xl space-y-6">
        {/* Header */}
        <div className="text-center space-y-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-stone-600 hover:text-stone-900 transition mb-6"
          >
            <span className="text-sm font-medium">← Back to Home</span>
          </Link>

          <div className="flex justify-center mb-4">
            <div className="w-16 h-16 bg-gradient-to-br from-green-500 to-emerald-600 rounded-2xl flex items-center justify-center shadow-lg shadow-green-200/50 ring-4 ring-green-100">
              <Leaf className="w-8 h-8 text-white" />
            </div>
          </div>

          <h1 className="text-4xl font-bold text-stone-900 mb-3">
            Welcome Back
          </h1>
          <p className="text-lg text-stone-600">
            Sign in to FarmerXential to continue
          </p>
        </div>

        {/* Form Card */}
        <div className="relative bg-white/80 backdrop-blur-xl rounded-3xl shadow-2xl border border-stone-200/60 overflow-hidden transition hover:-translate-y-1 hover:shadow-3xl p-6 sm:p-8 lg:p-10">
          <Formik
            initialValues={initialValues}
            validationSchema={loginSchema}
            onSubmit={handleSumbit}
          >
            {({
              values,
              errors,
              touched,
              handleChange,
              handleBlur,
            }) => (
              <Form className="space-y-0">
                {/* Error Alert */}
                {(loginMutation.error) && (
                  <div className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4">
                    <AlertCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-red-600" />

                    <div>
                      <h3 className="text-sm font-semibold text-red-800">
                        Sign in failed
                      </h3>

                      <p className="mt-1 text-sm text-red-700">
                        {loginMutation.error?.message ??
                          "We couldn't sign you in. Please check your credentials and try again."}
                      </p>
                    </div>
                  </div>
                )}

                <div className="space-y-6">

                  <div className="space-y-6">
                    <FormInput
                      label="Email address"
                      name="email"
                      type="email"
                      placeholder="you@example.com"
                      value={values.email}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      error={errors.email}
                      touched={touched.email}
                      required
                      autoComplete="email"
                    />

                    <PasswordInput
                      label="Password"
                      name="password"
                      placeholder="Enter your password"
                      value={values.password}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      error={errors.password}
                      touched={touched.password}
                      required
                      autoComplete="current-password"
                    />
                  </div>

                  <div className="flex items-center justify-between text-sm pt-1">
                    <label className="flex items-center gap-2 cursor-pointer group">
                      <div className="relative flex items-center justify-center w-5 h-5">
                        <input
                          type="checkbox"
                          name="remember"
                          checked={values.remember}
                          onChange={handleChange}
                          className="peer appearance-none w-5 h-5 rounded border border-stone-300 checked:bg-green-600 checked:border-green-600 focus:ring-2 focus:ring-green-600/20 focus:outline-none transition-all cursor-pointer"
                        />
                        <svg
                          className="absolute w-3 h-3 text-white pointer-events-none opacity-0 peer-checked:opacity-100 transition-opacity"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth={3}
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                      <span className="text-stone-600 group-hover:text-stone-900 transition-colors">
                        Remember me for 30 days
                      </span>
                    </label>

                    <Link
                      href="/forgot-password"
                      className="text-green-600 hover:text-green-700 font-medium transition"
                    >
                      Forgot password?
                    </Link>
                  </div>

                  {/* Submit Button */}
                  <button
                    type="submit"
                    aria-busy={loginMutation.isPending}
                    disabled={loginMutation.isPending}
                    className={`w-full py-3 px-4 rounded-lg font-semibold text-white transition-all duration-200 flex items-center justify-center gap-2
      ${loginMutation.isPending
                        ? 'bg-green-600 opacity-70 cursor-not-allowed'
                        : 'bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 active:scale-[0.98]'
                      }
    `}
                  >
                    {loginMutation.isPending ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        <span className="opacity-90">Just a moment...</span>
                      </>
                    ) : (
                      <span>Sign In</span>
                    )}
                  </button>


                </div>

                {/* Footer */}
                <div className="text-center pt-4">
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
              </Form>
            )}
          </Formik>
        </div>

        {/* Terms Note */}
        <div className="mt-8 pt-8 border-t border-stone-200">
          <p className="text-xs text-stone-500 text-center">
            By signing in, you agree to our Terms of Service and Privacy Policy
          </p>
        </div>
      </div>
    </div>
  );
};
export default LoginForm;

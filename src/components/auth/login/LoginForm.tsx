'use client';
import React from 'react';
import { Formik, Form } from 'formik';
import Link from 'next/link';
import { Loader2, AlertCircle, ShieldCheck, Sprout, Activity, Zap, Users, ArrowLeft, Layers } from 'lucide-react';
import { LoginFormValues, loginSchema } from "@/validation/login.schema";
import { useRouter } from 'next/navigation';
import FormInput from '../register/FormInput';
import PasswordInput from '../register/PasswordInput';
import { useLoginMutation } from '../../../lib/queries/login/auth';
import { enqueueSnackbar } from 'notistack';
import { ReleaseBadge } from '@/components/ReleaseBadge';

const initialValues: LoginFormValues = {
  email: '',
  password: '',
  remember: true,
};

const LoginForm: React.FC = () => {
  const loginMutation = useLoginMutation();
  const router = useRouter();

  const handleSumbit = async (values: LoginFormValues, { setSubmitting }: any) => {
    try {
      setSubmitting(true);
      await loginMutation.mutateAsync({
        email: values.email,
        password: values.password,
        remember: values.remember,
      });
      enqueueSnackbar("Login successful!", { variant: "success" });
      router.push('/dashboard');
    } catch (error: any) {
      enqueueSnackbar(error?.message || "Login failed. Please try again.", { variant: "error" });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-app flex flex-col lg:flex-row antialiased font-sans">
      {/* LEFT COLUMN: Stripe / Uber Style Brand & Telemetry Showcase (50% width)

          Hidden below lg. Stacked on a phone it put a full screen of branding ABOVE the form, so
          signing in began with scrolling past marketing — on the one screen where the only thing
          anyone wants is the two fields. The right column already renders its own logo under
          `lg:hidden`, so mobile keeps the brand without the showcase. */}
      <div className="hidden lg:flex lg:w-1/2 bg-[#0A2540] text-white p-8 lg:p-14 flex-col justify-between relative overflow-hidden">
        {/* Subtle Background Glow Elements */}
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Top Header & Home Link */}
        <div className="relative z-10 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-semibold text-faint hover:text-white transition bg-slate-800/60 px-3.5 py-2 rounded-xl border border-slate-700/60 backdrop-blur-md"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Home
          </Link>
          <span className="px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-primary/30">
            Enterprise Early Warning
          </span>
        </div>

        {/* Center Main Showcase: HUGE PROMINENT LOGO */}
        <div className="relative z-10 my-10 lg:my-0 space-y-8 max-w-xl">
          <div className="space-y-4">
            {/* BRAND LOGO DISPLAY */}
            <div className="inline-block">
              <img
                src="/logo-full.svg"
                alt="FarmerXential Logo"
                className="h-20 sm:h-24 lg:h-28 w-auto object-contain filter drop-shadow-xl brightness-125 contrast-105"
              />
            </div>

            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-white leading-tight">
              Intelligence-Driven Agricultural Extension & Early Warning Platform
            </h1>
            <p className="text-sm sm:text-base text-faint font-normal leading-relaxed">
              Empowering agricultural authorities, extension workers, and regional planners with Sentinel-2 GIS satellite spectral indices and real-time microclimate risk alerts.
            </p>
          </div>

          {/* Feature Badges */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 text-xs">
            <div className="flex items-center gap-3 p-3.5 bg-slate-900/80 rounded-2xl border border-slate-800/80">
              <div className="p-2 bg-emerald-500/20 text-emerald-400 rounded-xl">
                <Activity className="w-4 h-4" />
              </div>
              <div>
                <span className="font-bold block text-white">GIS Telemetry</span>
                <span className="text-faint text-[11px]">Sentinel-2 STAC Optical</span>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3.5 bg-slate-900/80 rounded-2xl border border-slate-800/80">
              <div className="p-2 bg-sky-500/20 text-sky-400 rounded-xl">
                <Zap className="w-4 h-4" />
              </div>
              <div>
                <span className="font-bold block text-white">AI Incubation Engine</span>
                <span className="text-faint text-[11px]">Spore & Pest Warnings</span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Ticker Footer */}
        <div className="relative z-10 pt-6 border-t border-slate-800/80 flex items-center justify-between text-xs text-faint">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Operational across 7 Primary Monitored Zones</span>
          </div>
          <ReleaseBadge variant="full" />
        </div>
      </div>

      {/* RIGHT COLUMN: Clean Sign-In Form Canvas (50% width) */}
      {/* flex-1 matters once the left column is hidden: as the only child of a min-h-screen flex
          column this would otherwise size to its content and sit at the top of the viewport, so the
          existing items-center would have nothing to centre within. */}
      <div className="flex-1 lg:w-1/2 flex items-center justify-center p-6 sm:p-10 lg:p-16 bg-app">
        <div className="w-full max-w-md space-y-8">
          {/* Header for Form View */}
          <div className="text-left space-y-3">
            {/* Mobile View Logo Display */}
            <div className="lg:hidden mb-4">
              <img
                src="/logo-full.svg"
                alt="FarmerXential Logo"
                className="h-16 w-auto object-contain filter drop-shadow-md"
              />
            </div>

            <h2 className="text-2xl sm:text-3xl font-extrabold text-content tracking-tight">
              Sign in to your account
            </h2>
            <p className="text-xs sm:text-sm text-muted font-medium">
              Enter your credentials to access the early warning dashboard
            </p>
          </div>

          {/* Form Card */}
          <div className="bg-surface rounded-3xl p-7 sm:p-9 shadow-xl border border-line/80 space-y-6">
            <Formik
              initialValues={initialValues}
              validationSchema={loginSchema}
              onSubmit={handleSumbit}
            >
              {({ values, errors, touched, handleChange, handleBlur }) => (
                <Form className="space-y-5">
                  {/* Error Alert */}
                  {loginMutation.error && (
                    <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                      <div>
                        <h3 className="font-bold text-rose-900">Sign in failed</h3>
                        <p className="mt-0.5 text-rose-700 leading-relaxed">
                          {loginMutation.error?.message ??
                            "We couldn't sign you in. Please check your credentials and try again."}
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="space-y-4">
                    <FormInput
                      label="Email address"
                      name="email"
                      type="email"
                      placeholder="name@organization.gov.ng"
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
                      placeholder="Enter your account password"
                      value={values.password}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      error={errors.password}
                      touched={touched.password}
                      required
                      autoComplete="current-password"
                    />
                  </div>

                  <div className="flex items-center justify-between text-xs pt-1">
                    <label className="flex items-center gap-2 cursor-pointer group">
                      <input
                        type="checkbox"
                        name="remember"
                        checked={values.remember}
                        onChange={handleChange}
                        className="w-4 h-4 rounded border-line-strong text-primary focus:ring-primary cursor-pointer"
                      />
                      <span className="text-muted group-hover:text-content font-medium">
                        Remember me
                      </span>
                    </label>

                    <Link
                      href="/forgot-password"
                      className="text-primary hover:text-primary-strong font-bold transition"
                    >
                      Forgot password?
                    </Link>
                  </div>

                  {/* Submit Button */}
                  <button
                    type="submit"
                    aria-busy={loginMutation.isPending}
                    disabled={loginMutation.isPending}
                    className="w-full py-3.5 px-4 rounded-xl font-bold text-xs text-white bg-slate-900 hover:bg-slate-800 transition active:scale-[0.98] shadow-lg flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {loginMutation.isPending ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Authenticating...</span>
                      </>
                    ) : (
                      <span>Sign In to Dashboard</span>
                    )}
                  </button>

                  <div className="text-center pt-2">
                    <p className="text-xs text-muted font-medium">
                      Don&apos;t have an account?{' '}
                      <Link
                        href="/register"
                        className="text-primary hover:text-primary-strong font-bold transition"
                      >
                        Register new account
                      </Link>
                    </p>
                  </div>
                </Form>
              )}
            </Formik>
          </div>

          <p className="text-center text-[11px] text-faint">
            Protected by enterprise encryption & RBAC authorization
          </p>
        </div>
      </div>
    </div>
  );
};

export default LoginForm;

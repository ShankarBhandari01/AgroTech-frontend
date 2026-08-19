'use client';

import React from 'react';
import { Formik, Form } from 'formik';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Loader2, ArrowLeft, Activity, Zap, ShieldCheck, UserCheck, Sprout } from 'lucide-react';
import { registrationSchema, RegistrationFormValues } from '@/validation/register.schema';
import FormInput from './FormInput';
import PasswordInput from './PasswordInput';
import RoleCard from './RoleCard';
import PasswordStrength from './PasswordStrength';
import FarmerPilotFields from './FarmerPilotFields';
import { useRegisterMutation } from '@/lib/queries';
import { useNotify } from '../../../lib/notifications/useNotify';
import { ReleaseBadge } from '@/components/ReleaseBadge';

// Farmer only, for now.
//
// 'admin' was self-service privilege escalation: public registration offered an Administrator role
// to anyone who picked it. 'buyer' is not a role the backend has at all — RoleEnum is FARMER,
// EXTENSION_WORKER, OFFICE_USER, ADMIN, SUPER_ADMIN, GUEST, OWNER — so choosing it could only fail.
//
// Staff accounts are created by an admin from User Management, which enforces a per-permission
// escalation guard server-side. Public sign-up has no business minting them.
const ROLE_OPTIONS = [
  {
    id: 'farmer',
    title: 'Farmer',
    description: 'Grow and monitor your agricultural products',
  },
];

const initialValues: RegistrationFormValues = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  address: '',
  roleId: 'farmer',
  password: '',
  confirmPassword: '',
  agreeToTerms: false,
  // Pilot Farmer Fields
  nin: '',
  gender: '',
  dateOfBirth: undefined,
  householdSize: '' as unknown as number,
  dependents: '' as unknown as number,
  educationLevel: '',
  landTenure: '',
  farmSize: '' as unknown as number,
  incomeBand: '',
  shocksExperienced: [],
  supportReceived: '',
  marketAccess: '',
  distanceToMarket: '' as unknown as number,
};

const RegisterFormNew: React.FC = () => {
  const registeMutation = useRegisterMutation();
  const router = useRouter();
  const notify = useNotify();

  const handleSubmit = async (
    values: RegistrationFormValues,
    { setSubmitting }: any
  ) => {
    try {
      setSubmitting(true);

      await registeMutation.mutateAsync({
        firstName: values.firstName,
        lastName: values.lastName,
        email: values.email,
        phone: values.phone,
        address: values.address,
        roleId: values.roleId,
        password: values.password,
        userProfile:
          values.roleId === 'farmer'
            ? {
                nin: values.nin,
                gender: values.gender,
                dateOfBirth: values.dateOfBirth,
                householdSize: values.householdSize,
                dependents: values.dependents,
                educationLevel: values.educationLevel,
                landTenure: values.landTenure,
                farmSize: values.farmSize?.toString(),
                incomeBand: values.incomeBand,
                shocksExperienced: values.shocksExperienced,
                supportReceived: values.supportReceived,
                marketAccess: values.marketAccess,
                distanceToMarket: values.distanceToMarket,
              }
            : undefined,
      });
      notify.success('Account created successfully!');
      router.push('/login');
    } catch (err: any) {
      notify.error(err?.message || 'Registration failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-app flex flex-col lg:flex-row antialiased font-sans">
      {/* LEFT COLUMN: Stripe / Uber Style Brand Showcase (50% width) */}
      {/* Hidden below lg — stacked on a phone it put a full screen of branding above the form.
          The form column renders its own logo under lg:hidden, so mobile keeps the brand. */}
      {/* sticky + h-screen: the registration form is much taller than the viewport, and a plain
          flex row stretches this column to match it. Its justify-between content then spread across
          that full height — the top nav at the top, the footer far below the fold — which is the
          "left side dropping down". Pinned to the viewport it stays a fixed panel while the form
          scrolls past it. */}
      <div className="hidden lg:flex lg:w-1/2 lg:sticky lg:top-0 lg:h-screen bg-[#0A2540] text-white p-8 lg:p-14 flex-col justify-between relative overflow-hidden">
        {/* Background Accent Glows */}
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Top Navigation */}
        <div className="relative z-10 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-semibold text-faint hover:text-white transition bg-slate-800/60 px-3.5 py-2 rounded-xl border border-slate-700/60 backdrop-blur-md"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Home
          </Link>
          <span className="px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-primary/30">
            Account Registration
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
              Join the FarmerXential Early Warning & Agricultural Network
            </h1>
            <p className="text-sm sm:text-base text-faint font-normal leading-relaxed">
              Connect directly with agricultural authorities, extension agents, and buyers while monitoring field microclimate telemetry in real time.
            </p>
          </div>

          {/* Feature Badges */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 text-xs">
            <div className="flex items-center gap-3 p-3.5 bg-slate-900/80 rounded-2xl border border-slate-800/80">
              <div className="p-2 bg-emerald-500/20 text-emerald-400 rounded-xl">
                <UserCheck className="w-4 h-4" />
              </div>
              <div>
                <span className="font-bold block text-white">Role-Based Access</span>
                <span className="text-faint text-[11px]">Farmers, Buyers & Admins</span>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3.5 bg-slate-900/80 rounded-2xl border border-slate-800/80">
              <div className="p-2 bg-sky-500/20 text-sky-400 rounded-xl">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <span className="font-bold block text-white">Encrypted & Secure</span>
                <span className="text-faint text-[11px]">Multi-tenant data isolation</span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Ticker Footer */}
        <div className="relative z-10 pt-6 border-t border-slate-800/80 flex items-center justify-between text-xs text-faint">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Join 48,000+ monitored agricultural users</span>
          </div>
          <ReleaseBadge variant="full" />
        </div>
      </div>

      {/* RIGHT COLUMN: Form Canvas (50% width) */}
      {/* flex-1: as the only child of a min-h-screen flex column once the left panel is hidden,
          this would otherwise size to its content and sit at the top with nothing to centre in. */}
      <div className="flex-1 lg:w-1/2 flex items-center justify-center p-6 sm:p-10 lg:p-14 bg-app">
        <div className="w-full max-w-xl space-y-6">
          {/* Header for Form View */}
          <div className="text-left space-y-2">
            {/* Mobile View Logo */}
            <div className="lg:hidden mb-4">
              <img
                src="/logo-full.svg"
                alt="FarmerXential Logo"
                className="h-16 w-auto object-contain filter drop-shadow-md"
              />
            </div>

            <h2 className="text-2xl sm:text-3xl font-extrabold text-content tracking-tight">
              Create your account
            </h2>
            <p className="text-xs sm:text-sm text-muted font-medium">
              Select your role and fill in your details to get started
            </p>
          </div>

          {/* Form Card Container */}
          <div className="bg-surface rounded-3xl p-6 sm:p-8 shadow-xl border border-line/80 space-y-6">
            <Formik
              initialValues={initialValues}
              validationSchema={registrationSchema}
              onSubmit={handleSubmit}
            >
              {({ values, errors, touched, handleChange, handleBlur, setFieldValue }) => (
                <Form className="space-y-6">
                  {/* Select Role */}
                  <div className="space-y-2">
                    <label className="block text-xs font-bold uppercase tracking-wider text-muted">
                      Select Account Type <span className="text-rose-500">*</span>
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {ROLE_OPTIONS.map((role) => (
                        <RoleCard
                          key={role.id}
                          id={role.id}
                          title={role.title}
                          description={role.description}
                          selected={values.roleId === role.id}
                          onChange={(rId) => setFieldValue('roleId', rId)}
                        />
                      ))}
                    </div>
                    {errors.roleId && touched.roleId && (
                      <p className="text-xs text-rose-600 font-semibold">{errors.roleId}</p>
                    )}
                  </div>

                  {/* Personal Information */}
                  <div className="space-y-4">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-faint border-b border-line pb-2">
                      Personal Details
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <FormInput
                        label="First Name"
                        name="firstName"
                        type="text"
                        placeholder="John"
                        value={values.firstName}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        error={errors.firstName}
                        touched={touched.firstName}
                        required
                      />

                      <FormInput
                        label="Last Name"
                        name="lastName"
                        type="text"
                        placeholder="Doe"
                        value={values.lastName}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        error={errors.lastName}
                        touched={touched.lastName}
                        required
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <FormInput
                        label="Email Address"
                        name="email"
                        type="email"
                        placeholder="john@example.com"
                        value={values.email}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        error={errors.email}
                        touched={touched.email}
                        required
                      />

                      <FormInput
                        label="Phone Number"
                        name="phone"
                        type="tel"
                        placeholder="+234 800 000 0000"
                        value={values.phone}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        error={errors.phone}
                        touched={touched.phone}
                        required
                      />
                    </div>

                    <FormInput
                      label="Physical Address / Location"
                      name="address"
                      type="text"
                      placeholder="Street, LGA, State"
                      value={values.address}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      error={errors.address}
                      touched={touched.address}
                      required
                    />
                  </div>

                  {/* Security Fields */}
                  <div className="space-y-4 pt-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-faint border-b border-line pb-2">
                      Security & Password
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <PasswordInput
                          label="Password"
                          name="password"
                          placeholder="At least 8 characters"
                          value={values.password}
                          onChange={handleChange}
                          onBlur={handleBlur}
                          error={errors.password}
                          touched={touched.password}
                          required
                        />
                        <PasswordStrength password={values.password} />
                      </div>

                      <PasswordInput
                        label="Confirm Password"
                        name="confirmPassword"
                        placeholder="Re-enter password"
                        value={values.confirmPassword}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        error={errors.confirmPassword}
                        touched={touched.confirmPassword}
                        required
                      />
                    </div>
                  </div>

                  {/* Farmer Pilot Fields */}
                  {values.roleId === 'farmer' && (
                    <FarmerPilotFields
                      values={values}
                      errors={errors}
                      touched={touched}
                      handleChange={handleChange}
                      handleBlur={handleBlur}
                      setFieldValue={setFieldValue}
                    />
                  )}

                  {/* Terms & Conditions */}
                  <div className="pt-2">
                    <label className="flex items-start gap-2.5 cursor-pointer group">
                      <input
                        type="checkbox"
                        name="agreeToTerms"
                        checked={values.agreeToTerms}
                        onChange={handleChange}
                        className="mt-0.5 w-4 h-4 rounded border-line-strong text-primary focus:ring-primary cursor-pointer"
                      />
                      <span className="text-xs text-muted group-hover:text-content leading-relaxed font-medium">
                        I agree to the <Link href="/terms" className="text-primary hover:underline font-bold">Terms of Service</Link> and <Link href="/privacy" className="text-primary hover:underline font-bold">Privacy Policy</Link>
                      </span>
                    </label>
                    {errors.agreeToTerms && touched.agreeToTerms && (
                      <p className="text-xs text-rose-600 font-semibold mt-1">{errors.agreeToTerms}</p>
                    )}
                  </div>

                  {/* Submit Button */}
                  <button
                    type="submit"
                    disabled={registeMutation.isPending}
                    className="w-full py-3.5 px-4 rounded-xl font-bold text-xs text-white bg-slate-900 hover:bg-slate-800 transition active:scale-[0.98] shadow-lg flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {registeMutation.isPending ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Creating Your Account...</span>
                      </>
                    ) : (
                      <span>Complete Account Registration</span>
                    )}
                  </button>

                  <div className="text-center pt-2">
                    <p className="text-xs text-muted font-medium">
                      Already have an account?{' '}
                      <Link href="/login" className="text-primary hover:text-primary-strong font-bold transition">
                        Sign in here
                      </Link>
                    </p>
                  </div>
                </Form>
              )}
            </Formik>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RegisterFormNew;

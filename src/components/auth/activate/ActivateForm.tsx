'use client';

import React from 'react';
import { Formik, Form } from 'formik';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Loader2, ShieldCheck, Sprout, AlertCircle, CheckCircle2 } from 'lucide-react';
import { enqueueSnackbar } from 'notistack';
import PasswordInput from '../register/PasswordInput';
import { ActivateFormValues, activateSchema } from '@/validation/activate.schema';
import { useActivateMutation } from '@/lib/queries/login/auth';

const initialValues: ActivateFormValues = {
  password: '',
  confirmPassword: '',
};

/**
 * Where an invite link lands. The token in the query string IS the credential — it is what proves
 * the person opening this page is the one the invite was sent to, so nothing else is asked for.
 *
 * There is no "check the token first" round trip. It would tell an attacker holding a guessed token
 * whether it is real without spending it, and it cannot prevent the link expiring in the seconds
 * between the check and the submit — so the submit is the only honest test.
 */
const ActivateForm: React.FC = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token') ?? '';
  const isReset = searchParams.get('purpose') === 'reset';
  const activateMutation = useActivateMutation();

  const [done, setDone] = React.useState(false);
  // The backend already spends a token on redemption, so a second visit to the same link is
  // genuinely dead — but a toast over a still-usable-looking form reads as "try again", and the
  // person retypes a password that can never be accepted. 400 is the one status that means the
  // link itself is finished (unknown, expired or already used); anything else is transient and
  // stays a toast.
  const [spent, setSpent] = React.useState(false);

  const handleSubmit = async (values: ActivateFormValues, { setSubmitting }: any) => {
    try {
      setSubmitting(true);
      await activateMutation.mutateAsync({ token, password: values.password });
      setDone(true);
      // No success toast here: the HTTP layer already surfaces the backend's own message, and
      // adding one stacked two near-identical banners on top of each other.
      // A moment on the confirmation before redirecting, so the outcome is readable rather than a
      // flash of green on the way to a login screen.
      setTimeout(() => router.push('/login'), 1800);
    } catch (error: any) {
      if (error?.status === 400) {
        setSpent(true);
        return;
      }
      enqueueSnackbar(
        error?.message || 'Something went wrong. Please try again.',
        { variant: 'error' },
      );
    } finally {
      setSubmitting(false);
    }
  };

  // A link with no token at all is a copy-paste that lost the query string — by far the most likely
  // cause, so the message says that rather than "invalid token".
  if (!token) {
    return (
      <Shell>
        <div className="text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto border border-red-100">
            <AlertCircle className="w-7 h-7" />
          </div>
          <h1 className="text-xl font-bold text-content">This link is incomplete</h1>
          <p className="text-sm text-muted">
            It looks like part of the link was lost when it was copied. Open it directly from the
            message you received, or ask an administrator to send a new one.
          </p>
          <Link href="/login" className="inline-block text-sm font-semibold text-primary hover:underline pt-2">
            Go to sign in
          </Link>
        </div>
      </Shell>
    );
  }

  if (spent) {
    return (
      <Shell>
        <div className="text-center space-y-3" role="alert">
          <div className="w-14 h-14 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto border border-red-100">
            <AlertCircle className="w-7 h-7" />
          </div>
          <h1 className="text-xl font-bold text-content">This link is no longer valid</h1>
          <p className="text-sm text-muted">
            {isReset
              ? 'Reset links work once and then expire. If you have already set a new password, sign in with it — otherwise ask an administrator for a new link.'
              : 'Activation links work once and then expire. If your account is already active, sign in — otherwise ask an administrator for a new link.'}
          </p>
          <Link href="/login" className="inline-block text-sm font-semibold text-primary hover:underline pt-2">
            Go to sign in
          </Link>
        </div>
      </Shell>
    );
  }

  if (done) {
    return (
      <Shell>
        <div className="text-center space-y-3" role="status" aria-live="polite">
          <div className="w-14 h-14 rounded-2xl bg-primary-soft text-primary flex items-center justify-center mx-auto border border-primary/20">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <h1 className="text-xl font-bold text-content">Your account is ready</h1>
          <p className="text-sm text-muted">Taking you to sign in…</p>
        </div>
      </Shell>
    );
  }

  return (
    <Shell>
      <div className="space-y-1.5 mb-7">
        <h1 className="text-2xl font-bold text-content">
          {isReset ? 'Choose a new password' : 'Set your password'}
        </h1>
        <p className="text-sm text-muted">
          {isReset
            ? 'Pick a new password for your account. This link works once.'
            : 'Your account has been created. Choose a password to activate it — this link works once.'}
        </p>
      </div>

      <Formik initialValues={initialValues} validationSchema={activateSchema} onSubmit={handleSubmit}>
        {({ isSubmitting, values, errors, touched, handleChange, handleBlur }) => (
          <Form className="space-y-4" noValidate>
            <PasswordInput
              name="password"
              label="New password"
              placeholder="At least 8 characters"
              autoComplete="new-password"
              required
              value={values.password}
              onChange={handleChange}
              onBlur={handleBlur}
              error={errors.password}
              touched={touched.password}
            />
            <PasswordInput
              name="confirmPassword"
              label="Confirm password"
              placeholder="Re-enter your password"
              autoComplete="new-password"
              required
              value={values.confirmPassword}
              onChange={handleChange}
              onBlur={handleBlur}
              error={errors.confirmPassword}
              touched={touched.confirmPassword}
            />

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full flex items-center justify-center gap-2 bg-primary hover:bg-primary-strong text-white font-semibold py-3 rounded-xl transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  Activating…
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                  {isReset ? 'Set new password' : 'Activate my account'}
                </>
              )}
            </button>

            <p className="text-xs text-faint text-center pt-1">
              Already activated?{' '}
              <Link href="/login" className="font-semibold text-primary hover:underline">
                Sign in
              </Link>
            </p>
          </Form>
        )}
      </Formik>
    </Shell>
  );
};

/** Single centred column — this page has one job and no navigation to offer. */
const Shell: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="min-h-screen bg-app flex items-center justify-center p-4 antialiased font-sans">
    <div className="w-full max-w-md">
      <div className="flex items-center justify-center gap-2 mb-6">
        <div className="w-9 h-9 rounded-xl bg-primary text-white flex items-center justify-center">
          <Sprout className="w-5 h-5" aria-hidden="true" />
        </div>
        <span className="font-bold text-content text-lg">FarmerXential</span>
      </div>
      <div className="bg-surface border border-line rounded-2xl shadow-sm p-6 sm:p-8">{children}</div>
    </div>
  </div>
);

export default ActivateForm;

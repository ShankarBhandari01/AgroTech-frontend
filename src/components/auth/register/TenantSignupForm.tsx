'use client';

import React from 'react';
import { Formik, Form } from 'formik';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Loader2, Building2, Sprout, CheckCircle2, ArrowLeft } from 'lucide-react';
import { enqueueSnackbar } from 'notistack';
import FormInput from './FormInput';
import PasswordInput from './PasswordInput';
import { TenantSignupFormValues, tenantSignupSchema } from '@/validation/tenant-signup.schema';
import { useTenantSignupMutation } from '@/lib/queries/login/auth';

const initialValues: TenantSignupFormValues = {
  organisationName: '',
  type: 'COMPANY',
  organisationEmail: '',
  location: '',
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  password: '',
  confirmPassword: '',
};

const ORG_TYPES = [
  { value: 'COMPANY', label: 'Company / Enterprise' },
  { value: 'COOPERATIVE', label: 'Farmers Cooperative' },
  { value: 'GOVERNMENT', label: 'Government Agency' },
  { value: 'NGO', label: 'NGO / Non-Profit' },
];

/**
 * Registers an ORGANISATION, which is what this platform actually onboards — a user has no meaning
 * outside one. It replaces the old public farmer registration, whose endpoint no longer exists.
 *
 * Nothing here grants access: the organisation is created PENDING and its owner cannot sign in
 * until a platform owner approves it. The success screen says so plainly, because a silent
 * "registered!" followed by a failed login reads as a broken account.
 */
const TenantSignupForm: React.FC = () => {
  const router = useRouter();
  const signup = useTenantSignupMutation();
  const [submitted, setSubmitted] = React.useState<string | null>(null);

  const handleSubmit = async (values: TenantSignupFormValues, { setSubmitting }: any) => {
    try {
      setSubmitting(true);
      const { confirmPassword, ...payload } = values;
      await signup.mutateAsync(payload);
      setSubmitted(values.organisationName);
    } catch (error: any) {
      enqueueSnackbar(error?.message || 'Could not register the organisation. Please try again.', {
        variant: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <Shell>
        <div className="text-center space-y-3" role="status" aria-live="polite">
          <div className="w-14 h-14 rounded-2xl bg-primary-soft text-primary flex items-center justify-center mx-auto border border-primary/20">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <h1 className="text-xl font-bold text-content">{submitted} has been registered</h1>
          <p className="text-sm text-muted">
            Your organisation is awaiting approval. You will be able to sign in once it has been
            approved — we will email you at the address you provided.
          </p>
          <button
            onClick={() => router.push('/login')}
            className="inline-block text-sm font-semibold text-primary hover:underline pt-2"
          >
            Back to sign in
          </button>
        </div>
      </Shell>
    );
  }

  return (
    <Shell wide>
      <div className="space-y-1.5 mb-7">
        <h1 className="text-2xl font-bold text-content">Register your organisation</h1>
        <p className="text-sm text-muted">
          Create an account for your organisation. You will be its first administrator.
        </p>
      </div>

      <Formik initialValues={initialValues} validationSchema={tenantSignupSchema} onSubmit={handleSubmit}>
        {({ isSubmitting, values, errors, touched, handleChange, handleBlur }) => (
          <Form className="space-y-5" noValidate>
            <Section icon={Building2} title="Organisation">
              <FormInput
                label="Organisation name" name="organisationName" placeholder="e.g. Kaduna Grain Cooperative"
                required value={values.organisationName} onChange={handleChange} onBlur={handleBlur}
                error={errors.organisationName} touched={touched.organisationName}
              />

              <div>
                <label htmlFor="type" className="block text-sm font-medium text-content mb-1.5">
                  Organisation type <span className="text-critical">*</span>
                </label>
                <select
                  id="type" name="type" value={values.type} onChange={handleChange} onBlur={handleBlur}
                  className="block w-full rounded-lg border border-line-strong bg-surface px-3 py-2.5 text-content focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary sm:text-sm"
                >
                  {ORG_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </div>

              <FormInput
                label="Organisation email" name="organisationEmail" type="email"
                placeholder="e.g. info@yourorganisation.com"
                helperText="Where replies to messages sent to your staff will go. Optional."
                value={values.organisationEmail || ''} onChange={handleChange} onBlur={handleBlur}
                error={errors.organisationEmail} touched={touched.organisationEmail}
              />

              <FormInput
                label="Location" name="location" placeholder="e.g. Kaduna State, Nigeria"
                helperText="Where your organisation operates. Optional."
                value={values.location || ''} onChange={handleChange} onBlur={handleBlur}
                error={errors.location} touched={touched.location}
              />
            </Section>

            <Section icon={Sprout} title="Your details">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormInput
                  label="First name" name="firstName" required
                  value={values.firstName} onChange={handleChange} onBlur={handleBlur}
                  error={errors.firstName} touched={touched.firstName}
                />
                <FormInput
                  label="Last name" name="lastName" required
                  value={values.lastName} onChange={handleChange} onBlur={handleBlur}
                  error={errors.lastName} touched={touched.lastName}
                />
              </div>

              <FormInput
                label="Email address" name="email" type="email" required
                placeholder="you@yourorganisation.com"
                value={values.email} onChange={handleChange} onBlur={handleBlur}
                error={errors.email} touched={touched.email}
              />

              <FormInput
                label="Phone number" name="phone" required placeholder="+234..."
                value={values.phone} onChange={handleChange} onBlur={handleBlur}
                error={errors.phone} touched={touched.phone}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <PasswordInput
                  label="Password" name="password" required autoComplete="new-password"
                  placeholder="At least 8 characters"
                  value={values.password} onChange={handleChange} onBlur={handleBlur}
                  error={errors.password} touched={touched.password}
                />
                <PasswordInput
                  label="Confirm password" name="confirmPassword" required autoComplete="new-password"
                  placeholder="Re-enter your password"
                  value={values.confirmPassword} onChange={handleChange} onBlur={handleBlur}
                  error={errors.confirmPassword} touched={touched.confirmPassword}
                />
              </div>
            </Section>

            <div className="rounded-xl bg-subtle border border-line px-4 py-3">
              <p className="text-xs text-muted leading-relaxed">
                Your organisation will be reviewed before it can be used. You will not be able to
                sign in until it has been approved.
              </p>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full flex items-center justify-center gap-2 bg-primary hover:bg-primary-strong text-primary-fg font-semibold py-3 rounded-xl transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <><Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> Registering…</>
              ) : (
                <><Building2 className="w-4 h-4" aria-hidden="true" /> Register organisation</>
              )}
            </button>

            <p className="text-xs text-faint text-center">
              Already have an account?{' '}
              <Link href="/login" className="font-semibold text-primary hover:underline">Sign in</Link>
            </p>
          </Form>
        )}
      </Formik>
    </Shell>
  );
};

const Section: React.FC<{ icon: any; title: string; children: React.ReactNode }> = ({ icon: Icon, title, children }) => (
  <fieldset className="space-y-4">
    <legend className="flex items-center gap-2 text-xs font-bold text-muted uppercase tracking-wider mb-3">
      <Icon className="w-3.5 h-3.5" aria-hidden="true" /> {title}
    </legend>
    {children}
  </fieldset>
);

const Shell: React.FC<{ children: React.ReactNode; wide?: boolean }> = ({ children, wide }) => (
  <div className="min-h-screen bg-app flex items-center justify-center p-4 py-10 antialiased font-sans">
    <div className={wide ? 'w-full max-w-xl' : 'w-full max-w-md'}>
      <Link href="/" className="inline-flex items-center gap-2 text-xs font-semibold text-muted hover:text-content mb-4">
        <ArrowLeft className="w-4 h-4" /> Back to home
      </Link>
      <div className="flex items-center justify-center gap-2 mb-6">
        <div className="w-9 h-9 rounded-xl bg-primary text-primary-fg flex items-center justify-center">
          <Sprout className="w-5 h-5" aria-hidden="true" />
        </div>
        <span className="font-bold text-content text-lg">FarmerXential</span>
      </div>
      <div className="bg-surface border border-line rounded-2xl shadow-sm p-6 sm:p-8">{children}</div>
    </div>
  </div>
);

export default TenantSignupForm;

'use client';

import React from 'react';
import { Formik, Form, } from 'formik';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Leaf, Loader2 } from 'lucide-react';
import { registrationSchema, RegistrationFormValues } from '@/validation/register.schema';
import FormInput from './FormInput';
import PasswordInput from './PasswordInput';
import RoleCard from './RoleCard';
import PasswordStrength from './PasswordStrength';
import FarmerPilotFields from './FarmerPilotFields';
import { useRegisterMutation } from '@/lib/queries';
import { useNotify } from '../../../lib/notifications/useNotify';
const ROLE_OPTIONS = [
  {
    id: 'farmer',
    title: 'Farmer',
    description: 'Grow and sell your agricultural products',
  },
  {
    id: 'buyer',
    title: 'Buyer',
    description: 'Source fresh produce directly from farmers',
  },
  {
    id: 'admin',
    title: 'Administrator',
    description: 'Manage the FarmerXential platform',
  },
];

const initialValues: RegistrationFormValues = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  address: '',
  roleId: '',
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
  const registeMutation = useRegisterMutation()
  const router = useRouter();
  const notify = useNotify();


  const handleSubmit = async (
    values: RegistrationFormValues, { setSubmitting }: any
  ) => {
    try {
      setSubmitting(true)

      await registeMutation.mutateAsync({
        firstName: values.firstName,
        lastName: values.lastName,
        email: values.email,
        phone: values.phone,
        address: values.address,
        roleId: values.roleId,
        password: values.password,
        userProfile: values.roleId === 'farmer' ? {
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
        } : undefined
      });
      notify.success("Welcome!");
      router.push('/login');
    } catch (err: any) {
      notify.error(err?.message || "Login failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-stone-50 to-stone-100 py-12 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-2xl">
        {/* Header */}
        <div className="text-center mb-8">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-stone-600 hover:text-stone-900 transition mb-6"
          >
            <span className="text-sm font-medium">← Back to Home</span>
          </Link>

          <div className="flex justify-center mb-4">
            <div className="w-16 h-16 bg-gradient-to-br from-green-600 to-green-700 rounded-2xl flex items-center justify-center shadow-lg">
              <Leaf className="w-8 h-8 text-white" />
            </div>
          </div>

          <h1 className="text-4xl font-bold text-stone-900 mb-3">
            Join FarmerXential
          </h1>
          <p className="text-lg text-stone-600">
            Connect with buyers, farmers, and grow your business
          </p>
        </div>

        {/* Form Card */}
        <div className="bg-white rounded-2xl shadow-lg border border-stone-200 overflow-hidden">
          <Formik
            initialValues={initialValues}
            validationSchema={registrationSchema}
            onSubmit={handleSubmit}
          >
            {({
              values,
              errors,
              touched,
              handleChange,
              handleBlur,
              setFieldValue,
            }) => (
              <Form className="space-y-0">
                {/* Error Alert */}
                {(registeMutation.error) && (
                  <div className="border-b border-red-200 bg-red-50 px-8 py-4">
                    <p className="text-sm font-medium text-red-800">
                      {registeMutation.error?.message}
                    </p>
                  </div>
                )}

                <div className="p-8 space-y-8">
                  {/* Personal Information Section */}
                  <div>
                    <h2 className="text-sm font-bold text-stone-700 uppercase tracking-wider mb-4">
                      Personal Information
                    </h2>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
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
                        autoComplete="given-name"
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
                        autoComplete="family-name"
                      />

                      <FormInput
                        label="Email Address"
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

                      <FormInput
                        label="Phone Number"
                        name="phone"
                        type="tel"
                        placeholder="+44 7123 456789"
                        value={values.phone}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        error={errors.phone}
                        touched={touched.phone}
                        required
                        autoComplete="tel"
                      />
                    </div>

                    <div className="mt-5">
                      <FormInput
                        label="Address"
                        name="address"
                        type="text"
                        placeholder="123 Farm Road, County Cork"
                        value={values.address}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        error={errors.address}
                        touched={touched.address}
                        required
                        autoComplete="street-address"
                      />
                    </div>
                  </div>

                  {/* Role Selection Section */}
                  <div>
                    <h2 className="text-sm font-bold text-stone-700 uppercase tracking-wider mb-4">
                      Select Your Role
                    </h2>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      {ROLE_OPTIONS.map((role) => (
                        <RoleCard
                          key={role.id}
                          id={role.id}
                          title={role.title}
                          description={role.description}
                          selected={values.roleId === role.id}
                          onChange={(roleId) => setFieldValue('roleId', roleId)}
                        />
                      ))}
                    </div>

                    {touched.roleId && errors.roleId && (
                      <p className="mt-2 text-sm text-red-600 flex items-center gap-2">
                        <span>⚠</span>
                        {errors.roleId}
                      </p>
                    )}
                  </div>

                  {/* Pilot Farmer Fields (Renders if roleId === 'farmer') */}
                  <FarmerPilotFields 
                    values={values} 
                    errors={errors} 
                    touched={touched} 
                    handleChange={handleChange} 
                    handleBlur={handleBlur} 
                    setFieldValue={setFieldValue} 
                  />

                  {/* Security Section */}
                  <div>
                    <h2 className="text-sm font-bold text-stone-700 uppercase tracking-wider mb-4">
                      Security
                    </h2>

                    <div className="space-y-5">
                      <div>
                        <PasswordInput
                          label="Password"
                          name="password"
                          placeholder="Create a strong password"
                          value={values.password}
                          onChange={handleChange}
                          onBlur={handleBlur}
                          error={errors.password}
                          touched={touched.password}
                          required
                          autoComplete="new-password"
                        />

                        {values.password && (
                          <div className="mt-4">
                            <PasswordStrength
                              password={values.password}
                              showRequirements={true}
                            />
                          </div>
                        )}
                      </div>

                      <PasswordInput
                        label="Confirm Password"
                        name="confirmPassword"
                        placeholder="Re-enter your password"
                        value={values.confirmPassword}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        error={errors.confirmPassword}
                        touched={touched.confirmPassword}
                        required
                        autoComplete="new-password"
                      />
                    </div>
                  </div>

                  {/* Terms Agreement */}
                  <div>
                    <label className="flex items-start gap-3 cursor-pointer group">
                      <input
                        type="checkbox"
                        name="agreeToTerms"
                        checked={values.agreeToTerms}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        className="w-5 h-5 rounded border-2 border-stone-300 text-green-600 focus:ring-2 focus:ring-green-200 focus:border-green-500 transition mt-0.5 cursor-pointer"
                        aria-label="Agree to terms and conditions"
                      />
                      <span className="text-sm text-stone-600 group-hover:text-stone-900 transition">
                        I agree to the{' '}
                        <a
                          href="#"
                          className="text-green-600 font-semibold hover:text-green-700 transition"
                        >
                          Terms of Service
                        </a>
                        {' '}and{' '}
                        <a
                          href="#"
                          className="text-green-600 font-semibold hover:text-green-700 transition"
                        >
                          Privacy Policy
                        </a>
                      </span>
                    </label>

                    {touched.agreeToTerms && errors.agreeToTerms && (
                      <p className="mt-2 text-sm text-red-600 flex items-center gap-2">
                        <span>⚠</span>
                        {errors.agreeToTerms}
                      </p>
                    )}
                  </div>

                  {/* Submit Button */}
                  <button
                    type="submit"
                    disabled={registeMutation.isPending}
                    className={`w-full py-3 px-4 rounded-lg font-semibold text-white transition-all duration-200 flex items-center justify-center gap-2
                      ${registeMutation.isPending
                        ? 'bg-green-600 opacity-75 cursor-not-allowed'
                        : 'bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 active:scale-95'
                      }
                    `}
                  >
                    {registeMutation.isPending ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        <span>Creating your account...</span>
                      </>
                    ) : (
                      <span>Create Account</span>
                    )}
                  </button>
                </div>

                {/* Footer */}
                <div className="border-t border-stone-200 bg-stone-50 px-8 py-4 text-center">
                  <p className="text-sm text-stone-600">
                    Already have an account?{' '}
                    <Link
                      href="/login"
                      className="font-semibold text-green-600 hover:text-green-700 transition"
                    >
                      Sign in here
                    </Link>
                  </p>
                </div>
              </Form>
            )}
          </Formik>
        </div>

        {/* Security Note */}
        <div className="mt-8 text-center">
          <p className="text-sm text-stone-600">
            🔒 Your data is encrypted and secure
          </p>
        </div>
      </div>
    </div>
  );
};

export default RegisterFormNew;

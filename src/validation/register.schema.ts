import * as yup from "yup";

export const registrationSchema = yup.object().shape({
  firstName: yup
    .string()
    .trim()
    .required("First name is required")
    .min(2, "First name must be at least 2 characters")
    .max(50, "First name must not exceed 50 characters")
    .matches(
      /^[a-zA-Z\s'-]+$/,
      "First name can only contain letters, spaces, hyphens, and apostrophes",
    ),

  lastName: yup
    .string()
    .trim()
    .required("Last name is required")
    .min(2, "Last name must be at least 2 characters")
    .max(50, "Last name must not exceed 50 characters")
    .matches(
      /^[a-zA-Z\s'-]+$/,
      "Last name can only contain letters, spaces, hyphens, and apostrophes",
    ),

  email: yup
    .string()
    .trim()
    .lowercase()
    .required("Email address is required")
    .email("Please enter a valid email address")
    .max(100, "Email must not exceed 100 characters"),

  phone: yup
    .string()
    .trim()
    .required("Phone number is required")
    .matches(/^[\d\s\-\+\(\)]+$/, "Please enter a valid phone number")
    .min(10, "Phone number must be at least 10 digits")
    .max(20, "Phone number must not exceed 20 characters"),

  address: yup
    .string()
    .trim()
    .required("Address is required")
    .min(5, "Address must be at least 5 characters")
    .max(150, "Address must not exceed 150 characters"),

  roleId: yup
    .string()
    .required("Please select a role")
    .oneOf(["farmer", "buyer", "admin"], "Invalid role selected"),

  password: yup
    .string()
    .required("Password is required")
    .min(8, "Password must be at least 8 characters")
    .matches(/[A-Z]/, "Password must contain at least one uppercase letter")
    .matches(/[a-z]/, "Password must contain at least one lowercase letter")
    .matches(/[0-9]/, "Password must contain at least one number")
    .matches(
      /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/,
      "Password must contain at least one special character (!@#$%^&*)",
    ),

  confirmPassword: yup
    .string()
    .required("Please confirm your password")
    .oneOf([yup.ref("password")], "Passwords do not match"),

  agreeToTerms: yup
    .boolean()
    .oneOf([true], "You must agree to the terms and conditions"),
    
  // Pilot Farmer Fields (Optional for other roles)
  nin: yup.string().when('roleId', {
    is: 'farmer',
    then: (schema) => schema.required('NIN is required for farmers'),
  }),
  gender: yup.string().when('roleId', {
    is: 'farmer',
    then: (schema) => schema.required('Gender is required'),
  }),
  dateOfBirth: yup.date().when('roleId', {
    is: 'farmer',
    then: (schema) => schema.required('Date of birth is required'),
  }),
  householdSize: yup.number().min(1, 'Must be at least 1').when('roleId', {
    is: 'farmer',
    then: (schema) => schema.required('Household size is required'),
  }),
  dependents: yup.number().min(0, 'Cannot be negative').when('roleId', {
    is: 'farmer',
    then: (schema) => schema.required('Number of dependents is required'),
  }),
  educationLevel: yup.string().when('roleId', {
    is: 'farmer',
    then: (schema) => schema.required('Education level is required'),
  }),
  landTenure: yup.string().when('roleId', {
    is: 'farmer',
    then: (schema) => schema.required('Land tenure status is required'),
  }),
  farmSize: yup.number().min(0.1, 'Must be greater than 0').when('roleId', {
    is: 'farmer',
    then: (schema) => schema.required('Farm size in hectares is required'),
  }),
  incomeBand: yup.string().when('roleId', {
    is: 'farmer',
    then: (schema) => schema.required('Income band is required'),
  }),
  supportReceived: yup.string().when('roleId', {
    is: 'farmer',
    then: (schema) => schema.required('Please indicate if support was received'),
  }),
  marketAccess: yup.string().when('roleId', {
    is: 'farmer',
    then: (schema) => schema.required('Market access level is required'),
  }),
  distanceToMarket: yup.number().min(0, 'Distance cannot be negative').when('roleId', {
    is: 'farmer',
    then: (schema) => schema.required('Distance to market is required'),
  }),
  // For shocksExperienced, we could use an array of strings
  shocksExperienced: yup.array().of(yup.string()).default([]),
});

export type RegistrationFormValues = yup.InferType<typeof registrationSchema>;

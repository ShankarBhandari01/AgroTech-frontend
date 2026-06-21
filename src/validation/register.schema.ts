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
});

export type RegistrationFormValues = yup.InferType<typeof registrationSchema>;

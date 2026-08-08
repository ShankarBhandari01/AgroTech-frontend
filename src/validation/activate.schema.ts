import * as yup from "yup";

/**
 * Choosing a password, so the length rule belongs here — unlike login, where a minimum can only
 * reject an existing credential and leaks the policy for free. Mirrors the backend's
 * ActivateAccountRequest (@Size(min = 8)); the server is still the authority.
 */
export const activateSchema = yup.object().shape({
  password: yup
    .string()
    .required("Password is required")
    .min(8, "Password must be at least 8 characters"),

  // Confirmation exists because there is no "forgot password" recovery from a mistyped one here:
  // the activation link is single-use, so a typo would mean asking an admin for a new invite.
  confirmPassword: yup
    .string()
    .required("Please confirm your password")
    .oneOf([yup.ref("password")], "Passwords do not match"),
});

export type ActivateFormValues = yup.InferType<typeof activateSchema>;

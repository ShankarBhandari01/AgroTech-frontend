import * as yup from "yup";
export const loginSchema = yup.object().shape({
  email: yup
    .string()
    .trim()
    .lowercase()
    .required("Email address is required")
    .email("Please enter a valid email address"),

  // No length rule on LOGIN. A minimum length is a policy for choosing a password, not for typing
  // an existing one — enforcing it here rejects anyone whose password predates the policy before
  // the request is even sent, and tells an attacker the minimum length for free. The server decides
  // whether the credential is right; registration keeps its own rule.
  password: yup
    .string()
    .required("Password is required"),
  remember: yup.boolean().default(false),
});

export type LoginFormValues = yup.InferType<typeof loginSchema>;

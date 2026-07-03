import * as yup from "yup";
export const loginSchema = yup.object().shape({
  email: yup
    .string()
    .trim()
    .lowercase()
    .required("Email address is required")
    .email("Please enter a valid email address"),

  password: yup
    .string()
    .required("Password is required")
    .min(8, "Password must be at least 8 characters"),
  remember: yup.boolean().default(false),
});

export type LoginFormValues = yup.InferType<typeof loginSchema>;

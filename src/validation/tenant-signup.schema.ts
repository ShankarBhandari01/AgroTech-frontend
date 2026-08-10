import * as yup from "yup";

/**
 * Public organisation sign-up. Mirrors the backend's TenantSignupRequest.
 *
 * What registers here is an ORGANISATION, not a person — a user has no meaning outside one, which
 * is why the old public user registration was removed. The person filling this in becomes its
 * first OWNER.
 */
export const tenantSignupSchema = yup.object().shape({
  organisationName: yup
    .string()
    .trim()
    .required("Organisation name is required")
    .max(255, "Organisation name is too long"),

  type: yup
    .string()
    .required("Please choose an organisation type")
    // PLATFORM is deliberately absent: it is the type that owns the whole system, and the backend
    // rewrites it to COMPANY if it ever arrives here.
    .oneOf(["COMPANY", "GOVERNMENT", "NGO", "COOPERATIVE"], "Please choose an organisation type"),

  /** The organisation's own address — distinct from the owner's below. Becomes the Reply-To on
   *  mail sent to its staff, so replies reach the organisation rather than a no-reply mailbox. */
  organisationEmail: yup
    .string()
    .trim()
    .lowercase()
    .email("Please enter a valid organisation email address")
    .notRequired(),

  location: yup.string().trim().max(255, "Location is too long").notRequired(),

  firstName: yup.string().trim().required("First name is required"),
  lastName: yup.string().trim().required("Last name is required"),

  email: yup
    .string()
    .trim()
    .lowercase()
    .required("Your email address is required")
    .email("Please enter a valid email address"),

  phone: yup.string().trim().required("Phone number is required"),

  // The policy for CHOOSING a password belongs here, matching the backend's @Size(min = 8).
  password: yup
    .string()
    .required("Password is required")
    .min(8, "Password must be at least 8 characters"),

  confirmPassword: yup
    .string()
    .required("Please confirm your password")
    .oneOf([yup.ref("password")], "Passwords do not match"),
});

export type TenantSignupFormValues = yup.InferType<typeof tenantSignupSchema>;

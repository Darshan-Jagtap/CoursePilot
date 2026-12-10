const { z } = require("zod");

const loginSchema = z.object({
  email: z
    .string({ required_error: "Email is required" })
    .trim()
    .email("Valid email is required")
    .transform((val) => val.toLowerCase()),
  password: z
    .string({ required_error: "Password is required" })
    .min(1, "Password is required"),
});

const registerStudentAccountSchema = z.object({
  first_name: z.string().trim().min(1, "First name is required").max(80),
  last_name: z.string().trim().min(1, "Last name is required").max(80),
  email: z
    .string()
    .trim()
    .email("Valid email is required")
    .max(255)
    .transform((val) => val.toLowerCase()),
  phone: z
    .string()
    .trim()
    .max(20)
    .optional()
    .nullable()
    .transform((val) => (val && val.length > 0 ? val : null)),
  course_id: z.coerce.number().int().positive("Valid course selection is required"),
  password: z
    .string()
    .min(6, "Password must be at least 6 characters")
    .max(100),
});

module.exports = {
  loginSchema,
  registerStudentAccountSchema,
};

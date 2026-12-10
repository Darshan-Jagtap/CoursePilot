const { z } = require("zod");

const studentSchema = z
  .object({
    first_name: z
      .string({ required_error: "First name is required" })
      .trim()
      .min(1, "First name is required")
      .max(80, "First name cannot exceed 80 characters"),
    last_name: z
      .string({ required_error: "Last name is required" })
      .trim()
      .min(1, "Last name is required")
      .max(80, "Last name cannot exceed 80 characters"),
    email: z
      .string({ required_error: "Email is required" })
      .trim()
      .email("Please enter a valid email address")
      .max(255, "Email cannot exceed 255 characters")
      .transform((val) => val.toLowerCase()),
    phone: z
      .string()
      .trim()
      .max(20, "Phone number cannot exceed 20 characters")
      .optional()
      .nullable()
      .refine(
        (val) => !val || val.length === 0 || /^[+\d\s()-]{7,20}$/.test(val),
        "Phone number format is invalid"
      )
      .transform((val) => (val && val.length > 0 ? val : null)),
    course_id: z.coerce.number().int().positive().optional(),
    course_ids: z.array(z.coerce.number().int().positive()).optional(),
  })
  .transform((data, ctx) => {
    const ids = new Set();
    if (Array.isArray(data.course_ids)) {
      data.course_ids.forEach((id) => ids.add(id));
    }
    if (data.course_id) {
      ids.add(data.course_id);
    }
    if (ids.size === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["course_ids"],
        message: "Please select at least one valid course",
      });
      return z.NEVER;
    }
    const normalizedIds = Array.from(ids);
    return {
      first_name: data.first_name,
      last_name: data.last_name,
      email: data.email,
      phone: data.phone,
      course_id: normalizedIds[0],
      course_ids: normalizedIds,
    };
  });

module.exports = {
  studentSchema,
};

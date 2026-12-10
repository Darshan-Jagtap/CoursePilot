const { z } = require("zod");

const courseSchema = z.object({
  course_name: z
    .string({ required_error: "Course name is required" })
    .trim()
    .min(2, "Course name must be at least 2 characters")
    .max(150, "Course name cannot exceed 150 characters"),
  course_code: z
    .string({ required_error: "Course code is required" })
    .trim()
    .min(2, "Course code must be at least 2 characters")
    .max(30, "Course code cannot exceed 30 characters")
    .regex(/^[A-Za-z0-9_-]+$/, "Course code may only contain letters, numbers, '-' and '_'")
    .transform((val) => val.toUpperCase()),
  course_duration: z.coerce
    .number({ invalid_type_error: "Course duration must be a number (in months)" })
    .int("Course duration must be a whole number of months")
    .positive("Course duration must be greater than 0 months")
    .max(120, "Course duration cannot exceed 120 months"),
  description: z
    .string()
    .trim()
    .max(500, "Description cannot exceed 500 characters")
    .optional()
    .nullable()
    .transform((val) => (val && val.length > 0 ? val : null)),
});

module.exports = {
  courseSchema,
};

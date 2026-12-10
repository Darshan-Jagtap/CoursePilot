const swaggerDocument = {
  openapi: "3.0.3",
  info: {
    title: "CoursePilot API",
    version: "1.0.0",
    description:
      "RESTful API built with Express.js and PostgreSQL (Supabase) featuring relational foreign-key integrity, PostgreSQL stored functions, atomic transactions, Zod validation, and Admin/Student Role-Based Access Control (RBAC).",
  },
  servers: [
    {
      url: "http://localhost:5000",
      description: "Local Development Server",
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
      },
    },
    schemas: {
      CourseInput: {
        type: "object",
        required: ["course_name", "course_code", "course_duration"],
        properties: {
          course_name: { type: "string", example: "Cloud Architecture" },
          course_code: { type: "string", example: "CA201" },
          course_duration: { type: "integer", example: 18, description: "Duration in months" },
          description: { type: "string", example: "Distributed cloud design and Kubernetes" },
        },
      },
      StudentInput: {
        type: "object",
        required: ["first_name", "last_name", "email", "course_id"],
        properties: {
          first_name: { type: "string", example: "Ishaan" },
          last_name: { type: "string", example: "Deshmukh" },
          email: { type: "string", format: "email", example: "ishaan@example.com" },
          phone: { type: "string", example: "9876500112" },
          course_id: { type: "integer", example: 1 },
        },
      },
      LoginInput: {
        type: "object",
        required: ["email", "password"],
        properties: {
          email: { type: "string", example: "admin@coursepilot.edu" },
          password: { type: "string", example: "Admin@123" },
        },
      },
    },
  },
  paths: {
    "/api/health": {
      get: {
        tags: ["System"],
        summary: "Health & database connectivity check",
        responses: { 200: { description: "API and PostgreSQL are healthy" } },
      },
    },
    "/api/auth/login": {
      post: {
        tags: ["Auth"],
        summary: "Sign in as Admin or Student",
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/LoginInput" } } },
        },
        responses: {
          200: { description: "JWT token & user profile" },
          401: { description: "Invalid credentials" },
        },
      },
    },
    "/api/auth/me": {
      get: {
        tags: ["Auth"],
        summary: "Get current authenticated user and student enrollment",
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: "Authenticated profile" }, 401: { description: "Unauthorized" } },
      },
    },
    "/api/courses": {
      get: {
        tags: ["Courses"],
        summary: "List all courses with enrolled student counts",
        parameters: [{ name: "search", in: "query", schema: { type: "string" } }],
        responses: { 200: { description: "Array of courses" } },
      },
      post: {
        tags: ["Courses"],
        summary: "Create a new course (Admin only)",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/CourseInput" } } },
        },
        responses: { 201: { description: "Course created" }, 409: { description: "Duplicate course code" } },
      },
    },
    "/api/courses/{id}": {
      get: {
        tags: ["Courses"],
        summary: "Get course by ID",
        security: [{ bearerAuth: [] }],
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" } }],
        responses: { 200: { description: "Course details" }, 404: { description: "Not found" } },
      },
      put: {
        tags: ["Courses"],
        summary: "Update course (Admin only)",
        security: [{ bearerAuth: [] }],
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" } }],
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/CourseInput" } } },
        },
        responses: { 200: { description: "Course updated" } },
      },
      delete: {
        tags: ["Courses"],
        summary: "Delete course (restricted if students assigned, Admin only)",
        security: [{ bearerAuth: [] }],
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" } }],
        responses: {
          200: { description: "Course deleted" },
          409: { description: "Conflict - students assigned to course" },
        },
      },
    },
    "/api/courses/{id}/students": {
      get: {
        tags: ["Courses"],
        summary: "Get all students enrolled in a specific course (Admin only)",
        security: [{ bearerAuth: [] }],
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" } }],
        responses: { 200: { description: "Course metadata and enrolled students" } },
      },
    },
    "/api/students": {
      get: {
        tags: ["Students"],
        summary: "List students with course details (Admin sees all; Student sees self)",
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: "search", in: "query", schema: { type: "string" } },
          { name: "courseId", in: "query", schema: { type: "integer" } },
        ],
        responses: { 200: { description: "Students joined with courses" } },
      },
      post: {
        tags: ["Students"],
        summary: "Register student with course assignment (Admin only)",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/StudentInput" } } },
        },
        responses: {
          201: { description: "Student registered" },
          400: { description: "Validation error or course does not exist" },
          409: { description: "Duplicate email" },
        },
      },
    },
    "/api/students/me/enroll": {
      post: {
        tags: ["Students"],
        summary: "Enroll the authenticated student into an additional course (multi-course)",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["course_id"],
                properties: { course_id: { type: "integer", example: 2 } },
              },
            },
          },
        },
        responses: {
          201: { description: "Student enrolled in selected course" },
          400: { description: "Invalid or non-existent course_id" },
          409: { description: "Already enrolled in this course" },
        },
      },
    },
    "/api/students/me/enroll/{courseId}": {
      delete: {
        tags: ["Students"],
        summary: "Drop a course for the authenticated student",
        security: [{ bearerAuth: [] }],
        parameters: [{ name: "courseId", in: "path", required: true, schema: { type: "integer" } }],
        responses: { 200: { description: "Course dropped" }, 404: { description: "Not enrolled" } },
      },
    },
    "/api/students/{id}": {
      get: {
        tags: ["Students"],
        summary: "Get student with course info (Admin or own student record)",
        security: [{ bearerAuth: [] }],
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" } }],
        responses: { 200: { description: "Student details" }, 403: { description: "Forbidden" }, 404: { description: "Not found" } },
      },
      put: {
        tags: ["Students"],
        summary: "Update student details and reassign course (Admin only)",
        security: [{ bearerAuth: [] }],
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" } }],
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/StudentInput" } } },
        },
        responses: { 200: { description: "Student updated" } },
      },
      delete: {
        tags: ["Students"],
        summary: "Delete student (supports ?mode=restrict to block if enrolled, Admin only)",
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "integer" } },
          { name: "mode", in: "query", schema: { type: "string", enum: ["safe", "restrict"] } },
        ],
        responses: { 200: { description: "Student deleted" }, 409: { description: "Restricted by active enrollment" } },
      },
    },
  },
};

module.exports = swaggerDocument;

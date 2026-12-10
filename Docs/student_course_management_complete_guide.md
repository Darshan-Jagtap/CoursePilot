# Student and Course Management System

## Complete Development Guide --- React, Node.js, Express.js and PostgreSQL

> **Project source:** Sciqus --- Backend Task: Student and Course
> Management\
> **Purpose:** Build a full-stack application that demonstrates
> relational database design, SQL, REST API development, validation, and
> frontend/backend integration.

------------------------------------------------------------------------

## 1. Project overview

Build a web application that lets an administrator manage students and
the courses they are enrolled in.

The application must support:

-   Creating courses.
-   Registering a student and assigning an existing course.
-   Viewing all students together with their course information.
-   Viewing students enrolled in a selected course.
-   Updating student details and changing their assigned course.
-   Deleting student records safely.
-   Validating relationships so a student cannot be assigned to a course
    that does not exist.

### Technology stack

  -----------------------------------------------------------------------
  Layer                   Technology              Responsibility
  ----------------------- ----------------------- -----------------------
  Frontend                React                   User interface and
                                                  forms

  Styling                 Tailwind CSS            Responsive UI

  HTTP client             Axios                   Calling backend APIs

  Backend runtime         Node.js                 JavaScript server
                                                  runtime

  API framework           Express.js              REST endpoints and
                                                  middleware

  Database                PostgreSQL              Relational data storage

  Database driver         `pg`                    Parameterized SQL
                                                  queries from Node

  Development             Vite, Nodemon           Frontend dev server and
                                                  backend auto-restart
  -----------------------------------------------------------------------

The assignment does not prescribe a frontend, API framework, or student
profile fields. React, Express, Node, PostgreSQL, and the supporting
libraries above are the selected implementation stack. The student
fields below are practical additions needed to make registration and
editing usable.

------------------------------------------------------------------------

## 2. Scope and requirement mapping

  ---------------------------------------------------------------------------
  Assignment requirement              Planned implementation
  ----------------------------------- ---------------------------------------
  Create Course table                 PostgreSQL `courses` table

  Course ID primary key               Identity/auto-increment primary key

  Course name                         Required text field

  Course code                         Required unique text field

  Course duration                     Positive integer, stored consistently
                                      in months

  Add course foreign key to Student   `students.course_id` references
                                      `courses.course_id`

  Add student with course             `POST /api/students`

  Validate course exists              Foreign key plus API-level validation

  Retrieve students with course       `GET /api/students` using `JOIN`
  details                             

  Retrieve students in a course       `GET /api/courses/:courseId/students`

  Update student and course           `PUT /api/students/:id`

  Delete student                      `DELETE /api/students/:id`

  Optional stored procedures          Optional PostgreSQL functions; not
                                      required for the first version
  ---------------------------------------------------------------------------

### Deliberate scope decisions

-   A student belongs to one course in this assignment because the brief
    asks for a single `course_id` foreign key in the Student table. This
    is a one-to-many relationship: one course can have many students.
-   The brief does not specify student columns. This guide uses
    `first_name`, `last_name`, `email`, and `phone` as practical fields.
    Email will be unique.
-   Course duration will be stored as an integer number of months for
    consistency. If weeks are preferred, use a `duration_unit` column or
    document the chosen unit clearly; do not mix months and weeks in one
    unlabelled integer.
-   Authentication, roles, payments, attendance, marks, and
    multiple-course enrollment are outside the stated assignment scope.

------------------------------------------------------------------------

## 3. Understand the application flow

### Main user journey

1.  The administrator opens the dashboard.
2.  The React application requests the course list and student list from
    Express.
3.  The administrator can create a course.
4.  The administrator opens the Add Student form.
5.  React loads available courses and displays them in a dropdown.
6.  The administrator enters student details and selects a course.
7.  React sends the form data to the Express API.
8.  Express validates the request and checks that the selected course
    exists.
9.  Express executes a parameterized SQL insert.
10. PostgreSQL stores the student with the course foreign key.
11. Express returns the created student and course information.
12. React refreshes the student list and displays a success message.

### Architecture

``` text
┌──────────────────────────────┐
│         React UI             │
│                              │
│ Dashboard | Students | Courses│
│ Forms     | Tables   | Filters│
└──────────────┬───────────────┘
               │ Axios / HTTP
               ▼
┌──────────────────────────────┐
│       Express API            │
│                              │
│ Routes → Controllers         │
│          → Validation        │
│          → SQL/DB layer       │
└──────────────┬───────────────┘
               │ node-postgres (pg)
               ▼
┌──────────────────────────────┐
│         PostgreSQL           │
│                              │
│ courses                      │
│ students                     │
│ PK / FK / UNIQUE / CHECK     │
└──────────────────────────────┘
```

**Important:** React must never connect directly to PostgreSQL. All
database access goes through the Express backend.

------------------------------------------------------------------------

## 4. Database design

### 4.1 Relationship

``` text
COURSES                              STUDENTS
-----------------------              -----------------------
course_id (PK)  1 ────────────────<  student_id (PK)
course_name                          first_name
course_code (UNIQUE)                 last_name
course_duration                      email (UNIQUE)
                                     phone
                                     course_id (FK)
```

-   One course can have zero, one, or many students.
-   Each student must reference one existing course.
-   `courses.course_id` is the primary key.
-   `students.course_id` is a foreign key referencing
    `courses.course_id`.

### 4.2 Create the database

Open the PostgreSQL terminal (`psql`) or a database client such as
pgAdmin and run:

``` sql
CREATE DATABASE student_course_db;
```

Connect to `student_course_db` before creating tables.

### 4.3 Create the courses table

``` sql
CREATE TABLE courses (
    course_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    course_name VARCHAR(150) NOT NULL,
    course_code VARCHAR(30) NOT NULL UNIQUE,
    course_duration INTEGER NOT NULL CHECK (course_duration > 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
```

Column explanation:

  Column              Purpose
  ------------------- -------------------------------------
  `course_id`         Automatically generated primary key
  `course_name`       Name of the course
  `course_code`       Unique course identifier
  `course_duration`   Duration in months
  `created_at`        Record creation time
  `updated_at`        Last update time

### 4.4 Create the students table

``` sql
CREATE TABLE students (
    student_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    first_name VARCHAR(80) NOT NULL,
    last_name VARCHAR(80) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    phone VARCHAR(20),
    course_id INTEGER NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_student_course
        FOREIGN KEY (course_id)
        REFERENCES courses(course_id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT
);
```

Why `ON DELETE RESTRICT`?

A course should not be deleted while students are assigned to it. This
avoids unintentionally losing or invalidating student-course
relationships. The application can show a helpful message and ask the
administrator to reassign or remove those students first.

The assignment specifically asks for handling student deletion. Deleting
a student is allowed and does not delete the associated course.

### 4.5 Add an index

``` sql
CREATE INDEX idx_students_course_id
ON students(course_id);
```

This helps queries that retrieve students belonging to a particular
course.

### 4.6 Insert sample courses

``` sql
INSERT INTO courses
    (course_name, course_code, course_duration)
VALUES
    ('Computer Science', 'CS101', 48),
    ('Data Science', 'DS101', 36),
    ('Information Technology', 'IT101', 36),
    ('Artificial Intelligence', 'AI101', 24);
```

### 4.7 Insert sample students

``` sql
INSERT INTO students
    (first_name, last_name, email, phone, course_id)
VALUES
    ('Aarav', 'Sharma', 'aarav@example.com', '9876543210', 1),
    ('Ananya', 'Patil', 'ananya@example.com', '9876543211', 2),
    ('Rohan', 'Verma', 'rohan@example.com', '9876543212', 1);
```

These are sample records for development and testing only.

### 4.8 Verify the relationship with a JOIN

``` sql
SELECT
    s.student_id,
    s.first_name,
    s.last_name,
    s.email,
    s.phone,
    c.course_id,
    c.course_name,
    c.course_code,
    c.course_duration
FROM students AS s
INNER JOIN courses AS c
    ON s.course_id = c.course_id
ORDER BY s.student_id;
```

This is the core query behind the student listing page.

### 4.9 Query students in one course

``` sql
SELECT
    s.student_id,
    s.first_name,
    s.last_name,
    s.email,
    s.phone,
    c.course_name,
    c.course_code
FROM students AS s
INNER JOIN courses AS c
    ON s.course_id = c.course_id
WHERE c.course_id = $1
ORDER BY s.student_id;
```

In PostgreSQL SQL entered directly in a client, replace `$1` with a real
course ID. In Node's `pg` driver, pass the ID as a parameter.

### 4.10 Useful database rules

-   Do not store course names repeatedly in the students table; store
    the foreign key.
-   Do not generate IDs in React.
-   Do not rely only on frontend validation.
-   Use parameterized SQL (`$1`, `$2`, etc.) to prevent SQL injection.
-   Use database constraints as the final protection against duplicate
    and invalid data.

------------------------------------------------------------------------

## 5. Project setup

### 5.1 Prerequisites

Install:

-   Node.js LTS and npm
-   PostgreSQL
-   A code editor such as VS Code
-   Postman or Bruno for API testing
-   pgAdmin or `psql` for database inspection

Verify installations:

``` bash
node --version
npm --version
psql --version
```

### 5.2 Create the project folders

``` bash
mkdir student-course-management
cd student-course-management

mkdir backend
```

Create the React frontend using Vite:

``` bash
npm create vite@latest frontend -- --template react
```

The final structure will look similar to:

``` text
student-course-management/
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   └── db.js
│   │   ├── controllers/
│   │   │   ├── course.controller.js
│   │   │   └── student.controller.js
│   │   ├── routes/
│   │   │   ├── course.routes.js
│   │   │   └── student.routes.js
│   │   ├── middleware/
│   │   │   ├── error.middleware.js
│   │   │   └── not-found.middleware.js
│   │   ├── validators/
│   │   │   ├── course.validator.js
│   │   │   └── student.validator.js
│   │   ├── app.js
│   │   └── server.js
│   ├── sql/
│   │   ├── schema.sql
│   │   └── seed.sql
│   ├── tests/
│   ├── .env
│   ├── .env.example
│   ├── .gitignore
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   │   ├── axios.js
│   │   │   ├── courses.api.js
│   │   │   └── students.api.js
│   │   ├── components/
│   │   │   ├── Navbar.jsx
│   │   │   ├── StudentForm.jsx
│   │   │   ├── StudentTable.jsx
│   │   │   ├── CourseForm.jsx
│   │   │   └── ConfirmDialog.jsx
│   │   ├── pages/
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Students.jsx
│   │   │   └── Courses.jsx
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── .env
│   └── package.json
│
└── README.md
```

This is a suggested organization, not a requirement from the assignment.
Keep the first implementation small; add files when their
responsibilities become clear.

------------------------------------------------------------------------

## 6. Backend development --- Node.js and Express

### 6.1 Initialize the backend

``` bash
cd backend
npm init -y
```

Install runtime dependencies:

``` bash
npm install express pg dotenv cors
```

Install development dependency:

``` bash
npm install --save-dev nodemon
```

Add scripts to `backend/package.json`:

``` json
{
  "scripts": {
    "start": "node src/server.js",
    "dev": "nodemon src/server.js"
  }
}
```

Keep the other fields generated by `npm init`.

### 6.2 Configure environment variables

Create `backend/.env`:

``` env
PORT=5000
DB_HOST=localhost
DB_PORT=5432
DB_NAME=student_course_db
DB_USER=postgres
DB_PASSWORD=your_postgres_password
CLIENT_URL=http://localhost:5173
```

Create `.env.example` with placeholder values. Never commit `.env` or
real database credentials to Git.

### 6.3 Create the PostgreSQL connection pool

`src/config/db.js`

``` js
const { Pool } = require("pg");
require("dotenv").config();

const pool = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 5432),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

pool.on("error", (error) => {
  console.error("Unexpected PostgreSQL pool error:", error);
});

module.exports = pool;
```

A connection pool reuses database connections instead of opening a new
connection for every query.

### 6.4 Create the Express application

`src/app.js`

``` js
const express = require("express");
const cors = require("cors");

const studentRoutes = require("./routes/student.routes");
const courseRoutes = require("./routes/course.routes");

const app = express();

app.use(cors({
  origin: process.env.CLIENT_URL || "http://localhost:5173"
}));

app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({ success: true, message: "API is running" });
});

app.use("/api/students", studentRoutes);
app.use("/api/courses", courseRoutes);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found"
  });
});

app.use((err, req, res, next) => {
  console.error(err);

  res.status(err.status || 500).json({
    success: false,
    message: err.message || "Internal server error"
  });
});

module.exports = app;
```

### 6.5 Start the server

`src/server.js`

``` js
require("dotenv").config();

const app = require("./app");
const pool = require("./config/db");

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await pool.query("SELECT 1");
    console.log("PostgreSQL connected");

    app.listen(PORT, () => {
      console.log(`Server running at http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Unable to start server:", error);
    process.exit(1);
  }
}

startServer();
```

Run:

``` bash
npm run dev
```

Test `GET http://localhost:5000/api/health`. It should return a
successful JSON response.

------------------------------------------------------------------------

## 7. Design the REST API

Use JSON for request and response bodies. Keep the API predictable and
use HTTP status codes consistently.

### 7.1 Endpoint plan

#### Courses

  -----------------------------------------------------------------------------------
  Method                  Endpoint                            Purpose
  ----------------------- ----------------------------------- -----------------------
  GET                     `/api/courses`                      Get all courses

  GET                     `/api/courses/:id`                  Get one course

  POST                    `/api/courses`                      Create a course

  PUT                     `/api/courses/:id`                  Update a course

  DELETE                  `/api/courses/:id`                  Delete a course if no
                                                              students are assigned

  GET                     `/api/courses/:courseId/students`   Get students in a
                                                              course
  -----------------------------------------------------------------------------------

#### Students

  Method   Endpoint              Purpose
  -------- --------------------- ------------------------------------------
  GET      `/api/students`       Get all students with course information
  GET      `/api/students/:id`   Get one student with course information
  POST     `/api/students`       Register a student with a course
  PUT      `/api/students/:id`   Update student details and/or course
  DELETE   `/api/students/:id`   Delete a student

### 7.2 Suggested response format

Success:

``` json
{
  "success": true,
  "message": "Student created successfully",
  "data": {
    "student_id": 4,
    "first_name": "Meera",
    "last_name": "Kulkarni",
    "email": "meera@example.com",
    "course_id": 2,
    "course_name": "Data Science"
  }
}
```

Error:

``` json
{
  "success": false,
  "message": "Selected course does not exist"
}
```

Use one consistent response shape across endpoints.

------------------------------------------------------------------------

## 8. Implement the course APIs

### 8.1 Course routes

`src/routes/course.routes.js`

``` js
const express = require("express");
const router = express.Router();

const courseController = require("../controllers/course.controller");

router.get("/", courseController.getAllCourses);
router.get("/:id/students", courseController.getStudentsByCourse);
router.get("/:id", courseController.getCourseById);
router.post("/", courseController.createCourse);
router.put("/:id", courseController.updateCourse);
router.delete("/:id", courseController.deleteCourse);

module.exports = router;
```

The order of routes matters when route patterns could overlap. The more
specific `/:id/students` route is declared before `/:id`.

### 8.2 Course controller

`src/controllers/course.controller.js`

``` js
const pool = require("../config/db");

exports.getAllCourses = async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT course_id, course_name, course_code,
              course_duration, created_at, updated_at
       FROM courses
       ORDER BY course_id`
    );

    res.json({ success: true, data: result.rows });
  } catch (error) {
    next(error);
  }
};

exports.getCourseById = async (req, res, next) => {
  try {
    const result = await pool.query(
      "SELECT * FROM courses WHERE course_id = $1",
      [req.params.id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Course not found"
      });
    }

    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    next(error);
  }
};

exports.createCourse = async (req, res, next) => {
  try {
    const { course_name, course_code, course_duration } = req.body;

    if (
      typeof course_name !== "string" || !course_name.trim() ||
      typeof course_code !== "string" || !course_code.trim() ||
      !Number.isInteger(Number(course_duration)) ||
      Number(course_duration) <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid course name, code, and positive duration are required"
      });
    }

    const result = await pool.query(
      `INSERT INTO courses (course_name, course_code, course_duration)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [course_name.trim(), course_code.trim().toUpperCase(), Number(course_duration)]
    );

    res.status(201).json({
      success: true,
      message: "Course created successfully",
      data: result.rows[0]
    });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "Course code already exists"
      });
    }
    next(error);
  }
};

exports.updateCourse = async (req, res, next) => {
  try {
    const { course_name, course_code, course_duration } = req.body;

    if (
      typeof course_name !== "string" || !course_name.trim() ||
      typeof course_code !== "string" || !course_code.trim() ||
      !Number.isInteger(Number(course_duration)) ||
      Number(course_duration) <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid course name, code, and positive duration are required"
      });
    }

    const result = await pool.query(
      `UPDATE courses
       SET course_name = $1,
           course_code = $2,
           course_duration = $3,
           updated_at = CURRENT_TIMESTAMP
       WHERE course_id = $4
       RETURNING *`,
      [
        course_name.trim(),
        course_code.trim().toUpperCase(),
        Number(course_duration),
        req.params.id
      ]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Course not found"
      });
    }

    res.json({
      success: true,
      message: "Course updated successfully",
      data: result.rows[0]
    });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "Course code already exists"
      });
    }
    next(error);
  }
};

exports.deleteCourse = async (req, res, next) => {
  try {
    const result = await pool.query(
      "DELETE FROM courses WHERE course_id = $1 RETURNING course_id",
      [req.params.id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Course not found"
      });
    }

    res.json({
      success: true,
      message: "Course deleted successfully"
    });
  } catch (error) {
    if (error.code === "23503") {
      return res.status(409).json({
        success: false,
        message: "Cannot delete this course because students are assigned to it"
      });
    }
    next(error);
  }
};

exports.getStudentsByCourse = async (req, res, next) => {
  try {
    const courseId = req.params.id;

    const course = await pool.query(
      "SELECT course_id, course_name, course_code FROM courses WHERE course_id = $1",
      [courseId]
    );

    if (course.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Course not found"
      });
    }

    const students = await pool.query(
      `SELECT student_id, first_name, last_name, email, phone, course_id
       FROM students
       WHERE course_id = $1
       ORDER BY student_id`,
      [courseId]
    );

    res.json({
      success: true,
      data: {
        course: course.rows[0],
        students: students.rows
      }
    });
  } catch (error) {
    next(error);
  }
};
```

For a production-quality implementation, validate route IDs as positive
integers before querying. Also consider normalizing course codes and
emails consistently.

------------------------------------------------------------------------

## 9. Implement the student APIs

### 9.1 Student routes

`src/routes/student.routes.js`

``` js
const express = require("express");
const router = express.Router();

const studentController = require("../controllers/student.controller");

router.get("/", studentController.getAllStudents);
router.get("/:id", studentController.getStudentById);
router.post("/", studentController.createStudent);
router.put("/:id", studentController.updateStudent);
router.delete("/:id", studentController.deleteStudent);

module.exports = router;
```

### 9.2 Create student controller

`src/controllers/student.controller.js`

``` js
const pool = require("../config/db");

const studentWithCourseQuery = `
  SELECT
    s.student_id,
    s.first_name,
    s.last_name,
    s.email,
    s.phone,
    s.course_id,
    s.created_at,
    s.updated_at,
    c.course_name,
    c.course_code,
    c.course_duration
  FROM students s
  INNER JOIN courses c ON c.course_id = s.course_id
`;

function validateStudent(body) {
  const {
    first_name,
    last_name,
    email,
    course_id
  } = body;

  if (
    typeof first_name !== "string" || !first_name.trim() ||
    typeof last_name !== "string" || !last_name.trim() ||
    typeof email !== "string" ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    !Number.isInteger(Number(course_id)) ||
    Number(course_id) <= 0
  ) {
    return "Valid first name, last name, email, and course are required";
  }

  return null;
}

exports.getAllStudents = async (req, res, next) => {
  try {
    const result = await pool.query(
      `${studentWithCourseQuery} ORDER BY s.student_id`
    );

    res.json({ success: true, data: result.rows });
  } catch (error) {
    next(error);
  }
};

exports.getStudentById = async (req, res, next) => {
  try {
    const result = await pool.query(
      `${studentWithCourseQuery} WHERE s.student_id = $1`,
      [req.params.id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Student not found"
      });
    }

    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    next(error);
  }
};

exports.createStudent = async (req, res, next) => {
  const validationError = validateStudent(req.body);

  if (validationError) {
    return res.status(400).json({
      success: false,
      message: validationError
    });
  }

  const {
    first_name,
    last_name,
    email,
    phone,
    course_id
  } = req.body;

  try {
    const course = await pool.query(
      "SELECT course_id FROM courses WHERE course_id = $1",
      [course_id]
    );

    if (course.rowCount === 0) {
      return res.status(400).json({
        success: false,
        message: "Selected course does not exist"
      });
    }

    const result = await pool.query(
      `INSERT INTO students
       (first_name, last_name, email, phone, course_id)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING student_id`,
      [
        first_name.trim(),
        last_name.trim(),
        email.trim().toLowerCase(),
        phone || null,
        Number(course_id)
      ]
    );

    const created = await pool.query(
      `${studentWithCourseQuery} WHERE s.student_id = $1`,
      [result.rows[0].student_id]
    );

    res.status(201).json({
      success: true,
      message: "Student registered successfully",
      data: created.rows[0]
    });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "A student with this email already exists"
      });
    }
    if (error.code === "23503") {
      return res.status(400).json({
        success: false,
        message: "Selected course does not exist"
      });
    }
    next(error);
  }
};

exports.updateStudent = async (req, res, next) => {
  const validationError = validateStudent(req.body);

  if (validationError) {
    return res.status(400).json({
      success: false,
      message: validationError
    });
  }

  const {
    first_name,
    last_name,
    email,
    phone,
    course_id
  } = req.body;

  try {
    const result = await pool.query(
      `UPDATE students
       SET first_name = $1,
           last_name = $2,
           email = $3,
           phone = $4,
           course_id = $5,
           updated_at = CURRENT_TIMESTAMP
       WHERE student_id = $6
       RETURNING student_id`,
      [
        first_name.trim(),
        last_name.trim(),
        email.trim().toLowerCase(),
        phone || null,
        Number(course_id),
        req.params.id
      ]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Student not found"
      });
    }

    const updated = await pool.query(
      `${studentWithCourseQuery} WHERE s.student_id = $1`,
      [req.params.id]
    );

    res.json({
      success: true,
      message: "Student updated successfully",
      data: updated.rows[0]
    });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "A student with this email already exists"
      });
    }
    if (error.code === "23503") {
      return res.status(400).json({
        success: false,
        message: "Selected course does not exist"
      });
    }
    next(error);
  }
};

exports.deleteStudent = async (req, res, next) => {
  try {
    const result = await pool.query(
      "DELETE FROM students WHERE student_id = $1 RETURNING student_id",
      [req.params.id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Student not found"
      });
    }

    res.json({
      success: true,
      message: "Student deleted successfully"
    });
  } catch (error) {
    next(error);
  }
};
```

**Implementation note:** This controller is a learning-oriented
baseline. The create operation checks the course before insertion, and
the foreign key remains the final safeguard against a concurrent
deletion. The update operation relies on the foreign key for course
validity. For stricter consistency, wrap multi-query operations in a
database transaction and use a shared validation/schema library.
Validate IDs and field lengths on every endpoint.

------------------------------------------------------------------------

## 10. API validation and error handling

Use these rules on the backend, even if the React form already checks
them.

### Student validation

-   `first_name`: required, non-empty string, maximum 80 characters.
-   `last_name`: required, non-empty string, maximum 80 characters.
-   `email`: required, valid email format, maximum 255 characters,
    unique.
-   `phone`: optional string, maximum 20 characters.
-   `course_id`: required positive integer referring to an existing
    course.

### Course validation

-   `course_name`: required, non-empty string, maximum 150 characters.
-   `course_code`: required, non-empty string, maximum 30 characters,
    unique.
-   `course_duration`: positive integer in months.

### HTTP status codes

  -----------------------------------------------------------------------
  Status                  Meaning                 Example
  ----------------------- ----------------------- -----------------------
  200                     Successful              Student list returned
                          read/update/delete      

  201                     Resource created        Student registered

  400                     Invalid request         Missing name or invalid
                                                  course ID

  404                     Resource not found      Student ID does not
                                                  exist

  409                     Conflict                Duplicate email or
                                                  course code; course
                                                  still has students

  500                     Unexpected server error Unhandled
                                                  backend/database
                                                  failure
  -----------------------------------------------------------------------

Do not return raw SQL errors, stack traces, passwords, or database
configuration to the frontend. Log diagnostic details on the server and
return a safe message.

------------------------------------------------------------------------

## 11. Frontend development --- React

### 11.1 Install frontend dependencies

``` bash
cd ../frontend
npm install
npm install axios react-router-dom
```

Set up Tailwind CSS using the installation instructions for the Tailwind
version selected for the project. Tailwind's setup differs between major
versions, so follow the matching official Vite instructions rather than
mixing configuration from different versions.

### 11.2 Configure the API base URL

Create `frontend/.env`:

``` env
VITE_API_URL=http://localhost:5000/api
```

Restart the Vite development server after changing environment
variables.

`src/api/axios.js`

``` js
import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: {
    "Content-Type": "application/json"
  }
});

export default api;
```

### 11.3 Create student API functions

`src/api/students.api.js`

``` js
import api from "./axios";

export const getStudents = () =>
  api.get("/students");

export const getStudent = (id) =>
  api.get(`/students/${id}`);

export const createStudent = (student) =>
  api.post("/students", student);

export const updateStudent = (id, student) =>
  api.put(`/students/${id}`, student);

export const deleteStudent = (id) =>
  api.delete(`/students/${id}`);
```

### 11.4 Create course API functions

`src/api/courses.api.js`

``` js
import api from "./axios";

export const getCourses = () =>
  api.get("/courses");

export const createCourse = (course) =>
  api.post("/courses", course);

export const updateCourse = (id, course) =>
  api.put(`/courses/${id}`, course);

export const deleteCourse = (id) =>
  api.delete(`/courses/${id}`);

export const getStudentsByCourse = (id) =>
  api.get(`/courses/${id}/students`);
```

### 11.5 Pages and UI responsibilities

#### Dashboard

Show a quick overview:

-   Total students.
-   Total courses.
-   Recently added students.
-   A shortcut to register a student or add a course.

The counts can be calculated from the fetched lists for this small
assignment. A separate statistics endpoint is optional.

#### Students page

Include:

-   A student table.
-   Student name, email, phone, and course.
-   Add Student button.
-   Edit action.
-   Delete action with confirmation.
-   Optional search by name/email.
-   Optional course filter.

#### Courses page

Include:

-   Course list.
-   Course name, code, and duration.
-   Add Course form.
-   Edit and delete actions.
-   View Students action for a selected course.

### 11.6 Student form fields

The form should contain:

  Field        UI control
  ------------ --------------------------------------------
  First name   Text input
  Last name    Text input
  Email        Email input
  Phone        Text input
  Course       Dropdown populated from `GET /api/courses`

Do not hardcode course options. Load them from PostgreSQL through the
API.

### 11.7 Student form flow

For both create and edit modes:

1.  Fetch courses when the form opens.
2.  If editing, fetch or use the selected student's existing details.
3.  Populate the form fields.
4.  Show the current course as the selected dropdown option.
5.  Validate required fields.
6.  Submit to the correct API endpoint.
7.  Disable the submit button while the request is running.
8.  Display backend validation errors near the form.
9.  On success, close the form and refresh the student list.

Example payload:

``` json
{
  "first_name": "Meera",
  "last_name": "Kulkarni",
  "email": "meera@example.com",
  "phone": "9876543210",
  "course_id": 2
}
```

### 11.8 Student list flow

1.  When the Students page loads, call `GET /api/students`.
2.  Show a loading indicator while waiting.
3.  Render the returned rows in a table.
4.  Display an empty state if no students exist.
5.  On edit, open the form with the selected row's values.
6.  On delete, ask for confirmation.
7.  Call the delete API and refresh the list.
8.  Show an error message if the API request fails.

### 11.9 Course page flow

1.  Load `GET /api/courses`.
2.  Display course records.
3.  Submit the Add Course form to `POST /api/courses`.
4.  Edit a course using `PUT /api/courses/:id`.
5.  Delete using `DELETE /api/courses/:id`.
6.  If deletion returns a conflict because students are assigned, show
    the backend message.
7.  Allow the administrator to open the students enrolled in a course.

### 11.10 Routing

A simple route structure:

  Path                      Page
  ------------------------- -----------------------------
  `/`                       Dashboard
  `/students`               Student management
  `/courses`                Course management
  `/courses/:id/students`   Students in selected course

Use React Router to navigate between these pages.

------------------------------------------------------------------------

## 12. End-to-end feature flows

### Flow A --- Add a course

``` text
Administrator
    ↓
Open Courses page
    ↓
Fill course name, code, duration
    ↓
React validates form
    ↓
POST /api/courses
    ↓
Express validates request
    ↓
PostgreSQL INSERT
    ↓
201 response
    ↓
Refresh course list
```

### Flow B --- Register a student with a course

``` text
Administrator
    ↓
Open Add Student form
    ↓
React requests GET /api/courses
    ↓
Display courses in dropdown
    ↓
Enter student details + select course
    ↓
POST /api/students
    ↓
Express validates fields
    ↓
Check selected course
    ↓
PostgreSQL INSERT with course_id
    ↓
Foreign key enforces valid relationship
    ↓
Return student + course details
    ↓
Refresh Students table
```

### Flow C --- Retrieve all students with course details

``` text
Open Students page
    ↓
GET /api/students
    ↓
Express executes SELECT with INNER JOIN
    ↓
PostgreSQL returns student + course columns
    ↓
Express returns JSON
    ↓
React renders table
```

### Flow D --- Retrieve students in a course

``` text
Open a course
    ↓
GET /api/courses/:courseId/students
    ↓
Check that course exists
    ↓
SELECT students WHERE course_id = selected ID
    ↓
Return course + enrolled students
    ↓
Render filtered student list
```

### Flow E --- Update a student and reassign course

``` text
Click Edit on a student
    ↓
Open pre-filled form
    ↓
Change student details and/or course
    ↓
PUT /api/students/:id
    ↓
Validate request
    ↓
PostgreSQL UPDATE
    ↓
Foreign key validates new course
    ↓
Return updated student + course details
    ↓
Refresh table
```

### Flow F --- Delete a student

``` text
Click Delete
    ↓
Show confirmation dialog
    ↓
DELETE /api/students/:id
    ↓
PostgreSQL deletes student row
    ↓
Return success response
    ↓
Refresh student list
```

------------------------------------------------------------------------

## 13. Testing plan

Test the backend independently before connecting the React frontend.

### 13.1 Test database setup

-   [ ] Database exists.
-   [ ] `courses` table exists.
-   [ ] `students` table exists.
-   [ ] Primary keys are generated automatically.
-   [ ] Course code is unique.
-   [ ] Student email is unique.
-   [ ] Student course foreign key works.
-   [ ] Course deletion is restricted when students are assigned.

### 13.2 Test APIs with Postman or Bruno

  Test                     Request                         Expected result
  ------------------------ ------------------------------- -----------------------
  Health check             `GET /api/health`               200
  List courses             `GET /api/courses`              200
  Create course            `POST /api/courses`             201
  Duplicate course code    `POST /api/courses`             409
  List students            `GET /api/students`             200 with course data
  Create student           `POST /api/students`            201
  Invalid course ID        `POST /api/students`            400
  Duplicate email          `POST /api/students`            409
  Get one student          `GET /api/students/1`           200, or 404 if absent
  Students in course       `GET /api/courses/1/students`   200
  Update student           `PUT /api/students/1`           200
  Reassign course          `PUT /api/students/1`           200 with new course
  Delete student           `DELETE /api/students/1`        200
  Delete missing student   `DELETE /api/students/99999`    404
  Delete occupied course   `DELETE /api/courses/1`         409

Use IDs that actually exist in your test database. The sample IDs above
are illustrative.

### 13.3 Test frontend behavior

-   [ ] Course dropdown loads from API.
-   [ ] Empty required fields are rejected.
-   [ ] Invalid email is rejected.
-   [ ] Student can be registered with a valid course.
-   [ ] Student list displays course name and code.
-   [ ] Edit form is pre-filled.
-   [ ] Course reassignment updates the table.
-   [ ] Delete requires confirmation.
-   [ ] Duplicate email error is visible.
-   [ ] Deleting a course with assigned students shows a useful message.
-   [ ] Loading, empty, success, and error states are handled.
-   [ ] Layout works on desktop and mobile.

### 13.4 Important SQL checks

``` sql
-- Verify all student-course relationships
SELECT s.student_id, s.first_name, s.email,
       c.course_name, c.course_code
FROM students s
JOIN courses c ON c.course_id = s.course_id;

-- Count students per course, including courses with zero students
SELECT c.course_id, c.course_name, COUNT(s.student_id) AS student_count
FROM courses c
LEFT JOIN students s ON s.course_id = c.course_id
GROUP BY c.course_id, c.course_name
ORDER BY c.course_id;

-- Find duplicate emails (should return no rows)
SELECT email, COUNT(*)
FROM students
GROUP BY email
HAVING COUNT(*) > 1;
```

------------------------------------------------------------------------

## 14. Optional: PostgreSQL stored procedures/functions

The assignment labels stored procedures as optional. First complete and
test the normal Express + SQL implementation. Add database functions
only if time permits or if you want to demonstrate this SQL capability.

PostgreSQL supports functions and procedures. A function can return a
value or row and can be called with `SELECT`; a procedure is invoked
with `CALL`.

Example function to insert a student:

``` sql
CREATE OR REPLACE FUNCTION register_student(
    p_first_name VARCHAR,
    p_last_name VARCHAR,
    p_email VARCHAR,
    p_phone VARCHAR,
    p_course_id INTEGER
)
RETURNS INTEGER
LANGUAGE plpgsql
AS $$
DECLARE
    new_student_id INTEGER;
BEGIN
    INSERT INTO students (
        first_name,
        last_name,
        email,
        phone,
        course_id
    )
    VALUES (
        p_first_name,
        p_last_name,
        p_email,
        p_phone,
        p_course_id
    )
    RETURNING student_id INTO new_student_id;

    RETURN new_student_id;
END;
$$;
```

Call it:

``` sql
SELECT register_student(
    'Meera',
    'Kulkarni',
    'meera@example.com',
    '9876543210',
    2
);
```

The foreign key and unique constraints still apply. If you use a
database function, call it from the backend with parameterized SQL. Do
not duplicate business rules in multiple places without a reason.

------------------------------------------------------------------------

## 15. Security and quality checklist

Even for a small assignment:

-   Use parameterized SQL for every query containing user input.
-   Keep database credentials in environment variables.
-   Add `.env` to `.gitignore`.
-   Validate all input on the server.
-   Use database constraints for uniqueness and referential integrity.
-   Restrict CORS to the frontend origin during development.
-   Do not expose stack traces or SQL details to the client.
-   Validate route IDs before database access.
-   Handle asynchronous errors consistently.
-   Use transactions for operations involving multiple dependent SQL
    statements.
-   Avoid logging sensitive personal data unnecessarily.
-   Use a confirmation step before destructive actions.

------------------------------------------------------------------------

## 16. Suggested development order

Follow this sequence to avoid building the frontend before the API and
database are ready.

### Phase 1 --- Database

-   [ ] Install and verify PostgreSQL.
-   [ ] Create `student_course_db`.
-   [ ] Create `courses`.
-   [ ] Create `students` with the foreign key.
-   [ ] Add indexes and constraints.
-   [ ] Insert sample records.
-   [ ] Verify JOIN and course-filter queries.

**Completion condition:** SQL queries work correctly in pgAdmin or
`psql`.

### Phase 2 --- Backend foundation

-   [ ] Initialize Node project.
-   [ ] Install Express, pg, dotenv, cors, and Nodemon.
-   [ ] Configure environment variables.
-   [ ] Create the database pool.
-   [ ] Create Express app and server.
-   [ ] Verify database connectivity.
-   [ ] Test health endpoint.

**Completion condition:** Express starts and successfully connects to
PostgreSQL.

### Phase 3 --- Course APIs

-   [ ] List courses.
-   [ ] Get one course.
-   [ ] Create course.
-   [ ] Update course.
-   [ ] Delete course with referential-integrity handling.
-   [ ] List students by course.
-   [ ] Test all course endpoints.

**Completion condition:** Course operations work in Postman or Bruno.

### Phase 4 --- Student APIs

-   [ ] List students with an INNER JOIN.
-   [ ] Get one student with course information.
-   [ ] Create student with course validation.
-   [ ] Update student and support course reassignment.
-   [ ] Delete student.
-   [ ] Handle duplicate email and invalid course.
-   [ ] Test all student endpoints.

**Completion condition:** All assignment backend requirements work
without React.

### Phase 5 --- React foundation

-   [ ] Create Vite React project.
-   [ ] Install Axios and React Router.
-   [ ] Configure API base URL.
-   [ ] Create navigation and page structure.
-   [ ] Build reusable form and table components.

**Completion condition:** React runs and can call the backend health
endpoint.

### Phase 6 --- Frontend features

-   [ ] Build Courses page.
-   [ ] Build Add/Edit Course forms.
-   [ ] Build Students page.
-   [ ] Load courses into student form dropdown.
-   [ ] Build Add/Edit Student forms.
-   [ ] Implement student deletion confirmation.
-   [ ] Implement course-specific student listing.
-   [ ] Add loading, empty, success, and error states.
-   [ ] Make the UI responsive.

**Completion condition:** Every required operation can be performed
through the UI.

### Phase 7 --- Final verification

-   [ ] Run all API tests.
-   [ ] Run frontend feature tests.
-   [ ] Verify database relationships.
-   [ ] Test invalid and duplicate inputs.
-   [ ] Test course deletion restrictions.
-   [ ] Check browser console and backend logs.
-   [ ] Write README with setup and run instructions.
-   [ ] Capture screenshots for submission.
-   [ ] Optionally add stored procedures/functions.

------------------------------------------------------------------------

## 17. Running the complete project

Use two terminals.

### Terminal 1 --- Backend

``` bash
cd student-course-management/backend
npm install
npm run dev
```

Expected backend address:

``` text
http://localhost:5000
```

### Terminal 2 --- Frontend

``` bash
cd student-course-management/frontend
npm install
npm run dev
```

Vite will print the frontend URL, commonly:

``` text
http://localhost:5173
```

Make sure PostgreSQL is running and the backend `.env` values match your
local database configuration.

------------------------------------------------------------------------

## 18. Final acceptance checklist

The project is ready for submission when all of the following are true:

-   [ ] A course can be created with a unique course code.
-   [ ] Course duration is a positive integer with a documented unit.
-   [ ] A student can be registered with an existing course.
-   [ ] A nonexistent course cannot be assigned.
-   [ ] Duplicate student email is rejected.
-   [ ] All students are returned with their course details.
-   [ ] Students enrolled in a specific course can be retrieved.
-   [ ] Student details can be updated.
-   [ ] A student can be reassigned to another existing course.
-   [ ] A student can be deleted.
-   [ ] A course with assigned students cannot be deleted accidentally.
-   [ ] React displays useful success and error messages.
-   [ ] PostgreSQL constraints protect the data even if requests bypass
    the UI.
-   [ ] The README explains installation, database setup, environment
    variables, and startup commands.

------------------------------------------------------------------------

## 19. What to include in the README / project demonstration

Your final README should contain:

1.  Project title and objective.
2.  Technology stack.
3.  Features implemented.
4.  Database relationship diagram.
5.  Installation prerequisites.
6.  PostgreSQL database and schema setup steps.
7.  Backend environment variable setup.
8.  Backend and frontend run commands.
9.  API endpoint table.
10. Sample request payloads.
11. Screenshots of Courses, Students, Add Student, Edit Student, and
    course-specific student listing.
12. Known limitations and future improvements.

### Suggested demonstration sequence

1.  Show the course list.
2.  Create a new course.
3.  Register a student and assign that course.
4.  Show the student list with the course name.
5.  Open the course and show its enrolled students.
6.  Edit the student and reassign them to another course.
7.  Demonstrate that an invalid course ID is rejected.
8.  Demonstrate duplicate email validation.
9.  Delete a student.
10. Show the database tables and foreign-key relationship.

This sequence demonstrates the database design, backend logic, and
frontend integration in a clear order.

------------------------------------------------------------------------

## 20. Further improvements (not required by the assignment)

Only after the required functionality is complete, consider:

-   Pagination for large student lists.
-   Search and sorting.
-   Server-side filtering by course.
-   Request validation using Zod or Joi.
-   Automated API tests using Jest/Vitest and Supertest.
-   Database migrations using a migration tool.
-   Admin authentication and authorization.
-   A many-to-many enrollment model if students must take multiple
    courses.

**Important distinction:** A many-to-many model would require a separate
enrollment table and would change the assignment's stated single
`course_id` relationship. Do not introduce it unless the requirements
change.

------------------------------------------------------------------------

## Completion goal

Deliver a working full-stack Student and Course Management System in
which React provides the interface, Express exposes REST APIs, Node.js
runs the server, and PostgreSQL stores and enforces the student-course
relationship.

Build and verify the database first, then the API, then the React
interface. This order makes errors easier to isolate and ensures that
the core backend assignment is complete even before the frontend is
connected.

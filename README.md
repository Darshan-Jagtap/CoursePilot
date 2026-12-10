# CoursePilot — Student and Course Management System

**CoursePilot** is a full-stack **Student & Course Management Platform** built with **React 19, Vite, Tailwind CSS v4, Node.js, Express 5, and PostgreSQL (Supabase)**.  
Designed to demonstrate relational database modeling, foreign-key integrity, PL/pgSQL stored functions, atomic transaction management, Zod server-side validation, JWT Role-Based Access Control (Admin & Student), Swagger/OpenAPI documentation, and a responsive SaaS UI.

---

## 1. Technology Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Frontend** | React 19 + Vite + React Router | Single-page application & role-guarded routing |
| **Styling** | Tailwind CSS v4 + Lucide Icons | Responsive academic UI/UX |
| **HTTP Client** | Axios | API communication with JWT bearer interceptor |
| **Backend** | Node.js + Express 5 | RESTful API, middleware, CORS, Helmet, Morgan |
| **Validation** | Zod | Strict runtime payload & route parameter validation |
| **Auth / RBAC** | `jsonwebtoken` + `bcryptjs` | JWT authentication with `admin` and `student` roles |
| **Database** | PostgreSQL 17 (Supabase) + `pg` | Relational storage, constraints, stored functions, transactions |
| **API Docs** | `swagger-ui-express` | Interactive OpenAPI 3.0 docs at `/api/docs` |

---

## 2. Implemented Features

- **Course Management (`Admin`)**: Create, update, list (with live student enrollment counts), search, and safely delete courses (`ON DELETE RESTRICT` blocks deleting courses that still have assigned students).
- **Student Management (`Admin`)**: Register students assigned to existing courses, view all students joined with course info (`INNER JOIN`), filter by course or search by name/email, reassign students to new courses, and delete students with configurable policy (`safe` vs `?mode=restrict`).
- **Course Roster View (`Admin`)**: Inspect all students enrolled in a selected course (`/courses/:id/students`) and enroll directly into that course.
- **Role-Based Access Control (`Admin` & `Student`)**:
  - **Admin**: Full access to Dashboard analytics, Courses CRUD, Students CRUD, and Course Rosters.
  - **Student**: Scoped read-only access to their own student profile and assigned course details (`/my-enrollment`), plus public Course Catalog browsing.
- **PostgreSQL Stored Functions & Transactions**:
  - `register_student(...)`
  - `update_student_with_course(...)`
  - `delete_student_with_policy(...)`
  - All multi-step writes run inside `BEGIN` / `COMMIT` / `ROLLBACK` transactions.

---

## 3. Database Relationship Diagram

```mermaid
erDiagram
    COURSES ||--o{ STUDENTS : "has enrolled"
    STUDENTS ||--o| USERS : "optional login"

    COURSES {
        int course_id PK
        varchar course_name
        varchar course_code UK
        int course_duration "in months (> 0)"
        text description
        timestamptz created_at
        timestamptz updated_at
    }

    STUDENTS {
        int student_id PK
        varchar first_name
        varchar last_name
        varchar email UK
        varchar phone
        int course_id FK
        timestamptz created_at
        timestamptz updated_at
    }

    USERS {
        int user_id PK
        varchar full_name
        varchar email UK
        varchar password_hash
        varchar role "admin | student"
        int student_id FK
    }
```

---

## 4. Prerequisites & Setup

- **Node.js** `v20+` (tested on `v24.12.0`) and **npm**
- **PostgreSQL 15+** (local PostgreSQL or cloud **Supabase** PostgreSQL)

### 4.1 Configure Backend Environment (`Backend/.env`)

Copy `Backend/.env.example` to `Backend/.env` and fill in your Supabase (Session Pooler, port `5432`) or local PostgreSQL credentials:

```env
PORT=5000
CLIENT_URL=http://localhost:5173
JWT_SECRET=replace_with_a_long_random_secret

DB_HOST=aws-0-ap-south-1.pooler.supabase.com
DB_PORT=5432
DB_NAME=postgres
DB_USER=postgres.your_project_ref
DB_PASSWORD=your_database_password
DB_SSL=true
```

> **Note on Special Characters:** Passing `DB_HOST`, `DB_USER`, and `DB_PASSWORD` separately avoids URL percent-encoding issues when passwords contain `@`, `&`, `,`, or `%`.

### 4.2 Initialize Database Schema, Stored Procedures & Seed Data

From `Backend/`:

```bash
npm install
npm run db:init
```

This idempotently executes:
1. [`Backend/sql/schema.sql`](Backend/sql/schema.sql) — tables, foreign keys, `CHECK` constraints, indexes, and `updated_at` triggers.
2. [`Backend/sql/procedures.sql`](Backend/sql/procedures.sql) — PL/pgSQL stored functions (`register_student`, `update_student_with_course`, `delete_student_with_policy`).
3. [`Backend/sql/seed.sql`](Backend/sql/seed.sql) — sample courses, students, and demo RBAC accounts.

### 4.3 Configure Frontend Environment (`Frontend/.env`)

```env
VITE_API_URL=/api
```

---

## 5. Running the Application (Monolithic Architecture)

`Frontend` builds directly into `Backend/public`, so a single Node.js/Express server serves both the React UI and the REST API on `http://localhost:5000`.

### Build Frontend & Start Monolith (`http://localhost:5000`)
```bash
cd Backend
npm run build:frontend
npm start
```

### Optional: Two-Terminal Development Mode (Hot Reload)
If you want Vite HMR while developing the UI:
```bash
# Terminal 1 — Backend API (http://localhost:5000)
cd Backend && npm run dev

# Terminal 2 — Frontend Dev Server (http://localhost:5173, proxies /api to :5000)
cd Frontend && npm run dev
```

- **Application URL:** `http://localhost:5000` (or `http://localhost:5173` in Vite dev mode)
- **Swagger Interactive API Docs:** `http://localhost:5000/api/docs`

### Demo Login Credentials
| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@coursepilot.edu` | `Admin@123` |
| **Student** | `aarav@example.com` | `Student@123` |

*(1-click demo buttons are also available on the `/login` screen.)*

---

## 6. REST API Endpoints

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Verify Express & PostgreSQL connectivity |
| `POST` | `/api/auth/login` | Public | Authenticate Admin or Student (returns JWT) |
| `POST` | `/api/auth/register` | Public | Student self-registration with course assignment |
| `GET` | `/api/auth/me` | Auth | Current user profile & linked student enrollment |
| `GET` | `/api/dashboard/stats` | Admin | KPI totals, course breakdown, recent students |
| `GET` | `/api/courses` | Public | List all courses with enrolled student counts |
| `GET` | `/api/courses/:id` | Auth | Get one course by ID |
| `GET` | `/api/courses/:id/students` | Admin | List all students enrolled in a course |
| `POST` | `/api/courses` | Admin | Create a new course |
| `PUT` | `/api/courses/:id` | Admin | Update course details |
| `DELETE` | `/api/courses/:id` | Admin | Delete course (`409` if students are assigned) |
| `GET` | `/api/students` | Auth | Admin: all students (`JOIN courses`); Student: own row |
| `GET` | `/api/students/:id` | Auth | Admin or self: student with course details |
| `POST` | `/api/students` | Admin | Register student (validates course via stored function) |
| `PUT` | `/api/students/:id` | Admin | Update student & reassign course |
| `DELETE` | `/api/students/:id` | Admin | Delete student (supports `?mode=restrict`) |

### Sample Payloads

**Create Course (`POST /api/courses`)**
```json
{
  "course_name": "Cloud Architecture",
  "course_code": "CA201",
  "course_duration": 18,
  "description": "Distributed systems, containers, and cloud infrastructure."
}
```

**Register Student (`POST /api/students`)**
```json
{
  "first_name": "Meera",
  "last_name": "Kulkarni",
  "email": "meera@example.com",
  "phone": "9876543210",
  "course_id": 2
}
```

---

## 7. Automated API Verification

Run the integration test suite in `Backend/` (executes real HTTP requests against the Express app and Supabase PostgreSQL):

```bash
cd Backend
npm test
```

Import [`Docs/postman_collection.json`](Docs/postman_collection.json) into Postman or Bruno for manual API testing.

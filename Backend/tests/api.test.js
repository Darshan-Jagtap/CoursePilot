const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");

require("dotenv").config();
const app = require("../src/app");
const { pool } = require("../src/config/db");

let server;
let baseUrl;
let adminToken;
let studentToken;
let createdCourseId;
let secondCourseId;
let createdStudentId;

async function request(path, { method = "GET", token, body } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

describe("CoursePilot REST API Integration Tests", () => {
  before(async () => {
    await new Promise((resolve) => {
      server = http.createServer(app);
      server.listen(0, "127.0.0.1", () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    // Cleanup any leftover test records
    if (createdStudentId) {
      await pool.query("DELETE FROM students WHERE student_id = $1", [createdStudentId]).catch(() => {});
    }
    if (createdCourseId) {
      await pool.query("DELETE FROM courses WHERE course_id = $1", [createdCourseId]).catch(() => {});
    }
    if (secondCourseId) {
      await pool.query("DELETE FROM courses WHERE course_id = $1", [secondCourseId]).catch(() => {});
    }
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await pool.end();
  });

  it("GET /api/health returns 200", async () => {
    const res = await request("/api/health");
    assert.equal(res.status, 200);
    assert.equal(res.data.success, true);
  });

  it("Serves monolithic frontend and SPA routes from Backend/public", async () => {
    const rootRes = await fetch(`${baseUrl}/`);
    assert.equal(rootRes.status, 200);
    const rootHtml = await rootRes.text();
    assert.match(rootHtml, /CoursePilot/);

    const spaRes = await fetch(`${baseUrl}/students`);
    assert.equal(spaRes.status, 200);
    const spaHtml = await spaRes.text();
    assert.match(spaHtml, /CoursePilot/);

    const api404 = await request("/api/unknown-endpoint");
    assert.equal(api404.status, 404);
    assert.equal(api404.data.success, false);
  });

  it("Authenticates Admin and Student roles", async () => {
    const adminRes = await request("/api/auth/login", {
      method: "POST",
      body: { email: "admin@coursepilot.edu", password: "Admin@123" },
    });
    assert.equal(adminRes.status, 200);
    assert.equal(adminRes.data.data.user.role, "admin");
    adminToken = adminRes.data.data.token;

    const studentRes = await request("/api/auth/login", {
      method: "POST",
      body: { email: "aarav@example.com", password: "Student@123" },
    });
    assert.equal(studentRes.status, 200);
    assert.equal(studentRes.data.data.user.role, "student");
    studentToken = studentRes.data.data.token;
  });

  it("Creates courses, rejects duplicate course_code (409), and blocks student role (403)", async () => {
    const uniqueCode1 = `TST_${Date.now().toString().slice(-5)}A`;
    const uniqueCode2 = `TST_${Date.now().toString().slice(-5)}B`;

    const forbidden = await request("/api/courses", {
      method: "POST",
      token: studentToken,
      body: { course_name: "Blocked Course", course_code: uniqueCode1, course_duration: 6 },
    });
    assert.equal(forbidden.status, 403);

    const created = await request("/api/courses", {
      method: "POST",
      token: adminToken,
      body: { course_name: "Test Systems", course_code: uniqueCode1, course_duration: 18 },
    });
    assert.equal(created.status, 201);
    createdCourseId = created.data.data.course_id;

    const dup = await request("/api/courses", {
      method: "POST",
      token: adminToken,
      body: { course_name: "Duplicate", course_code: uniqueCode1, course_duration: 12 },
    });
    assert.equal(dup.status, 409);

    const created2 = await request("/api/courses", {
      method: "POST",
      token: adminToken,
      body: { course_name: "Test Target Course", course_code: uniqueCode2, course_duration: 24 },
    });
    assert.equal(created2.status, 201);
    secondCourseId = created2.data.data.course_id;
  });

  it("Registers student, validates course existence (400), and rejects duplicate email (409)", async () => {
    const invalidCourse = await request("/api/students", {
      method: "POST",
      token: adminToken,
      body: {
        first_name: "Test",
        last_name: "User",
        email: `invalid_${Date.now()}@test.com`,
        phone: "9998887776",
        course_id: 999999,
      },
    });
    assert.equal(invalidCourse.status, 400);

    const testEmail = `teststudent_${Date.now()}@example.com`;
    const created = await request("/api/students", {
      method: "POST",
      token: adminToken,
      body: {
        first_name: "Test",
        last_name: "Learner",
        email: testEmail,
        phone: "9123456789",
        course_id: createdCourseId,
      },
    });
    assert.equal(created.status, 201);
    assert.equal(created.data.data.course_id, createdCourseId);
    createdStudentId = created.data.data.student_id;

    const dupEmail = await request("/api/students", {
      method: "POST",
      token: adminToken,
      body: {
        first_name: "Dup",
        last_name: "Learner",
        email: testEmail,
        phone: "9123456789",
        course_id: createdCourseId,
      },
    });
    assert.equal(dupEmail.status, 409);
  });

  it("Enforces Student RBAC (only views own record) and fetches students in course", async () => {
    const studentList = await request("/api/students", { token: studentToken });
    assert.equal(studentList.status, 200);
    assert.equal(studentList.data.data.length, 1);
    assert.equal(studentList.data.data[0].email, "aarav@example.com");

    const forbiddenView = await request(`/api/students/${createdStudentId}`, { token: studentToken });
    assert.equal(forbiddenView.status, 403);

    const courseRoster = await request(`/api/courses/${createdCourseId}/students`, { token: adminToken });
    assert.equal(courseRoster.status, 200);
    assert.equal(courseRoster.data.data.students.length, 1);

    // Student multi-course self-enrollment (adds a second course without switching) and drop cleanup
    const enrollRes = await request("/api/students/me/enroll", {
      method: "POST",
      token: studentToken,
      body: { course_id: createdCourseId },
    });
    assert.equal(enrollRes.status, 201);
    assert.ok(enrollRes.data.data.enrolled_courses.length >= 2);

    const dupEnrollRes = await request("/api/students/me/enroll", {
      method: "POST",
      token: studentToken,
      body: { course_id: createdCourseId },
    });
    assert.equal(dupEnrollRes.status, 409);

    const dropRes = await request(`/api/students/me/enroll/${createdCourseId}`, {
      method: "DELETE",
      token: studentToken,
    });
    assert.equal(dropRes.status, 200);
  });

  it("Reassigns student course, blocks occupied course delete (409), and tests restrict vs safe student delete", async () => {
    const updated = await request(`/api/students/${createdStudentId}`, {
      method: "PUT",
      token: adminToken,
      body: {
        first_name: "Test",
        last_name: "Learner",
        email: `updated_${Date.now()}@example.com`,
        phone: "9123456789",
        course_id: secondCourseId,
      },
    });
    assert.equal(updated.status, 200);
    assert.equal(updated.data.data.course_id, secondCourseId);

    const occupiedCourseDelete = await request(`/api/courses/${secondCourseId}`, {
      method: "DELETE",
      token: adminToken,
    });
    assert.equal(occupiedCourseDelete.status, 409);

    const restrictedStudentDelete = await request(`/api/students/${createdStudentId}?mode=restrict`, {
      method: "DELETE",
      token: adminToken,
    });
    assert.equal(restrictedStudentDelete.status, 409);

    const safeStudentDelete = await request(`/api/students/${createdStudentId}`, {
      method: "DELETE",
      token: adminToken,
    });
    assert.equal(safeStudentDelete.status, 200);
    createdStudentId = null;

    const del1 = await request(`/api/courses/${createdCourseId}`, { method: "DELETE", token: adminToken });
    assert.equal(del1.status, 200);
    createdCourseId = null;

    const del2 = await request(`/api/courses/${secondCourseId}`, { method: "DELETE", token: adminToken });
    assert.equal(del2.status, 200);
    secondCourseId = null;
  });
});

const db = require("../config/db");
const { ApiError, parsePositiveIntId, parseBody } = require("../validators/common.validator");
const { courseSchema } = require("../validators/course.validator");

exports.getAllCourses = async (req, res, next) => {
  try {
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const params = [];
    let whereClause = "";

    if (search) {
      params.push(`%${search}%`);
      whereClause = "WHERE c.course_name ILIKE $1 OR c.course_code ILIKE $1";
    }

    const result = await db.query(
      `SELECT c.course_id,
              c.course_name,
              c.course_code,
              c.course_duration,
              c.description,
              c.created_at,
              c.updated_at,
              COUNT(DISTINCT e.student_id)::int AS student_count
       FROM courses c
       LEFT JOIN enrollments e ON e.course_id = c.course_id
       ${whereClause}
       GROUP BY c.course_id
       ORDER BY c.course_id ASC`,
      params
    );

    res.json({
      success: true,
      data: result.rows,
    });
  } catch (err) {
    next(err);
  }
};

exports.getCourseById = async (req, res, next) => {
  try {
    const courseId = parsePositiveIntId(req.params.id, "course ID");

    const result = await db.query(
      `SELECT c.course_id,
              c.course_name,
              c.course_code,
              c.course_duration,
              c.description,
              c.created_at,
              c.updated_at,
              COUNT(DISTINCT e.student_id)::int AS student_count
       FROM courses c
       LEFT JOIN enrollments e ON e.course_id = c.course_id
       WHERE c.course_id = $1
       GROUP BY c.course_id`,
      [courseId]
    );

    if (result.rowCount === 0) {
      throw new ApiError(404, "Course not found");
    }

    res.json({
      success: true,
      data: result.rows[0],
    });
  } catch (err) {
    next(err);
  }
};

exports.getStudentsByCourse = async (req, res, next) => {
  try {
    const courseId = parsePositiveIntId(req.params.id, "course ID");

    const courseRes = await db.query(
      `SELECT course_id, course_name, course_code, course_duration, description
       FROM courses
       WHERE course_id = $1`,
      [courseId]
    );

    if (courseRes.rowCount === 0) {
      throw new ApiError(404, "Course not found");
    }

    const studentsRes = await db.query(
      `SELECT s.student_id, s.first_name, s.last_name, s.email, s.phone,
              e.course_id, e.enrolled_at, s.created_at, s.updated_at
       FROM enrollments e
       INNER JOIN students s ON s.student_id = e.student_id
       WHERE e.course_id = $1
       ORDER BY s.student_id ASC`,
      [courseId]
    );

    res.json({
      success: true,
      data: {
        course: courseRes.rows[0],
        students: studentsRes.rows,
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.createCourse = async (req, res, next) => {
  try {
    const { course_name, course_code, course_duration, description } = parseBody(
      courseSchema,
      req.body
    );

    const result = await db.query(
      `INSERT INTO courses (course_name, course_code, course_duration, description)
       VALUES ($1, $2, $3, $4)
       RETURNING course_id, course_name, course_code, course_duration, description, created_at, updated_at`,
      [course_name, course_code, course_duration, description]
    );

    res.status(201).json({
      success: true,
      message: "Course created successfully",
      data: { ...result.rows[0], student_count: 0 },
    });
  } catch (err) {
    next(err);
  }
};

exports.updateCourse = async (req, res, next) => {
  try {
    const courseId = parsePositiveIntId(req.params.id, "course ID");
    const { course_name, course_code, course_duration, description } = parseBody(
      courseSchema,
      req.body
    );

    const result = await db.query(
      `UPDATE courses
       SET course_name = $1,
           course_code = $2,
           course_duration = $3,
           description = $4,
           updated_at = CURRENT_TIMESTAMP
       WHERE course_id = $5
       RETURNING course_id, course_name, course_code, course_duration, description, created_at, updated_at`,
      [course_name, course_code, course_duration, description, courseId]
    );

    if (result.rowCount === 0) {
      throw new ApiError(404, "Course not found");
    }

    res.json({
      success: true,
      message: "Course updated successfully",
      data: result.rows[0],
    });
  } catch (err) {
    next(err);
  }
};

exports.deleteCourse = async (req, res, next) => {
  try {
    const courseId = parsePositiveIntId(req.params.id, "course ID");

    const result = await db.query(
      "DELETE FROM courses WHERE course_id = $1 RETURNING course_id",
      [courseId]
    );

    if (result.rowCount === 0) {
      throw new ApiError(404, "Course not found");
    }

    res.json({
      success: true,
      message: "Course deleted successfully",
    });
  } catch (err) {
    if (err.code === "23503") {
      return next(
        new ApiError(
          409,
          "Cannot delete this course because students are currently assigned to it. Reassign or remove those students first."
        )
      );
    }
    next(err);
  }
};

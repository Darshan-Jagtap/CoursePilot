const db = require("../config/db");
const { ApiError, parsePositiveIntId, parseBody } = require("../validators/common.validator");
const { studentSchema } = require("../validators/student.validator");

const STUDENT_WITH_COURSES_SELECT = `
  SELECT
    s.student_id,
    s.first_name,
    s.last_name,
    s.email,
    s.phone,
    s.created_at,
    s.updated_at,
    COALESCE(
      json_agg(
        json_build_object(
          'course_id', c.course_id,
          'course_name', c.course_name,
          'course_code', c.course_code,
          'course_duration', c.course_duration
        )
        ORDER BY e.enrolled_at ASC, c.course_id ASC
      ) FILTER (WHERE c.course_id IS NOT NULL),
      '[]'::json
    ) AS enrolled_courses
  FROM students s
  LEFT JOIN enrollments e ON e.student_id = s.student_id
  LEFT JOIN courses c ON c.course_id = e.course_id
`;

function formatStudentRow(row) {
  const courses = Array.isArray(row.enrolled_courses) ? row.enrolled_courses : [];
  const primary = courses[0] || {};
  return {
    ...row,
    course_id: primary.course_id ?? null,
    course_name: primary.course_name ?? null,
    course_code: primary.course_code ?? null,
    course_duration: primary.course_duration ?? null,
    enrolled_courses: courses,
  };
}

exports.getAllStudents = async (req, res, next) => {
  try {
    if (req.user.role === "student") {
      if (!req.user.student_id) {
        return res.json({ success: true, data: [], meta: { total: 0 } });
      }
      const ownRes = await db.query(
        `${STUDENT_WITH_COURSES_SELECT}
         WHERE s.student_id = $1
         GROUP BY s.student_id`,
        [req.user.student_id]
      );
      return res.json({
        success: true,
        data: ownRes.rows.map(formatStudentRow),
        meta: { total: ownRes.rowCount },
      });
    }

    const conditions = [];
    const params = [];

    if (typeof req.query.search === "string" && req.query.search.trim()) {
      params.push(`%${req.query.search.trim()}%`);
      const idx = params.length;
      conditions.push(
        `(s.first_name ILIKE $${idx} OR s.last_name ILIKE $${idx} OR s.email ILIKE $${idx}
          OR EXISTS (
            SELECT 1 FROM enrollments es
            INNER JOIN courses cs ON cs.course_id = es.course_id
            WHERE es.student_id = s.student_id
              AND (cs.course_name ILIKE $${idx} OR cs.course_code ILIKE $${idx})
          ))`
      );
    }

    if (req.query.courseId !== undefined && req.query.courseId !== "") {
      const courseId = parsePositiveIntId(req.query.courseId, "courseId filter");
      params.push(courseId);
      conditions.push(
        `EXISTS (SELECT 1 FROM enrollments ef WHERE ef.student_id = s.student_id AND ef.course_id = $${params.length})`
      );
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const result = await db.query(
      `${STUDENT_WITH_COURSES_SELECT}
       ${whereClause}
       GROUP BY s.student_id
       ORDER BY s.student_id ASC`,
      params
    );

    res.json({
      success: true,
      data: result.rows.map(formatStudentRow),
      meta: { total: result.rowCount },
    });
  } catch (err) {
    next(err);
  }
};

exports.getStudentById = async (req, res, next) => {
  try {
    const studentId = parsePositiveIntId(req.params.id, "student ID");

    if (req.user.role === "student" && req.user.student_id !== studentId) {
      throw new ApiError(403, "Students can only view their own enrollment record");
    }

    const result = await db.query(
      `${STUDENT_WITH_COURSES_SELECT}
       WHERE s.student_id = $1
       GROUP BY s.student_id`,
      [studentId]
    );

    if (result.rowCount === 0) {
      throw new ApiError(404, "Student not found");
    }

    res.json({
      success: true,
      data: formatStudentRow(result.rows[0]),
    });
  } catch (err) {
    next(err);
  }
};

async function verifyCoursesExist(client, courseIds) {
  const res = await client.query(
    "SELECT course_id FROM courses WHERE course_id = ANY($1::int[])",
    [courseIds]
  );
  if (res.rowCount !== courseIds.length) {
    throw new ApiError(400, "Selected course does not exist");
  }
}

exports.createStudent = async (req, res, next) => {
  try {
    const { first_name, last_name, email, phone, course_id, course_ids } = parseBody(
      studentSchema,
      req.body
    );

    const createdStudent = await db.withTransaction(async (client) => {
      await verifyCoursesExist(client, course_ids);

      const fnRes = await client.query(
        "SELECT register_student($1, $2, $3, $4, $5) AS student_id",
        [first_name, last_name, email, phone, course_id]
      );
      const newId = fnRes.rows[0].student_id;

      for (const cid of course_ids.slice(1)) {
        await client.query(
          `INSERT INTO enrollments (student_id, course_id)
           VALUES ($1, $2)
           ON CONFLICT (student_id, course_id) DO NOTHING`,
          [newId, cid]
        );
      }

      const joinedRes = await client.query(
        `${STUDENT_WITH_COURSES_SELECT}
         WHERE s.student_id = $1
         GROUP BY s.student_id`,
        [newId]
      );
      return formatStudentRow(joinedRes.rows[0]);
    });

    res.status(201).json({
      success: true,
      message: "Student registered successfully",
      data: createdStudent,
    });
  } catch (err) {
    next(err);
  }
};

exports.updateStudent = async (req, res, next) => {
  try {
    const studentId = parsePositiveIntId(req.params.id, "student ID");
    const { first_name, last_name, email, phone, course_id, course_ids } = parseBody(
      studentSchema,
      req.body
    );

    const updatedStudent = await db.withTransaction(async (client) => {
      const existingStudent = await client.query(
        "SELECT student_id FROM students WHERE student_id = $1",
        [studentId]
      );
      if (existingStudent.rowCount === 0) {
        throw new ApiError(404, "Student not found");
      }

      await verifyCoursesExist(client, course_ids);

      await client.query(
        "SELECT update_student_with_course($1, $2, $3, $4, $5, $6)",
        [studentId, first_name, last_name, email, phone, course_id]
      );

      // Sync enrollments to exact selected course_ids
      await client.query(
        "DELETE FROM enrollments WHERE student_id = $1 AND NOT (course_id = ANY($2::int[]))",
        [studentId, course_ids]
      );
      for (const cid of course_ids) {
        await client.query(
          `INSERT INTO enrollments (student_id, course_id)
           VALUES ($1, $2)
           ON CONFLICT (student_id, course_id) DO NOTHING`,
          [studentId, cid]
        );
      }

      const joinedRes = await client.query(
        `${STUDENT_WITH_COURSES_SELECT}
         WHERE s.student_id = $1
         GROUP BY s.student_id`,
        [studentId]
      );
      return formatStudentRow(joinedRes.rows[0]);
    });

    res.json({
      success: true,
      message: "Student updated successfully",
      data: updatedStudent,
    });
  } catch (err) {
    next(err);
  }
};

exports.deleteStudent = async (req, res, next) => {
  try {
    const studentId = parsePositiveIntId(req.params.id, "student ID");
    const restrictIfEnrolled = req.query.mode === "restrict";

    await db.withTransaction(async (client) => {
      const existing = await client.query(
        "SELECT student_id FROM students WHERE student_id = $1",
        [studentId]
      );
      if (existing.rowCount === 0) {
        throw new ApiError(404, "Student not found");
      }

      await client.query("SELECT delete_student_with_policy($1, $2)", [
        studentId,
        restrictIfEnrolled,
      ]);
    });

    res.json({
      success: true,
      message: "Student deleted successfully",
    });
  } catch (err) {
    next(err);
  }
};

exports.enrollOwnCourse = async (req, res, next) => {
  try {
    if (!req.user.student_id) {
      throw new ApiError(400, "No student profile is linked to this account");
    }

    const courseId = parsePositiveIntId(req.body?.course_id, "course_id");

    const updatedStudent = await db.withTransaction(async (client) => {
      const courseRes = await client.query(
        "SELECT course_id FROM courses WHERE course_id = $1",
        [courseId]
      );
      if (courseRes.rowCount === 0) {
        throw new ApiError(400, "Selected course does not exist");
      }

      const alreadyRes = await client.query(
        "SELECT 1 FROM enrollments WHERE student_id = $1 AND course_id = $2",
        [req.user.student_id, courseId]
      );
      if (alreadyRes.rowCount > 0) {
        throw new ApiError(409, "You are already enrolled in this course");
      }

      await client.query("SELECT enroll_student_in_course($1, $2)", [
        req.user.student_id,
        courseId,
      ]);

      const joinedRes = await client.query(
        `${STUDENT_WITH_COURSES_SELECT}
         WHERE s.student_id = $1
         GROUP BY s.student_id`,
        [req.user.student_id]
      );
      return formatStudentRow(joinedRes.rows[0]);
    });

    res.status(201).json({
      success: true,
      message: "Enrolled in course successfully",
      data: updatedStudent,
    });
  } catch (err) {
    next(err);
  }
};

exports.unenrollOwnCourse = async (req, res, next) => {
  try {
    if (!req.user.student_id) {
      throw new ApiError(400, "No student profile is linked to this account");
    }

    const courseId = parsePositiveIntId(req.params.courseId, "courseId");

    const updatedStudent = await db.withTransaction(async (client) => {
      const delRes = await client.query(
        "DELETE FROM enrollments WHERE student_id = $1 AND course_id = $2 RETURNING enrollment_id",
        [req.user.student_id, courseId]
      );
      if (delRes.rowCount === 0) {
        throw new ApiError(404, "You are not enrolled in this course");
      }

      // Update primary students.course_id to another remaining enrolled course or NULL
      await client.query(
        `UPDATE students
         SET course_id = (
           SELECT course_id FROM enrollments
           WHERE student_id = $1
           ORDER BY enrolled_at ASC
           LIMIT 1
         ),
         updated_at = CURRENT_TIMESTAMP
         WHERE student_id = $1`,
        [req.user.student_id]
      );

      const joinedRes = await client.query(
        `${STUDENT_WITH_COURSES_SELECT}
         WHERE s.student_id = $1
         GROUP BY s.student_id`,
        [req.user.student_id]
      );
      return formatStudentRow(joinedRes.rows[0]);
    });

    res.json({
      success: true,
      message: "Dropped course successfully",
      data: updatedStudent,
    });
  } catch (err) {
    next(err);
  }
};

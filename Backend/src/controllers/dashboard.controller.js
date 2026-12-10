const db = require("../config/db");

exports.getDashboardStats = async (req, res, next) => {
  try {
    const [totalsRes, breakdownRes, recentRes] = await Promise.all([
      db.query(`
        SELECT
          (SELECT COUNT(*)::int FROM students) AS total_students,
          (SELECT COUNT(*)::int FROM courses) AS total_courses,
          (SELECT COALESCE(ROUND(AVG(course_duration)::numeric, 1), 0)::float FROM courses) AS avg_duration_months
      `),
      db.query(`
        SELECT c.course_id, c.course_name, c.course_code, c.course_duration,
               COUNT(DISTINCT e.student_id)::int AS student_count
        FROM courses c
        LEFT JOIN enrollments e ON e.course_id = c.course_id
        GROUP BY c.course_id
        ORDER BY student_count DESC, c.course_id ASC
      `),
      db.query(`
        SELECT s.student_id, s.first_name, s.last_name, s.email, s.phone, s.created_at,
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
        GROUP BY s.student_id
        ORDER BY s.created_at DESC, s.student_id DESC
        LIMIT 5
      `),
    ]);

    const recentStudents = recentRes.rows.map((row) => {
      const firstCourse = row.enrolled_courses[0] || {};
      return {
        ...row,
        course_id: firstCourse.course_id || null,
        course_name: firstCourse.course_name || null,
        course_code: firstCourse.course_code || null,
      };
    });

    res.json({
      success: true,
      data: {
        summary: totalsRes.rows[0],
        courseBreakdown: breakdownRes.rows,
        recentStudents,
      },
    });
  } catch (err) {
    next(err);
  }
};

const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("../config/db");
const { getJwtSecret } = require("../middleware/auth.middleware");
const { ApiError, parseBody } = require("../validators/common.validator");
const { loginSchema, registerStudentAccountSchema } = require("../validators/auth.validator");

function signToken(user) {
  return jwt.sign(
    {
      user_id: user.user_id,
      email: user.email,
      role: user.role,
      student_id: user.student_id,
      full_name: user.full_name,
    },
    getJwtSecret(),
    { expiresIn: "24h" }
  );
}

exports.login = async (req, res, next) => {
  try {
    const { email, password } = parseBody(loginSchema, req.body);

    const result = await db.query(
      `SELECT user_id, full_name, email, password_hash, role, student_id
       FROM users
       WHERE email = $1`,
      [email]
    );

    if (result.rowCount === 0) {
      throw new ApiError(401, "Invalid email or password");
    }

    const user = result.rows[0];
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      throw new ApiError(401, "Invalid email or password");
    }

    const token = signToken(user);

    res.json({
      success: true,
      message: "Signed in successfully",
      data: {
        token,
        user: {
          user_id: user.user_id,
          full_name: user.full_name,
          email: user.email,
          role: user.role,
          student_id: user.student_id,
        },
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.register = async (req, res, next) => {
  try {
    const data = parseBody(registerStudentAccountSchema, req.body);

    const createdUser = await db.withTransaction(async (client) => {
      const courseRes = await client.query(
        "SELECT course_id FROM courses WHERE course_id = $1",
        [data.course_id]
      );
      if (courseRes.rowCount === 0) {
        throw new ApiError(400, "Selected course does not exist");
      }

      const studentRes = await client.query(
        "SELECT register_student($1, $2, $3, $4, $5) AS student_id",
        [data.first_name, data.last_name, data.email, data.phone, data.course_id]
      );
      const studentId = studentRes.rows[0].student_id;

      const passwordHash = await bcrypt.hash(data.password, 10);
      const userRes = await client.query(
        `INSERT INTO users (full_name, email, password_hash, role, student_id)
         VALUES ($1, $2, $3, 'student', $4)
         RETURNING user_id, full_name, email, role, student_id`,
        [`${data.first_name} ${data.last_name}`, data.email, passwordHash, studentId]
      );

      return userRes.rows[0];
    });

    const token = signToken(createdUser);

    res.status(201).json({
      success: true,
      message: "Student account registered successfully",
      data: {
        token,
        user: createdUser,
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.me = async (req, res, next) => {
  try {
    const userRes = await db.query(
      `SELECT user_id, full_name, email, role, student_id, created_at
       FROM users
       WHERE user_id = $1`,
      [req.user.user_id]
    );

    if (userRes.rowCount === 0) {
      throw new ApiError(404, "User account not found");
    }

    const user = userRes.rows[0];
    let studentProfile = null;
    let enrolledCourses = [];

    if (user.student_id) {
      const [profileRes, coursesRes] = await Promise.all([
        db.query(
          `SELECT s.student_id, s.first_name, s.last_name, s.email, s.phone,
                  s.course_id, s.created_at, s.updated_at
           FROM students s
           WHERE s.student_id = $1`,
          [user.student_id]
        ),
        db.query(
          `SELECT c.course_id, c.course_name, c.course_code, c.course_duration,
                  c.description AS course_description, e.enrolled_at
           FROM enrollments e
           INNER JOIN courses c ON c.course_id = e.course_id
           WHERE e.student_id = $1
           ORDER BY e.enrolled_at ASC, c.course_id ASC`,
          [user.student_id]
        ),
      ]);
      studentProfile = profileRes.rows[0] || null;
      enrolledCourses = coursesRes.rows;
      if (studentProfile) {
        studentProfile.enrolled_courses = enrolledCourses;
      }
    }

    res.json({
      success: true,
      data: {
        user,
        student: studentProfile,
        enrolled_courses: enrolledCourses,
      },
    });
  } catch (err) {
    next(err);
  }
};

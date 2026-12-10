const express = require("express");
const router = express.Router();
const studentController = require("../controllers/student.controller");
const { authenticate, authorize } = require("../middleware/auth.middleware");

router.use(authenticate);

router.get("/", studentController.getAllStudents);
router.post("/me/enroll", authorize("student"), studentController.enrollOwnCourse);
router.delete("/me/enroll/:courseId", authorize("student"), studentController.unenrollOwnCourse);
router.get("/:id", studentController.getStudentById);

router.post("/", authorize("admin"), studentController.createStudent);
router.put("/:id", authorize("admin"), studentController.updateStudent);
router.delete("/:id", authorize("admin"), studentController.deleteStudent);

module.exports = router;

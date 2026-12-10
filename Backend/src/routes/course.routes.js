const express = require("express");
const router = express.Router();
const courseController = require("../controllers/course.controller");
const { authenticate, authorize } = require("../middleware/auth.middleware");

// Public course catalog read (used on registration form & authenticated views)
router.get("/", courseController.getAllCourses);
router.get("/:id/students", authenticate, authorize("admin"), courseController.getStudentsByCourse);
router.get("/:id", authenticate, courseController.getCourseById);

// Admin-only course mutations
router.post("/", authenticate, authorize("admin"), courseController.createCourse);
router.put("/:id", authenticate, authorize("admin"), courseController.updateCourse);
router.delete("/:id", authenticate, authorize("admin"), courseController.deleteCourse);

module.exports = router;

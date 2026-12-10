const express = require("express");
const router = express.Router();
const dashboardController = require("../controllers/dashboard.controller");
const { authenticate, authorize } = require("../middleware/auth.middleware");

router.get("/stats", authenticate, authorize("admin"), dashboardController.getDashboardStats);

module.exports = router;

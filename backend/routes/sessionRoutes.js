const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");
const { scheduleSession,getMySessions, completeSession,cancelSession,joinSession } = require("../controllers/sessionController");

router.post("/schedule", protect, scheduleSession);
router.get("/my-sessions", protect, getMySessions);
router.put("/:sessionId/complete",protect,completeSession);
router.put("/:sessionId/cancel", protect, cancelSession);
router.get("/:sessionId/join", protect, joinSession);

module.exports = router;
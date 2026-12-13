const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");

const { getMatches, getTeachersBySkill } = require("../controllers/matchController");

router.get("/",protect,getMatches);
router.get("/teachers/:skillId", protect, getTeachersBySkill);

module.exports = router;
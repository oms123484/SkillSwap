const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");

const { getAllSkills } = require("../controllers/skillController");

const {
    addSkillToTeach,
    addSkillToLearn,
    getMySkills,
    removeSkill
} = require("../controllers/userSkillController");

router.get("/", getAllSkills);

router.post("/teach", protect, addSkillToTeach);

router.post("/learn", protect, addSkillToLearn);

router.get("/my-skills", protect, getMySkills);

router.delete("/:skillId", protect, removeSkill);

module.exports = router;
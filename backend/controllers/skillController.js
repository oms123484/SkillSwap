const Skill = require("../models/Skill");

const getAllSkills = async (req, res) => {
    try {
        const skills = await Skill.find().sort({ name: 1 });

        return res.status(200).json({
            count: skills.length,
            skills
        });

    } catch (error) {
    console.error("Get all skills error:", error);

    return res.status(500).json({
        message: "Failed to fetch skills",
    });
}
};

module.exports = { getAllSkills };

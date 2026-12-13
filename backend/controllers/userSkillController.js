const User = require("../models/User");
const Skill = require("../models/Skill");
const mongoose = require("mongoose");

const addSkillToTeach = async (req, res) => {
    try {
        const { skillId } = req.body;

        if (!mongoose.Types.ObjectId.isValid(skillId)) {
            return res.status(400).json({
                message: "Invalid Skill ID",
            });
        }

        const skill = await Skill.findById(skillId);

        if (!skill) {
            return res.status(404).json({
                message: "Skill does not exist",
            });
        }

        const user = await User.findById(req.user);

        if (!user) {
            return res.status(404).json({
                message: "User not found",
            });
        }

        const alreadyLearning = user.skillsToLearn.some(
            id => id.toString() === skillId
        );

        if (alreadyLearning) {
            return res.status(400).json({
                message: "You have already added this skill to your learning list."
            });
        }

        user.skillsToTeach.addToSet(skillId);

        await user.save();

        return res.status(200).json({
            message: "Skill successfully added to teaching list",
            skillsToTeach: user.skillsToTeach,
        });

    } catch (error) {
        return res.status(500).json({
            message: "Failed to add skill",
            error: error.message,
        });
    }
};


const addSkillToLearn = async (req, res) => {
    try {
        const { skillId } = req.body;

        if (!mongoose.Types.ObjectId.isValid(skillId)) {
            return res.status(400).json({
                message: "Invalid Skill ID",
            });
        }

        const skill = await Skill.findById(skillId);

        if (!skill) {
            return res.status(404).json({
                message: "Skill does not exist",
            });
        }

        const user = await User.findById(req.user);

        if (!user) {
            return res.status(404).json({
                message: "User not found",
            });
        }

        const alreadyTeaching = user.skillsToTeach.some(
            id => id.toString() === skillId
        );

        if (alreadyTeaching) {
            return res.status(400).json({
                message: "You have already added this skill to your teaching list."
            });
        }

        user.skillsToLearn.addToSet(skillId);

        await user.save();

        return res.status(200).json({
            message: "Skill successfully added to learning list",
            skillsToLearn: user.skillsToLearn,
        })

    } catch (error) {
        return res.status(500).json({
            message: "Failed to add learning skill",
            error: error.message,
        });
    }
};


const getMySkills = async (req, res) => {
    try {
        const user = await User.findById(req.user)
            .populate("skillsToTeach", "name category")
            .populate("skillsToLearn", "name category")
            .select("-password");

        if (!user) {
            return res.status(404).json({
                message: "User not found",
            });
        }

        const learningSkillIds = new Set(
            user.skillsToLearn.map(skill => skill._id.toString())
        );

        // Filter only in the response; do not modify the database.
        const skillsToTeach = user.skillsToTeach.filter(
            skill => !learningSkillIds.has(skill._id.toString())
        );

        return res.status(200).json({
            skillsToTeach,
            skillsToLearn: user.skillsToLearn,
        });

    } catch (error) {
        console.error("Get my skills error:", error);

        return res.status(500).json({
            message: "Failed to fetch user skills",
        });
    }
};


const removeSkill = async (req, res) => {
    try {
        const { skillId } = req.params;
        const { type } = req.query;

        if (!mongoose.Types.ObjectId.isValid(skillId)) {
            return res.status(400).json({
                message: "Invalid Skill ID"
            });
        }

        if (!["teach", "learn"].includes(type)) {
            return res.status(400).json({
                message: "Invalid skill type"
            });
        }

        const user = await User.findById(req.user);

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        const skillList =
            type === "teach" ? user.skillsToTeach : user.skillsToLearn;

        const skillExists = skillList.some(
            id => id.toString() === skillId
        );

        if (!skillExists) {
            return res.status(404).json({
                message: "Skill not found in your list"
            });
        }

        if (type === "teach") {
            user.skillsToTeach.pull(skillId);
        } else {
            user.skillsToLearn.pull(skillId);
        }

        await user.save();

        return res.status(200).json({
            message: "Skill removed successfully"
        });

    } catch (error) {
        return res.status(500).json({
            message: "Failed to remove skill",
            error: error.message
        });
    }
};

module.exports = { addSkillToTeach, addSkillToLearn, getMySkills, removeSkill };

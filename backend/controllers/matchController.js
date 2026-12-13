const User = require("../models/User");
const Skill = require("../models/Skill");
const mongoose = require("mongoose");

const getMatches = async (req, res) => {
    try {
        const user = await User.findById(req.user);

        if (!user) {
            return res.status(404).json({
                message: "User not found",
            });
        }

        const matchUsers = await User.find({
            _id: { $ne: user._id },
            skillsToTeach: { $in: user.skillsToLearn },
            skillsToLearn: { $in: user.skillsToTeach },
        }).select("-password")
            .populate("skillsToTeach", "name category")
            .populate("skillsToLearn", "name category");

        return res.status(200).json({
            message: "Matches fetched successfully",
            totalMatches: matchUsers.length,
            matches: matchUsers,
        });

    } catch (error) {
        return res.status(500).json({
            message: "Failed to find matches",
            error: error.message,
        });
    }
};

const getTeachersBySkill = async (req, res) => {
    try {
        const { skillId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(skillId)) {
            return res.status(400).json({
                message: "Invalid Skill ID"
            });
        }

        const skill = await Skill.findById(skillId);

        if (!skill) {
            return res.status(404).json({
                message: "Skill not found"
            });
        }

        const teachers = await User.find({
            _id: { $ne: req.user },
            skillsToTeach: skillId
        })
            .select("-password")
            .populate("skillsToTeach", "name category");

        return res.status(200).json({
            message: "Teachers fetched successfully",
            skill: skill.name,
            totalTeachers: teachers.length,
            teachers
        });

    } catch (error) {
        return res.status(500).json({
            message: "Failed to fetch teachers",
            error: error.message
        });
    }
};

module.exports = { getMatches, getTeachersBySkill };

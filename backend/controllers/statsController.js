const User = require("../models/User");
const Session = require("../models/Session");

const getHomeStats = async (req, res) => {
    try {
        const communityMembers = await User.countDocuments();

        const skillsShared = await User.aggregate([
            {
                $project: {
                    skillsCount: {
                        $size: { $ifNull: ["$skillsToTeach", []] }
                    }
                }
            },
            {
                $group: {
                    _id: null,
                    total: { $sum: "$skillsCount" }
                }
            }
        ]);

        const completedSessions = await Session.aggregate([
            {
                $match: {
                    status: "completed"
                }
            },
            {
                $group: {
                    _id: null,
                    totalMinutes: { $sum: "$duration" }
                }
            }
        ]);

        res.status(200).json({
            communityMembers,
            skillsShared: skillsShared[0]?.total || 0,
            hoursExchanged: Math.round(
                (completedSessions[0]?.totalMinutes || 0) / 60
            )
        });

    } catch (error) {
        res.status(500).json({
            message: "Failed to fetch homepage statistics",
        });
    }
};

module.exports = { getHomeStats };
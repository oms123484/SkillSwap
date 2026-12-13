
const Session = require("../models/Session");
const ExchangeRequest = require("../models/ExchangeRequest");
const mongoose = require("mongoose");


const scheduleSession = async (req, res) => {
    try {
        const {
            exchangeRequestId,
            scheduledAt,
            duration,
        } = req.body;

        if (!exchangeRequestId || !scheduledAt || duration === undefined || duration === null) {
            return res.status(400).json({
                message: "Please provide all required fields",
            });
        }

        if (!mongoose.Types.ObjectId.isValid(exchangeRequestId)) {
            return res.status(400).json({
                message: "Invalid Exchange Request ID",
            });
        }

        const exchangeRequest = await ExchangeRequest.findById(exchangeRequestId);

        if (!exchangeRequest) {
            return res.status(404).json({
                message: "Exchange request not found",
            });
        }

        if (exchangeRequest.status !== "accepted") {
            return res.status(400).json({
                message: "Exchange request is not accepted yet",
            });
        }

        const userId = req.user.toString();

        if (exchangeRequest.receiver.toString() !== userId) {
            return res.status(403).json({
                message: "Only the receiver can schedule this session",
            });
        }

        const sessionDate = new Date(scheduledAt);

        if (
            Number.isNaN(sessionDate.getTime()) ||
            sessionDate <= new Date()
        ) {
            return res.status(400).json({
                message: "Please provide a valid future date",
            });
        }

        const sessionDuration = Number(duration);

        if (
            !Number.isInteger(sessionDuration) ||
            sessionDuration < 15 ||
            sessionDuration > 180
        ) {
            return res.status(400).json({
                message: "Session duration must be between 15 and 180 minutes",
            });
        }

        const existingSession = await Session.findOne({
            exchangeRequest: exchangeRequest._id,
            status: "scheduled",
        });

        if (existingSession) {
            return res.status(400).json({
                message: "A session is already scheduled for this exchange request",
            });
        }

        const sessionEnd = new Date(
            sessionDate.getTime() + sessionDuration * 60 * 1000
        );

        // Check whether either participant has an overlapping session.
        const conflictingSession = await Session.findOne({
            status: "scheduled",
            $or: [
                { teacher: { $in: [exchangeRequest.sender, exchangeRequest.receiver] } },
                { learner: { $in: [exchangeRequest.sender, exchangeRequest.receiver] } },
            ],
            scheduledAt: { $lt: sessionEnd },
            $expr: {
                $gt: [
                    {
                        $add: [
                            "$scheduledAt",
                            { $multiply: ["$duration", 60000] },
                        ],
                    },
                    sessionDate,
                ],
            },
        });

        if (conflictingSession) {
            return res.status(409).json({
                message: "One of the participants already has a session scheduled during this time",
            });
        }

        const session = await Session.create({
            exchangeRequest: exchangeRequest._id,
            teacher: exchangeRequest.sender,
            learner: exchangeRequest.receiver,
            scheduledAt: sessionDate,
            duration: sessionDuration,
        });

        return res.status(201).json({
            message: "Session scheduled successfully",
            session,
        });

    } catch (error) {
        console.error("Schedule session error:", error);

        return res.status(500).json({
            message: "Failed to schedule session",
        });
    }
};


const getMySessions = async (req, res) => {
    try {
        const sessions = await Session.find({
            $or: [
                { teacher: req.user },
                { learner: req.user }
            ]
        })
            .populate("teacher", "name email bio location")
            .populate("learner", "name email bio location")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            message: "Sessions fetched successfully",
            count: sessions.length,
            sessions
        });

    } catch (error) {
        return res.status(500).json({
            message: "Failed to fetch sessions",
            error: error.message,
        });
    }
};



const completeSession = async (req, res) => {
    try {
        const { sessionId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(sessionId)) {
            return res.status(400).json({
                message: "Invalid Session ID",
            });
        }

        const session = await Session.findById(sessionId);

        if (!session) {
            return res.status(404).json({
                message: "Session does not exist",
            });
        }

        const userId = req.user.toString();

        if (
            session.teacher.toString() !== userId &&
            session.learner.toString() !== userId
        ) {
            return res.status(403).json({
                message: "You are not authorized to complete this session",
            });
        }

        if (
            session.status === "completed" ||
            session.status === "cancelled"
        ) {
            return res.status(400).json({
                message: "Session cannot be completed",
            });
        }

        // Calculate the scheduled session end time.
        const sessionEndTime =
            new Date(session.scheduledAt).getTime() +
            session.duration * 60 * 1000;

        if (Date.now() < sessionEndTime) {
            return res.status(400).json({
                message: "Session cannot be completed before its scheduled end time",
            });
        }

        session.status = "completed";

        await session.save();

        return res.status(200).json({
            message: "Session completed successfully",
            session,
        });

    } catch (error) {
        console.error("Complete session error:", error);

        return res.status(500).json({
            message: "Failed to complete session",
        });
    }
};



const cancelSession = async (req, res) => {
    try {
        const { sessionId } = req.params;
        if (!mongoose.Types.ObjectId.isValid(sessionId)) {
            return res.status(400).json({
                message: "Invalid Session ID"
            });
        }

        const session = await Session.findById(sessionId);

        if (!session) {
            return res.status(404).json({
                message: "Session not found"
            });
        }

        const userId = req.user.toString();

        if (
            session.teacher.toString() !== userId &&
            session.learner.toString() !== userId
        ) {
            return res.status(403).json({
                message: "You are not authorized to cancel this session"
            });
        }

        if (session.status !== "scheduled") {
            return res.status(400).json({
                message: "Only scheduled sessions can be cancelled"
            });
        }

        session.status = "cancelled";

        await session.save();

        return res.status(200).json({
            message: "Session cancelled successfully",
            session
        });

    } catch (error) {
        return res.status(500).json({
            message: "Failed to cancel session",
            error: error.message
        });
    }
};


const joinSession = async (req, res) => {
    try {
        const { sessionId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(sessionId)) {
            return res.status(400).json({
                message: "Invalid Session ID",
            });
        }

        const session = await Session.findById(sessionId);

        if (!session) {
            return res.status(404).json({
                message: "Session not found",
            });
        }

        const userId = req.user.toString();

        if (
            session.teacher.toString() !== userId &&
            session.learner.toString() !== userId
        ) {
            return res.status(403).json({
                message: "You are not authorized to join this session",
            });
        }

        if (session.status !== "scheduled") {
            return res.status(400).json({
                message: "This session is no longer available",
            });
        }

        const now = new Date();
        const startTime = new Date(session.scheduledAt);
        const endTime = new Date(
            startTime.getTime() + session.duration * 60 * 1000
        );

        if (now < startTime) {
            return res.status(400).json({
                message: "This session has not started yet",
            });
        }

        if (now > endTime) {
            return res.status(400).json({
                message: "This session has expired",
            });
        }

        return res.status(200).json({
            message: "You can join this session",
            sessionId: session._id,
            participantId:
                session.teacher.toString() === userId
                    ? session.learner
                    : session.teacher,
        });

    } catch (error) {
        return res.status(500).json({
            message: "Failed to validate session",
            error: error.message,
        });
    }
};



module.exports = {
    scheduleSession,
    getMySessions,
    completeSession,
    cancelSession,
    joinSession,
};

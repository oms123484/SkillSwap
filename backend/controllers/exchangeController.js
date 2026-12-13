
const ExchangeRequest = require("../models/ExchangeRequest");
const User = require("../models/User");
const Skill = require("../models/Skill");
const mongoose = require("mongoose");


const sendExchangeRequest = async (req, res) => {
    try {
        const {
            receiverId,
            offeredSkill,
            requestedSkill,
            message
        } = req.body;

        if (!receiverId || !offeredSkill || !requestedSkill) {
            return res.status(400).json({
                message: "Invalid input"
            });
        }

        if (
            !mongoose.Types.ObjectId.isValid(receiverId) ||
            !mongoose.Types.ObjectId.isValid(offeredSkill) ||
            !mongoose.Types.ObjectId.isValid(requestedSkill)
        ) {
            return res.status(400).json({
                message: "Invalid ID"
            });
        }

        if (
            message !== undefined &&
            (typeof message !== "string" || message.length > 500)
        ) {
            return res.status(400).json({
                message: "Message must be a string with at most 500 characters"
            });
        }

        const sender = await User.findById(req.user);

        if (!sender) {
            return res.status(404).json({
                message: "Sender not found"
            });
        }

        const receiver = await User.findById(receiverId);

        if (!receiver) {
            return res.status(404).json({
                message: "Receiver not found"
            });
        }

        if (sender._id.toString() === receiverId) {
            return res.status(400).json({
                message: "Cannot send request to yourself"
            });
        }

        const skillOffered = await Skill.findById(offeredSkill);
        const skillRequested = await Skill.findById(requestedSkill);

        if (!skillOffered || !skillRequested) {
            return res.status(404).json({
                message: "Skills not found"
            });
        }

        // Sender must teach the offered skill.
        const senderCanTeach = sender.skillsToTeach.some(
            skill => skill.toString() === offeredSkill
        );

        // Sender must want to learn the requested skill.
        const senderWantsSkill = sender.skillsToLearn.some(
            skill => skill.toString() === requestedSkill
        );

        // Receiver must teach the requested skill.
        const receiverCanTeach = receiver.skillsToTeach.some(
            skill => skill.toString() === requestedSkill
        );

        if (
            !senderCanTeach ||
            !senderWantsSkill ||
            !receiverCanTeach
        ) {
            return res.status(400).json({
                message: "Skills don't match your teaching and learning preferences"
            });
        }

        const exchangeRequest = await ExchangeRequest.create({
            sender: sender._id,
            receiver: receiver._id,
            offeredSkill,
            requestedSkill,
            message: message?.trim() || ""
        });

        return res.status(201).json({
            message: "Request created successfully",
            request: exchangeRequest
        });

    } catch (error) {
        console.error("Send exchange request error:", error);

        return res.status(500).json({
            message: "Failed to send exchange request"
        });
    }
};

const getReceivedRequests = async (req, res) => {
    try {
        const requests = await ExchangeRequest.find({
            receiver: req.user
        })
        .populate("sender", "name email bio location")
        .populate("offeredSkill", "name category")
        .populate("requestedSkill", "name category")
        .sort({ createdAt: -1 });


        return res.status(200).json({
            message: "Received requests fetched successfully",
            count: requests.length,
            requests
        });

    } catch (error) {
        return res.status(500).json({
            message: "Failed to fetch received requests",
            error: error.message
        });
    }
};

//to see sented requests to other users
const getSentRequests = async (req, res) => {
    try {
        const requests = await ExchangeRequest.find({
            sender: req.user
        })
        .populate("receiver", "name email bio location")
        .populate("offeredSkill", "name category")
        .populate("requestedSkill", "name category")
        .sort({ createdAt: -1 });


        return res.status(200).json({
            message: "Send requests fetched successfully",
            count: requests.length,
            requests
        });

    } catch (error) {
        return res.status(500).json({
            message: "Failed to fetch send requests",
            error: error.message
        });
    }
};

const acceptExchangeRequest = async (req, res) => {
    try {
        const { requestId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(requestId)) {
            return res.status(400).json({
                message: "Invalid Request ID",
            });
        }

        const request = await ExchangeRequest.findById(requestId);

        if (!request) {
            return res.status(404).json({
                message: "Request not found",
            });
        }

        if (request.receiver.toString() !== req.user.toString()) {
            return res.status(403).json({
                message: "You are not authorized to accept this request",
            });
        }

        if (request.status !== "pending") {
            return res.status(400).json({
                message: "This request is no longer pending",
            });
        }

        request.status = "accepted";

        await request.save();

        return res.status(200).json({
            message: "Exchange request accepted successfully",
            request,
        });

    } catch (error) {
        return res.status(500).json({
            message: "Failed to accept exchange request",
            error: error.message,
        });
    }
};

const rejectExchangeRequest = async (req, res) => {
    try {
        const { requestId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(requestId)) {
            return res.status(400).json({
                message: "Invalid Request ID",
            });
        }

        const request = await ExchangeRequest.findById(requestId);

        if (!request) {
            return res.status(404).json({
                message: "Request not found",
            });
        }

        if (request.receiver.toString() !== req.user.toString()) {
            return res.status(403).json({
                message: "You are not authorized to reject this request",
            });
        }

        if (request.status !== "pending") {
            return res.status(400).json({
                message: "This request is no longer pending",
            });
        }

        request.status = "rejected";

        await request.save();

        return res.status(200).json({
            message: "Exchange request rejected successfully",
            request,
        });

    } catch (error) {
        return res.status(500).json({
            message: "Failed to reject exchange request",
            error: error.message,
        });
    }
};


module.exports = { sendExchangeRequest,getReceivedRequests ,getSentRequests, acceptExchangeRequest, rejectExchangeRequest};

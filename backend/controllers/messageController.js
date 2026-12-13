const Message = require("../models/Message");
const User = require("../models/User");
const mongoose = require("mongoose");


const sendMessage = async (req, res) => {
    try {
        const { receiverId, content } = req.body;

        if (
            !receiverId ||
            typeof content !== "string" ||
            !content.trim()
        ) {
            return res.status(400).json({
                message: "Receiver and valid message content are required",
            });
        }

        const trimmedContent = content.trim();

        if (trimmedContent.length > 2000) {
            return res.status(400).json({
                message: "Message cannot exceed 2000 characters",
            });
        }

        if (!mongoose.Types.ObjectId.isValid(receiverId)) {
            return res.status(400).json({
                message: "Invalid receiver ID",
            });
        }

        if (req.user.toString() === receiverId) {
            return res.status(400).json({
                message: "Cannot send a message to yourself",
            });
        }

        const receiver = await User.findById(receiverId);

        if (!receiver) {
            return res.status(404).json({
                message: "Receiver not found",
            });
        }

        const onlineUsers = req.app.get("onlineUsers");
        const receiverIsOnline = onlineUsers?.has(receiverId);

        const message = await Message.create({
            sender: req.user,
            receiver: receiverId,
            content: trimmedContent,
            status: receiverIsOnline ? "delivered" : "sent",
        });

        const populatedMessage = await Message.findById(message._id)
            .populate("sender", "name")
            .populate("receiver", "name");

        const io = req.app.get("io");

        io.to(receiverId).emit("new_message", populatedMessage);

        return res.status(201).json({
            message: "Message sent successfully",
            data: populatedMessage,
        });

    } catch (error) {
        console.error("Send message error:", error);

        return res.status(500).json({
            message: "Failed to send message",
        });
    }
};


const getConversation = async (req, res) => {
    try {
        const { userId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(400).json({
                message: "Invalid user ID",
            });
        }

        if (req.user.toString() === userId) {
            return res.status(400).json({
                message: "Cannot open a conversation with yourself",
            });
        }

        const otherUser = await User.findById(userId);

        if (!otherUser) {
            return res.status(404).json({
                message: "User not found",
            });
        }

        // Pagination
        const page = Math.max(1, parseInt(req.query.page, 10) || 1);
        const limit = Math.min(
            100,
            Math.max(1, parseInt(req.query.limit, 10) || 30)
        );

        const conversationQuery = {
            $or: [
                { sender: req.user, receiver: userId },
                { sender: userId, receiver: req.user },
            ],
        };

        const totalMessages = await Message.countDocuments(
            conversationQuery
        );

        const messages = await Message.find(conversationQuery)
            .populate("sender", "name")
            .populate("receiver", "name")
            .sort({ createdAt: -1, _id: -1 })
            .skip((page - 1) * limit)
            .limit(limit);

        // Return messages in chronological order
        messages.reverse();

        return res.status(200).json({
            message: "Conversation fetched successfully",
            count: messages.length,
            totalMessages,
            currentPage: page,
            totalPages: Math.ceil(totalMessages / limit),
            hasMore: page < Math.ceil(totalMessages / limit),
            messages,
        });

    } catch (error) {
        console.error("Get conversation error:", error);

        return res.status(500).json({
            message: "Failed to fetch conversation",
        });
    }
};



const markMessagesAsRead = async (req, res) => {
    try {
        const { userId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(400).json({
                message: "Invalid user ID",
            });
        }

        // Find unread messages from the other user
        const unreadMessages = await Message.find({
            sender: userId,
            receiver: req.user,
            status: { $ne: "read" },
        }).select("_id");

        // Mark messages as read
        const result = await Message.updateMany(
            {
                _id: { $in: unreadMessages.map((msg) => msg._id) },
                status: { $ne: "read" },
            },
            {
                $set: { status: "read" },
            }
        );

        // Notify original sender in real time
        const io = req.app.get("io");

        unreadMessages.forEach((message) => {
            io.to(userId).emit("message_status_updated", {
                messageId: message._id.toString(),
                status: "read",
            });
        });

        return res.status(200).json({
            message: "Messages marked as read",
            modifiedCount: result.modifiedCount,
        });

    } catch (error) {
        return res.status(500).json({
            message: "Failed to mark messages as read",
            error: error.message,
        });
    }
};

// Get all conversations for the logged-in user

const getInbox = async (req, res) => {
    try {
        const userId = new mongoose.Types.ObjectId(req.user);

        const conversations = await Message.aggregate([
            {
                $match: {
                    $or: [
                        { sender: userId },
                        { receiver: userId },
                    ],
                },
            },
            {
                $sort: {
                    createdAt: -1,
                    _id: -1,
                },
            },
            {
                $group: {
                    _id: {
                        $cond: [
                            { $eq: ["$sender", userId] },
                            "$receiver",
                            "$sender",
                        ],
                    },
                    lastMessage: { $first: "$$ROOT" },
                    unreadCount: {
                        $sum: {
                            $cond: [
                                {
                                    $and: [
                                        { $eq: ["$receiver", userId] },
                                        { $ne: ["$status", "read"] },
                                    ],
                                },
                                1,
                                0,
                            ],
                        },
                    },
                },
            },
            {
                $lookup: {
                    from: "users",
                    localField: "_id",
                    foreignField: "_id",
                    as: "user",
                },
            },
            {
                $unwind: "$user",
            },
            {
                $project: {
                    _id: 0,
                    user: {
                        _id: "$user._id",
                        name: "$user.name",
                    },
                    lastMessage: 1,
                    unreadCount: 1,
                },
            },
            {
                $sort: {
                    "lastMessage.createdAt": -1,
                },
            },
        ]);

        return res.status(200).json({
            message: "Inbox fetched successfully",
            conversations,
        });

    } catch (error) {
        console.error("Get inbox error:", error);

        return res.status(500).json({
            message: "Failed to fetch inbox",
        });
    }
};




module.exports = {
    sendMessage,
    getConversation,
    markMessagesAsRead,
    getInbox,
};

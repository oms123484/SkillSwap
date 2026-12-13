const express = require("express");
const dotenv = require("dotenv");
dotenv.config();
const cors = require("cors");
const mongoose = require("mongoose");
const http = require("http");
const { Server } = require("socket.io");
const connectDB = require("./config/db");
const jwt = require("jsonwebtoken");
const Message = require("./models/Message");
const Session = require("./models/Session");
const statsRoutes = require("./routes/statsRoutes");
const { rateLimit } = require("express-rate-limit");

const app = express();
const helmet = require("helmet");
app.use(helmet());
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        message: "Too many attempts. Please try again after 15 minutes.",
    },
});

const verificationLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        message: "Too many verification attempts. Please try again later.",
    },
});
const server = http.createServer(app);

const io = new Server(server, {
    cors: {
        origin: process.env.FRONTEND_URL || "http://localhost:5173",
        methods: ["GET", "POST"],
    },
});
app.set("io", io);

// Track connected users and their active sockets
const onlineUsers = new Map();
const activeCalls = new Map();

app.set("onlineUsers", onlineUsers);
app.set("activeCalls", activeCalls);

app.use(
    cors({
        origin: process.env.FRONTEND_URL || "http://localhost:5173",
        credentials: true,
        methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    })
);
app.use(express.json({ limit: "10kb" }));

// Import Routes
const authRoutes = require("./routes/authRoutes");
const skillRoutes = require("./routes/skillRoutes");
const exchangeRoutes = require("./routes/exchangeRoutes");
const matchRoutes = require("./routes/matchRoutes");
const sessionRoutes = require("./routes/sessionRoutes");
const reviewRoutes = require("./routes/reviewRoutes");
const messageRoutes = require("./routes/messageRoutes");

// Register Routes
app.use("/api/auth/register", authLimiter);
app.use("/api/auth/login", authLimiter);
app.use("/api/auth/verify-email", verificationLimiter);

app.use("/api/auth", authRoutes);
app.use("/api/skills", skillRoutes);
app.use("/api/exchanges", exchangeRoutes);
app.use("/api/matches", matchRoutes);
app.use("/api/session", sessionRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/stats", statsRoutes);

app.get("/", (req, res) => {
    res.send("Welcome to SkillSwap API");
});

// Socket.IO Authentication
io.use((socket, next) => {
    try {
        const token = socket.handshake.auth.token;

        if (!token) {
            return next(new Error("Authentication token missing"));
        }

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        socket.userId = decoded.id;

        next();
    } catch (error) {
        next(new Error("Invalid authentication token"));
    }
});

// Socket.IO Connection

io.on("connection", (socket) => {
    const userId = socket.userId.toString();

    console.log("Authenticated user connected:", userId);

    // Join personal room
    socket.join(userId);

    // Initiate a video call

    socket.on("call_user", async ({ receiverId, offer, sessionId } = {}) => {
        try {
            if (
                typeof receiverId !== "string" ||
                !/^[a-fA-F0-9]{24}$/.test(receiverId) ||
                receiverId === userId ||
                typeof sessionId !== "string" ||
                !mongoose.Types.ObjectId.isValid(sessionId) ||
                !offer ||
                offer.type !== "offer" ||
                typeof offer.sdp !== "string"
            ) {
                return;
            }

            const session = await Session.findById(sessionId);

            if (!session || session.status !== "scheduled") {
                socket.emit("call_error", {
                    message: "Scheduled session is unavailable.",
                });
                return;
            }

            const participants = [
                session.teacher.toString(),
                session.learner.toString(),
            ];

            if (
                !participants.includes(userId) ||
                !participants.includes(receiverId)
            ) {
                socket.emit("call_error", {
                    message: "You are not authorized for this session.",
                });
                return;
            }

            const now = new Date();
            const startTime = new Date(session.scheduledAt);
            const endTime = new Date(
                startTime.getTime() + session.duration * 60 * 1000
            );

            if (now < startTime || now > endTime) {
                socket.emit("call_error", {
                    message: "This session is outside its scheduled time.",
                });
                return;
            }

            if (!onlineUsers.has(receiverId)) {
                socket.emit("call_unavailable");
                return;
            }

            const activeCalls = app.get("activeCalls");

            if (activeCalls.has(userId) || activeCalls.has(receiverId)) {
                socket.emit("call_error", {
                    message: "One of the users is already in another call.",
                });
                return;
            }

            activeCalls.set(userId, {
                peerId: receiverId,
                sessionId: session._id.toString(),
            });

            activeCalls.set(receiverId, {
                peerId: userId,
                sessionId: session._id.toString(),
            });

            io.to(receiverId).emit("incoming_call", {
                callerId: userId,
                offer,
                sessionId: session._id.toString(),
            });

        } catch (error) {
            console.error("Session call authorization failed:", error);
            socket.emit("call_error", {
                message: "Unable to authorize this video call.",
            });
        }
    });

    // Accept a video call


    socket.on("answer_call", async ({ callerId, answer, sessionId } = {}) => {
        try {
            if (
                typeof callerId !== "string" ||
                !/^[a-fA-F0-9]{24}$/.test(callerId) ||
                !answer ||
                answer.type !== "answer" ||
                typeof answer.sdp !== "string"
            ) {
                return;
            }

            const activeCalls = app.get("activeCalls");
            const call = activeCalls.get(userId);

            if (
                !call ||
                call.peerId !== callerId ||
                call.sessionId !== sessionId
            ) {
                return;
            }

            const session = await Session.findById(sessionId);

            if (!session || session.status !== "scheduled") {
                activeCalls.delete(userId);
                activeCalls.delete(callerId);

                socket.emit("call_error", {
                    message: "This session is no longer available.",
                });

                io.to(callerId).emit("call_ended", {
                    endedBy: userId,
                    sessionId,
                });

                return;
            }

            const now = new Date();
            const startTime = new Date(session.scheduledAt);
            const endTime = new Date(
                startTime.getTime() + session.duration * 60 * 1000
            );

            if (now < startTime || now > endTime) {
                activeCalls.delete(userId);
                activeCalls.delete(callerId);

                socket.emit("call_error", {
                    message: "This session is outside its scheduled time.",
                });

                io.to(callerId).emit("call_ended", {
                    endedBy: userId,
                    sessionId,
                });

                return;
            }

            io.to(callerId).emit("call_answered", {
                receiverId: userId,
                answer,
                sessionId,
            });

        } catch (error) {
            console.error("Failed to authorize call answer:", error);
        }
    });



    // Exchange WebRTC ICE candidates

    socket.on("ice_candidate", ({ targetUserId, candidate, sessionId } = {}) => {
        if (
            typeof targetUserId !== "string" ||
            !/^[a-fA-F0-9]{24}$/.test(targetUserId) ||
            !candidate
        ) {
            return;
        }

        const activeCalls = app.get("activeCalls");
        const call = activeCalls.get(userId);

        if (
            !call ||
            call.peerId !== targetUserId ||
            call.sessionId !== sessionId
        ) {
            return;
        }

        io.to(targetUserId).emit("ice_candidate", {
            fromUserId: userId,
            candidate,
            sessionId,
        });
    });


    // Reject a video call

    socket.on("reject_call", ({ callerId, sessionId } = {}) => {
        if (
            typeof callerId !== "string" ||
            !/^[a-fA-F0-9]{24}$/.test(callerId)
        ) {
            return;
        }

        const activeCalls = app.get("activeCalls");
        const call = activeCalls.get(userId);

        if (
            !call ||
            call.peerId !== callerId ||
            call.sessionId !== sessionId
        ) {
            return;
        }

        activeCalls.delete(userId);
        activeCalls.delete(callerId);

        io.to(callerId).emit("call_rejected", {
            rejectedBy: userId,
            sessionId,
        });
    });


    // End a video call

    socket.on("end_call", ({ targetUserId, sessionId } = {}) => {
        if (
            typeof targetUserId !== "string" ||
            !/^[a-fA-F0-9]{24}$/.test(targetUserId)
        ) {
            return;
        }

        const activeCalls = app.get("activeCalls");
        const call = activeCalls.get(userId);

        if (
            !call ||
            call.peerId !== targetUserId ||
            call.sessionId !== sessionId
        ) {
            return;
        }

        activeCalls.delete(userId);
        activeCalls.delete(targetUserId);

        io.to(targetUserId).emit("call_ended", {
            endedBy: userId,
            sessionId,
        });
    });


    // Mark previously sent messages as delivered
    const deliverPendingMessages = async () => {
        try {
            const pendingMessages = await Message.find({
                receiver: userId,
                status: "sent",
            }).select("_id sender");

            for (const message of pendingMessages) {
                const updatedMessage = await Message.findOneAndUpdate(
                    {
                        _id: message._id,
                        status: "sent",
                    },
                    {
                        $set: { status: "delivered" },
                    },
                    { new: true }
                );

                if (updatedMessage) {
                    io.to(message.sender.toString()).emit(
                        "message_status_updated",
                        {
                            messageId: message._id.toString(),
                            status: "delivered",
                        }
                    );
                }
            }
        } catch (error) {
            console.error("Failed to update delivery status:", error);
        }
    };

    deliverPendingMessages();

    // Handle typing status
    socket.on("typing", ({ receiverId, isTyping }) => {
        if (
            typeof receiverId !== "string" ||
            !/^[a-fA-F0-9]{24}$/.test(receiverId) ||
            receiverId === userId ||
            typeof isTyping !== "boolean"
        ) {
            return;
        }

        // Notify the receiver
        socket.to(receiverId).emit("user_typing", {
            userId,
            isTyping,
        });
    });


    // Get existing connections
    let userSockets = onlineUsers.get(userId);

    if (!userSockets) {
        userSockets = new Set();
        onlineUsers.set(userId, userSockets);
    }

    // Add this socket connection
    const wasOffline = userSockets.size === 0;
    userSockets.add(socket.id);

    // Send current online users to the newly connected client
    socket.emit("online_users", Array.from(onlineUsers.keys()));

    // Notify everyone when user comes online
    if (wasOffline) {
        io.emit("user_status_changed", {
            userId,
            isOnline: true,
        });
    }

    socket.on("disconnect", () => {
        const activeSockets = onlineUsers.get(userId);

        if (activeSockets) {
            activeSockets.delete(socket.id);

            // Mark offline only after last tab disconnects
            if (activeSockets.size === 0) {
                onlineUsers.delete(userId);

                const activeCalls = app.get("activeCalls");
                const call = activeCalls.get(userId);

                if (call) {
                    activeCalls.delete(userId);
                    activeCalls.delete(call.peerId);

                    io.to(call.peerId).emit("call_ended", {
                        endedBy: userId,
                        sessionId: call.sessionId,
                    });
                }

                io.emit("user_status_changed", {
                    userId,
                    isOnline: false,
                });
            }
        }

        console.log("User disconnected:", userId);
    });
});


const PORT = process.env.PORT || 5000;

const startServer = async () => {
    await connectDB();

    server.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
    });
};

startServer();

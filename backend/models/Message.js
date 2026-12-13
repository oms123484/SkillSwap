const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema(
    {
        sender: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        receiver: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        content: {
            type: String,
            required: true,
            trim: true,
            minlength: [1, "Message cannot be empty"],
            maxlength: [2000, "Message cannot exceed 2000 characters"],
        },

        status: {
            type: String,
            enum: ["sent", "delivered", "read"],
            default: "sent",
        },
    },
    {
        timestamps: true,
    }
);

// Optimize conversation history queries
messageSchema.index({ sender: 1, receiver: 1, createdAt: -1 });

// Optimize reverse conversation queries
messageSchema.index({ receiver: 1, sender: 1, createdAt: -1 });

// Optimize inbox queries
messageSchema.index({ sender: 1, createdAt: -1 });
messageSchema.index({ receiver: 1, createdAt: -1 });

module.exports = mongoose.model("Message", messageSchema);

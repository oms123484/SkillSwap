const mongoose = require("mongoose");
const ExchangeRequest = require("./ExchangeRequest");

const sessionSchema = new mongoose.Schema(
    {
        exchangeRequest: {
            type: mongoose.Schema.ObjectId,
            ref: "ExchangeRequest",
            required: true,
        },
        teacher: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        learner: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        scheduledAt: {
            type: Date,
            required: true,
        },

        duration: {
            type: Number,
            default: 60,
        },

        status: {
            type: String,
            enum: ["scheduled", "completed", "cancelled"],
            default: "scheduled",
        },
    },
    { timestamps: true }
);

module.exports = mongoose.model("Session", sessionSchema);
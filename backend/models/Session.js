const mongoose = require("mongoose");
const ExchangeRequest = require("./ExchangeRequest");

const sessionSchema = new mongoose.Schema(
    {
        exchangeRequest: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "ExchangeRequest",
            required: true,
            unique: true,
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
            validate: {
                validator: (value) => !Number.isNaN(value.getTime()),
                message: "Please provide a valid session date",
            },
        },

        duration: {
            type: Number,
            required: true,
            min: [15, "Session duration must be at least 15 minutes"],
            max: [180, "Session duration cannot exceed 180 minutes"],
            validate: {
                validator: Number.isInteger,
                message: "Session duration must be a whole number",
            },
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
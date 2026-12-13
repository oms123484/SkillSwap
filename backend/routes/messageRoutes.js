const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");

const {
    sendMessage,
    getConversation,
    markMessagesAsRead,
    getInbox,
} = require("../controllers/messageController");

router.post("/send", protect, sendMessage);

router.get("/inbox", protect, getInbox);

router.get("/:userId", protect, getConversation);

router.put("/:userId/read", protect, markMessagesAsRead);


module.exports = router;

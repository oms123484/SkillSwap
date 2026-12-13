const express = require("express");
const router = express.Router();

const { sendExchangeRequest,getReceivedRequests, getSentRequests, acceptExchangeRequest, rejectExchangeRequest } = require("../controllers/exchangeController");
const protect = require("../middleware/authMiddleware");

router.post("/send", protect, sendExchangeRequest);
router.get("/received", protect, getReceivedRequests);
router.get("/sent",protect,getSentRequests);
router.put("/:requestId/accept",protect, acceptExchangeRequest);
router.put("/:requestId/reject",protect, rejectExchangeRequest);

module.exports = router;
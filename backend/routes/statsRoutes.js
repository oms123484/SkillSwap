const express = require("express");
const router = express.Router();

const { getHomeStats } = require("../controllers/statsController");

router.get("/", getHomeStats);

module.exports = router;
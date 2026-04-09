const express = require("express");
const router = express.Router();
const User = require("../models/User");

// UPDATE BILL SETTINGS
router.put("/bill-settings", async (req, res) => {
  try {
    const userId = req.user.id;

    const { billPrefix, billStartNumber } = req.body;

    const user = await User.findByIdAndUpdate(
      userId,
      { billPrefix, billStartNumber },
      { new: true }
    );

    res.json(user);
  } catch (err) {
    res.status(500).json({ error: "Update failed" });
  }
});

// GET SETTINGS
router.get("/settings", async (req, res) => {
  const user = await User.findById(req.user.id);
  res.json(user);
});

module.exports = router;
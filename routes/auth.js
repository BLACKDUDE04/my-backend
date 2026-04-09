const router = require("express").Router();
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const auth = require("../authMiddleware.js");

require("dotenv").config();

/* ================= LOGIN ================= */
router.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body;

    const user = await User.findOne({ username: username.toLowerCase() });
    if (!user) return res.status(400).json("Invalid login credentials");

    if (!user.active) {
      return res.status(403).json("Account disabled. Contact admin.");
    }

    const validPass = await bcrypt.compare(password, user.password);
    if (!validPass) return res.status(400).json("Invalid login credentials");

    // ✅ DEVICE LIMIT CHECK
    const maxDevices = user.screenCount || 1;
    const currentDevices = user.activeSessions || 0;

    if (currentDevices >= maxDevices) {
      return res.status(403).json("Device limit reached. Contact admin.");
    }

    // ✅ INCREMENT SESSION COUNT
    await User.findByIdAndUpdate(user._id, {
      $inc: { activeSessions: 1 },
      loggedIn: true
    });

    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );
    // 🔥 EMIT EVENT
    const io = req.app.get("io");
    io.emit("usersUpdated");
    res.json({
      token,
      role: user.role,
      user: {
        username: user.username,
        shopName: user.shopName,
        address: user.address,
        role: user.role
      }
    });

  } catch (err) {
    console.error(err);
    res.status(500).json("Internal Server Error");
  }
});
/* ================= GET CURRENT USER ================= */
router.get("/user", auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
      .select("username role shopName address");

    if (!user) return res.status(404).json({ error: "User not found" });

    res.json({
      id: user._id,
      name: user.username,
      role: user.role,
      shopName: user.shopName,
      address: user.address
    });

  } catch (err) {
    res.status(500).json({ error: "Failed to fetch user" });
  }
});

/* ================= LOGOUT ================= */
router.post("/logout", async (req, res) => {
  try {
    let userId;

    // ✅ from middleware
    if (req.user) {
      userId = req.user.id;
    }

    // ✅ from header
    else if (req.headers.authorization) {
      const token = req.headers.authorization.split(" ")[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      userId = decoded.id;
    }

    // ✅ from sendBeacon body
    else if (req.body?.token) {
      const decoded = jwt.verify(req.body.token, process.env.JWT_SECRET);
      userId = decoded.id;
    }

    if (!userId) return res.json({ success: true });

    const user = await User.findById(userId);
    if (!user) return res.json({ success: true });

    // ✅ prevent negative
    if (user.activeSessions > 0) {
      user.activeSessions -= 1;
    }

    // ✅ fix loggedIn logic
    user.loggedIn = user.activeSessions > 0;

    await user.save();

    // 🔥 REAL-TIME UPDATE
    req.app.get("io").emit("usersUpdated");

    res.json({ success: true });

  } catch (err) {
    console.error(err);
    res.json({ success: true });
  }
});

module.exports = router;
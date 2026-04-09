const router = require("express").Router();
const bcrypt = require("bcrypt");
const User = require("../models/User");
const auth = require("../authMiddleware");

/**
 * Middleware to restrict access to Admins only
 */
const isAdmin = (req, res, next) => {
  if (req.user && req.user.role === "admin") {
    next();
  } else {
    res.status(403).json({ message: "Access denied: Administrative privileges required." });
  }
};

// --- 1. GET CURRENT USER PROFILE (For Isolation) ---
// This allows each user to load their specific interface settings
router.get("/profile", auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");
    if (!user) return res.status(404).json("User not found");
    res.json(user);
  } catch (err) {
    res.status(500).json("Error fetching profile");
  }
});

// --- 2. GET ALL USERS (Admin Only) ---
router.get("/users", auth, isAdmin, async (req, res) => {
  try {
    const users = await User.find().select("-password").sort({ createdAt: -1 });
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch user directory" });
  }
});

// --- 3. EXPLICIT ENABLE/DISABLE ROUTES ---

// ENABLE: Grant terminal access
router.put("/enable/:id", auth, isAdmin, async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(req.params.id, { active: true }, { new: true });
    if (!user) return res.status(404).json("Terminal node not found");
    const io = req.app.get("io");
io.emit("usersUpdated");
    res.json({ message: "Access Authorized" });
  } catch (err) {
    res.status(500).json("Error enabling user");
  }
});

// DISABLE: Revoke terminal access
router.put("/disable/:id", auth, isAdmin, async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { active: false },
      { new: true }
    );

    if (!user) return res.status(404).json("Terminal node not found");

    const io = req.app.get("io");

    // 🔥 refresh admin UI
    io.emit("usersUpdated");

    // 🔥 force logout that user (optional but powerful)
    io.to(user._id.toString()).emit("forceLogout");

    res.json({ message: "Access Revoked & User Logged Out" });
  } catch (err) {
    res.status(500).json("Error disabling user");
  }
});

// --- 4. CREATE NEW ISOLATED USER ---
router.post("/create-user", auth, isAdmin, async (req, res) => {
  try {
    const { username, password, shopName, address } = req.body;
    
    if (!username || !password) {
      return res.status(400).json("Username and password are required");
    }

    const existing = await User.findOne({ username: username.toLowerCase() });
    if (existing) return res.status(400).json("This username is already registered");

    // Optimized for KVM multi-core server processing
    const saltRounds = 12; 
    const hashed = await bcrypt.hash(password, saltRounds);

    const newUser = await User.create({
      username: username.toLowerCase(),
      password: hashed,
      // Default to KVM branding if no shop name is provided
      shopName: shopName || "Hardware Hub",
      address: address || "Authorized Dealer Address",
      role: "user",
      active: true,
      loggedIn: false
    });
    const io = req.app.get("io");
io.emit("usersUpdated");

    const userResponse = newUser.toObject();
    delete userResponse.password;

    res.status(201).json({ message: "User successfully onboarded", user: userResponse });
  } catch (err) {
    res.status(500).json({ error: "System error during user creation" });
  }
});

// --- 5. UPDATE SCREEN ALLOCATION ---
router.put("/update-screens/:id", auth, isAdmin, async (req, res) => {
  const count = parseInt(req.body.screenCount);
  const user = await User.findByIdAndUpdate(
    req.params.id,
    { screenCount: count },
    { new: true }
  );
  const io = req.app.get("io");
io.emit("usersUpdated");
  res.json(user);
});

// DELETE USER
router.delete("/delete-user/:id", auth, isAdmin, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) return res.status(404).json("User not found");

    if (user.role === "admin") {
      return res.status(403).json("Cannot delete admin");
    }

    await User.findByIdAndDelete(req.params.id);
    const io = req.app.get("io");
    io.emit("usersUpdated");
    res.json({ message: "User deleted successfully" });
  } catch (err) {
    res.status(500).json("Error deleting user");
  }
});

// --- 6. UPDATE ACTIVE SESSIONS (ADMIN ONLY) ---
router.put("/update-sessions/:id", auth, isAdmin, async (req, res) => {
  try {
    const count = parseInt(req.body.activeSessions);

    if (count < 0) {
      return res.status(400).json("Sessions cannot be negative");
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { activeSessions: count },
      { new: true }
    ).select("-password");
    
    if (!user) return res.status(404).json("User not found");
    const io = req.app.get("io"); 
    io.emit("usersUpdated");
    res.json({ message: "Active sessions updated", user });
  } catch (err) {
    res.status(500).json("Error updating sessions");
  }
});

router.put("/toggle-access/:id", auth, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    user.active = !user.active;
    await user.save();

    // 🔥 EMIT EVENT
    const io = req.app.get("io");
    io.emit("usersUpdated");

    res.json(user);
  } catch (err) {
    res.status(500).json("Error");
  }
});
module.exports = router;
const express = require("express");
const Advertisement = require("../models/Advertisement");
const auth = require("../authMiddleware");
const multer = require("multer");
const path = require("path");

const router = express.Router();

// --- Storage Configuration ---
const storage = multer.diskStorage({
  destination: "./uploads/ads/",
  filename: (req, file, cb) => {
    cb(null, `kvm_ad_${Date.now()}${path.extname(file.originalname)}`);
  }
});

const upload = multer({ storage });

// @route   GET /api/ads
// @desc    Get all active advertisements for the dashboard
router.get("/", async (req, res) => {
  try {
    // Fetches all active ads, sorted by priority
    const ads = await Advertisement.find({ active: true }).sort({ priority: -1 });
    res.json(ads);
  } catch (err) {
    res.status(500).json({ message: "Error fetching advertisements" });
  }
});

// @route   POST /api/ads/upload
// @desc    Upload a new hardware promotion (Admin Only)
router.post("/upload", auth, upload.single("image"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json("No image provided");

    const newAd = await Advertisement.create({
      imageUrl: `/uploads/ads/${req.file.filename}`,
      title: req.body.title || "KVM Hardware Special",
      targetUrl: req.body.targetUrl || "#",
      priority: req.body.priority || 0,
      active: true
    });

    res.status(201).json({ message: "Promotion published", ad: newAd });
  } catch (err) {
    res.status(500).json({ message: "Upload failed" });
  }
});

// @route   DELETE /api/ads/:id
// @desc    Remove an old advertisement
router.delete("/:id", auth, async (req, res) => {
  try {
    await Advertisement.findByIdAndDelete(req.params.id);
    res.json("Advertisement removed from system");
  } catch (err) {
    res.status(500).json("Error deleting ad");
  }
});

module.exports = router;
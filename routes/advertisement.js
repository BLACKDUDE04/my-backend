const router = require("express").Router();
const auth = require("../authMiddleware");
const Advertisement = require("../models/Advertisement");
const multer = require("multer");
const fs = require("fs"); 
const path = require("path"); 

// --- 1. ENHANCED STORAGE CONFIGURATION ---
// Optimized for KVM server file systems to prevent file name collisions
const storage = multer.diskStorage({
  destination: function(req, file, cb){
    const dir = "./uploads/ads/";
    // Ensure directory exists to prevent KVM server crashes
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: function(req, file, cb){
    // Clean filename to prevent shell injection or path traversal
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1E9);
    cb(null, "kvm-promo-" + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage,
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB limit for high-res KVM hardware photos
});

// --- 2. ADMIN UPLOAD ---
router.post("/upload", auth, upload.single("image"), async (req, res) => {
  try {
    if (req.user.role !== "admin") return res.status(403).json("Access denied");
    if (!req.file) return res.status(400).json("No image file uploaded");

    // Saving path relative to the root for easier frontend serving
    const ad = await Advertisement.create({ 
      imageUrl: `/uploads/ads/${req.file.filename}`,
      active: true 
    });
     const io = req.app.get("io");
    io.emit("adsUpdated");
     return res.json({ success: true, ad });
  } catch (err) {
    res.status(500).json("Server error during upload");
  }
});

// --- 3. GET ACTIVE ADS (GLOBAL) ---
// All users see these ads, but they are managed solely by admin
router.get("/", async (req, res) => {
  try {
    const ads = await Advertisement.find({ active: true }).sort({ createdAt: -1 });
    res.json(ads);
  } catch (err) {
    res.status(500).json("Error fetching promotions");
  }
});

// --- 4. SECURE DELETE ---
router.delete("/:id", auth, async (req, res) => {
  if (req.user.role !== "admin") return res.status(403).json("Access denied");

  try {
    const ad = await Advertisement.findById(req.params.id);
    if (!ad) return res.status(404).json("Advertisement not found");

    // Safe File Deletion logic
    // We resolve the path correctly relative to the current directory
    const fullPath = path.join(__dirname, "..", ad.imageUrl);
    
    if (fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
    }

    await Advertisement.findByIdAndDelete(req.params.id);
    req.app.get("io").emit("adsUpdated");
    res.json("Promotion and file removed successfully");
  } catch (err) {
    console.error("Delete Error:", err);
    res.status(500).json("Error during deletion sequence");
  }
});

module.exports = router;
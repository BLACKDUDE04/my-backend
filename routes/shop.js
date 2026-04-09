import { Router } from "express";
import auth from "../authMiddleware.js";
import Shop from "../models/Shop.js";

const router = Router();

/* ================= GET SHOP ================= */
router.get("/", auth, async (req, res) => {
  try {
    let shop = await Shop.findOne({ user: req.user.id });

    // Auto-create shop if not exists
    if (!shop) {
      shop = await Shop.create({
        user: req.user.id
      });
    }

    res.json(shop);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "System error retrieving shop profile" });
  }
});

/* ================= UPDATE SHOP ================= */
router.put("/", auth, async (req, res) => {
  try {
    const { name, address, logo } = req.body;

    if (!name) {
      return res.status(400).json({ error: "Business name is required" });
    }

    const shop = await Shop.findOneAndUpdate(
      { user: req.user.id },
      {
        $set: {
          name,
          address,
          logo
        }
      },
      {
        new: true,
        upsert: true,
        runValidators: true
      }
    );

    res.json({
      message: "Shop updated successfully",
      shop
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update shop" });
  }
});

export default router;
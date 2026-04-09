import { Router } from "express";
import auth from "../authMiddleware.js";
import Inventory from "../models/Inventory.js";

const router = Router();

/* ================= GET ALL STOCK ================= */
router.get("/", auth, async (req, res) => {
  try {
    const items = await Inventory.find({ user: req.user.id }).sort({ createdAt: -1 });
    res.json(items);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


/* ================= ADD STOCK ================= */
router.post("/add", auth, async (req, res) => {
  try {
    let { name, quantity, unit, price } = req.body;

    if (!name) return res.status(400).json({ error: "Name required" });

    const newItem = await Inventory.create({
      user: req.user.id,
      name: name.trim(),
      quantity: Number(quantity || 0),
      unit,
      price: Number(price || 0)
    });

    const io = req.app.get("io");
    io.emit("inventoryUpdated");

    res.status(201).json(newItem);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


/* ================= DEDUCT STOCK ================= */
router.post("/deduct", auth, async (req, res) => {
  try {
    const { items } = req.body;

    if (!items || !items.length) {
      return res.status(400).json({ error: "No items provided" });
    }

    for (const item of items) {
      const stockItem = await Inventory.findOne({
        user: req.user.id,
        name: item.name.trim()
      });

      if (!stockItem) {
        return res.status(404).json({
          error: `Item "${item.name}" not found`
        });
      }

      const deductQty = Math.abs(Number(item.quantity || 0));

      if (stockItem.quantity < deductQty) {
        return res.status(400).json({
          error: `Insufficient stock for ${item.name}`
        });
      }

      await Inventory.findOneAndUpdate(
        { user: req.user.id, name: item.name.trim() },
        { $inc: { quantity: -deductQty } }
      );
    }

    const io = req.app.get("io");
    io.emit("inventoryUpdated");

    res.json({ message: "Stock updated successfully" });

  } catch (err) {
    res.status(500).json({ error: "Failed to deduct stock: " + err.message });
  }
});


/* ================= UPDATE STOCK ================= */
router.put("/update/:id", auth, async (req, res) => {
  try {
    const { name, quantity, unit, price } = req.body;

    if (!name) {
      return res.status(400).json({ error: "Name required" });
    }

    const updatedItem = await Inventory.findOneAndUpdate(
      { _id: req.params.id, user: req.user.id },
      {
        name: name.trim(),
        quantity: Number(quantity || 0),
        unit,
        price: Number(price || 0)
      },
      { new: true, runValidators: true }
    );

    if (!updatedItem) {
      return res.status(404).json({ error: "Item not found" });
    }

    const io = req.app.get("io");
    io.emit("inventoryUpdated");

    res.json(updatedItem);

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


/* ================= DELETE STOCK ================= */
router.delete("/delete/:id", auth, async (req, res) => {
  try {
    const deletedItem = await Inventory.findOneAndDelete({
      _id: req.params.id,
      user: req.user.id
    });

    if (!deletedItem) {
      return res.status(404).json({ error: "Item not found" });
    }

    const io = req.app.get("io");
    io.emit("inventoryUpdated");

    res.json({ message: "Stock deleted successfully" });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
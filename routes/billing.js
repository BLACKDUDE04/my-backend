import { Router } from "express";
import authMiddleware from "../authMiddleware.js";
import Bill from "../models/Bill.js";
import Inventory from "../models/Inventory.js";
import Counter from "../models/Counter.js";
import User from "../models/User.js";

const auth = authMiddleware.default || authMiddleware;
const router = Router();

/* ================= CREATE BILL ================= */
router.post("/create", auth, async (req, res) => {
  try {
    const { items, type, freight = 0, roundOff = 0 } = req.body;
    const userId = req.user.id;

    if (!items || !items.length) {
      return res.status(400).json({ error: "No items provided" });
    }

    const normalizedType = type?.toLowerCase();

    const user = await User.findById(userId);
    const prefix = user.billPrefix || "MFG";
    const startNumber = user.billStartNumber || 1;

    const year = new Date().getFullYear();

    /* ================= COUNTER ================= */
    let counter = await Counter.findOne({ user: userId });

    if (!counter) {
      counter = await Counter.create({
        user: userId,
        seq: startNumber - 1
      });
    }

    counter.seq += 1;
    await counter.save();

    const billNumber = `${prefix}-${year}-${String(counter.seq).padStart(3, "0")}`;

    /* ================= TOTAL ================= */
    const total = items.reduce(
      (acc, i) =>
        acc + Number(i.price || 0) * Number(i.quantity || 0),
      0
    );

    const finalTotal =
      total + Number(freight || 0) + Number(roundOff || 0);

    /* ================= STOCK CHECK ================= */
    if (normalizedType === "bill") {
      for (const item of items) {
        const stockItem = await Inventory.findOne({
          user: userId,
          name: item.name.trim()
        });

        if (!stockItem) {
          return res.status(404).json({
            error: `Item "${item.name}" not found`
          });
        }

        if (stockItem.quantity < item.quantity) {
          return res.status(400).json({
            error: `Insufficient stock for ${item.name}`
          });
        }
      }

      /* ================= DEDUCT STOCK ================= */
      for (const item of items) {
        await Inventory.findOneAndUpdate(
          { user: userId, name: item.name.trim() },
          { $inc: { quantity: -Math.abs(Number(item.quantity)) } }
        );
      }
    }

    /* ================= CREATE BILL ================= */
    const bill = await Bill.create({
      ...req.body,
      user: userId,
      billNumber,
      total,
      finalTotal
    });

    const io = req.app.get("io");
    io.emit("billsUpdated");
    io.emit("inventoryUpdated");

    res.status(201).json(bill);

  } catch (err) {
    console.error("CREATE ERROR:", err);
    res.status(500).json({ error: err.message });
  }
});


/* ================= UPDATE BILL ================= */
router.put("/update/:id", auth, async (req, res) => {
  try {
    const { items, type } = req.body;
    const userId = req.user.id;

    const normalizedType = type?.toLowerCase();

    const oldBill = await Bill.findOne({
      _id: req.params.id,
      user: userId
    });

    if (!oldBill) {
      return res.status(404).json({ error: "Bill not found" });
    }

    /* ================= REVERT OLD STOCK ================= */
    if (oldBill.type?.toLowerCase() === "bill") {
      for (const item of oldBill.items || []) {
        await Inventory.findOneAndUpdate(
          { user: userId, name: item.name.trim() },
          { $inc: { quantity: Math.abs(Number(item.quantity)) } }
        );
      }
    }

    /* ================= APPLY NEW STOCK ================= */
    if (normalizedType === "bill" && items) {
      for (const item of items) {
        const stockItem = await Inventory.findOne({
          user: userId,
          name: item.name.trim()
        });

        if (!stockItem) {
          return res.status(404).json({
            error: `Item "${item.name}" not found`
          });
        }

        if (stockItem.quantity < item.quantity) {
          return res.status(400).json({
            error: `Insufficient stock for ${item.name}`
          });
        }
      }

      for (const item of items) {
        await Inventory.findOneAndUpdate(
          { user: userId, name: item.name.trim() },
          { $inc: { quantity: -Math.abs(Number(item.quantity)) } }
        );
      }
    }

    /* ================= UPDATE BILL ================= */
    const updatedBill = await Bill.findOneAndUpdate(
      { _id: req.params.id, user: userId },
      { ...req.body },
      { new: true, runValidators: true }
    );

    const io = req.app.get("io");
    io.emit("billsUpdated");
    io.emit("inventoryUpdated");

    res.json(updatedBill);

  } catch (err) {
    console.error("UPDATE ERROR:", err);
    res.status(500).json({ error: err.message });
  }
});


/* ================= DELETE BILL ================= */
router.delete("/delete/:id", auth, async (req, res) => {
  try {
    const userId = req.user.id;

    const bill = await Bill.findOne({
      _id: req.params.id,
      user: userId
    });

    if (!bill) {
      return res.status(404).json({ error: "Record not found" });
    }

    /* ================= RESTORE STOCK ================= */
    if (bill.type?.toLowerCase() === "bill") {
      for (const item of bill.items || []) {
        await Inventory.findOneAndUpdate(
          { user: userId, name: item.name.trim() },
          { $inc: { quantity: Math.abs(Number(item.quantity)) } }
        );
      }
    }

    await Bill.deleteOne({ _id: req.params.id });

    const io = req.app.get("io");
    io.emit("billsUpdated");
    io.emit("inventoryUpdated");

    res.json({ msg: "Transaction deleted and stock restored." });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


/* ================= GET BILLS ================= */
router.get("/my-bills", auth, async (req, res) => {
  try {
    const bills = await Bill.find({ user: req.user.id })
      .sort({ createdAt: -1 });

    res.json(bills);

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
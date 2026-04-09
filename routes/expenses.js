import { Router } from "express";
import auth from "../authMiddleware.js";
import Expense from "../models/Expense.js";

const router = Router();

/* ================= GET USER EXPENSES ================= */
router.get("/", auth, async (req, res) => {
  try {
    const expenses = await Expense.find({ user: req.user.id }).sort({ createdAt: -1 });
    res.json(expenses);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ================= ADD EXPENSE ================= */
router.post("/add", auth, async (req, res) => {
  try {
    const { title, amount, category } = req.body;

    const expense = await Expense.create({
      user: req.user.id,
      title,
      amount: Number(amount),
      category
    });

    res.status(201).json(expense);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ================= DELETE EXPENSE ================= */
router.delete("/delete/:id", auth, async (req, res) => {
  try {
    await Expense.findOneAndDelete({
      _id: req.params.id,
      user: req.user.id
    });

    res.json({ message: "Deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
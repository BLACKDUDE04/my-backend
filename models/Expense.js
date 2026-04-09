const mongoose = require("mongoose");

const ExpenseSchema = new mongoose.Schema({
  user: {                         // ✅ ADD THIS
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  title: { type: String, required: true },
  amount: { type: Number, required: true },
  category: { 
    type: String, 
    enum: ["General", "Raw Material", "Utilities", "Salary", "Maintenance"],
    default: "General" 
  },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model("Expense", ExpenseSchema);
const mongoose = require("mongoose");

const CounterSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", unique: true },
  seq: { type: Number, default: 0 }
});

module.exports = mongoose.model("Counter", CounterSchema);
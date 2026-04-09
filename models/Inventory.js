import mongoose from "mongoose";

const InventorySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    name: { 
      type: String, 
      required: true, 
      trim: true 
    },
    quantity: { 
      type: Number, 
      required: true, 
      min: 0 
    },
    unit: { 
      type: String, 
      default: "pcs",
      trim: true
    },
    price: { 
      type: Number, 
      required: true, 
      min: 0 
    }
  },
  { timestamps: true }
);

export default mongoose.model("Inventory", InventorySchema);
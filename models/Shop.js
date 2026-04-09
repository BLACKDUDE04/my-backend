import mongoose from "mongoose";

const ShopSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true
    },
    name: {
      type: String,
      required: true,
      trim: true,
      default: "My Shop"
    },
    address: {
      type: String,
      trim: true,
      default: "Main Industrial Estate"
    },
    logo: {
      type: String, // URL or Base64
      default: null
    }
  },
  { timestamps: true }
);

export default mongoose.model("Shop", ShopSchema);
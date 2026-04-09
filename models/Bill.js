import mongoose from "mongoose";

/* ================= ITEM SCHEMA ================= */
const ItemSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  quantity: { type: Number, required: true, min: 1 },
  unit: { type: String, default: "pcs" },
  price: { type: Number, required: true, min: 0 },
  value: { type: Number, default: 0 } 
});

/* ================= BILL SCHEMA ================= */
const BillSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    billNumber: {
  type: String,
  required: true
},
// 👉 BILL SETTINGS
  billPrefix: {
    type: String,
    default: "MFG"
  },

  billStartNumber: {
    type: Number,
    default: 1
  },
    customerName: {
      type: String,
      required: true,
      trim: true,
      index: true
    },
    customerPhone: {
      type: String,
      trim: true
    },
    customerAddress: { 
      type: String,
      trim: true
    },
    items: {
      type: [ItemSchema],
      validate: v => v.length > 0
    },
    total: { type: Number, default: 0 },
    freight: { type: Number, default: 0, min: 0 },
    roundOff: { type: Number, default: 0 }, 
    finalTotal: { type: Number, default: 0 },
    payment: { type: Number, default: 0, min: 0 },

    type: {
      type: String,
      enum: ["Bill", "Quotation", "bill", "quotation"], 
      default: "Bill",
      index: true
    },

    notes: { type: String, trim: true }
  },
  { timestamps: true }
);

BillSchema.pre("save", async function () {
  if (!this.billNumber) {
    const user = await mongoose.model("User").findById(this.user);

    const prefix = user.billSettings?.prefix || "MFG";
    const startNumber = user.billSettings?.startNumber || 1;

    const count = await this.constructor.countDocuments({
      user: this.user
    });

    const number = startNumber + count;

    this.billNumber = `${prefix}-${new Date().getFullYear()}-${String(number).padStart(4, "0")}`;
  }
});

/* ================= UPDATE SAFETY ================= */
// KEEP 'next' here because this is NOT an async function
BillSchema.pre("findOneAndUpdate", async function () {
  const update = this.getUpdate();

  if (!update) return;

  // Handle both direct and $set updates
  const data = update.$set || update;

  if (data.items && Array.isArray(data.items)) {
    const total = data.items.reduce(
      (sum, i) => sum + (Number(i.price || 0) * Number(i.quantity || 0)),
      0
    );

    data.total = total;

    const freight = Number(data.freight) || 0;
    const roundOff = Number(data.roundOff) || 0;

    data.finalTotal = total + freight + roundOff;

    // Put values back correctly
    if (update.$set) {
      update.$set.total = total;
      update.$set.finalTotal = data.finalTotal;
    } else {
      update.total = total;
      update.finalTotal = data.finalTotal;
    }
  }
});
/* ================= VIRTUALS ================= */
BillSchema.virtual("status").get(function () {
  if (this.payment <= 0) return "Unpaid";
  if (this.payment < this.finalTotal) return "Partial";
  return "Paid";
});

BillSchema.virtual("balance").get(function () {
  return Math.max(this.finalTotal - this.payment, 0);
});

/* ================= INDEXES ================= */
BillSchema.index({ user: 1, createdAt: -1 });
BillSchema.index({ customerName: 1, createdAt: -1 });
/* ================= INDEX ================= */
BillSchema.index({ user: 1, billNumber: 1 }, { unique: true });

export default mongoose.model("Bill", BillSchema);
import express from "express";
import cors from "cors";
import path from "path";
import fs from "fs";
import dotenv from "dotenv";
import { fileURLToPath } from "url";
import http from "http";
import { Server } from "socket.io";

import connectDB from "./db.js";

// Routes
import authRoutes from "./routes/auth.js";
import billingRoutes from "./routes/billing.js";
import advertisementRoutes from "./routes/advertisement.js";
import adminRoutes from "./routes/admin.js";
import shopRoutes from "./routes/shop.js";
import inventoryRoutes from "./routes/inventory.js";
import expenseRoutes from "./routes/expenses.js"; 
import auth from "./authMiddleware.js";
import userRoutes from "./routes/user.js";


/* ------------------ ENV SETUP ------------------ */
dotenv.config();

/* ------------------ DIRNAME FIX (ESM) ------------------ */
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/* ------------------ DB CONNECTION ------------------ */
connectDB();

/* ------------------ APP INIT ------------------ */
const app = express();

/* ------------------ MIDDLEWARE ------------------ */
app.use(cors({
  origin: "https://multibill.netlify.app",
  credentials: true
}));
app.use(express.json({ limit: "10mb" }));


/* ------------------ UPLOAD FOLDERS ------------------ */
const uploadDirs = ["uploads", "uploads/ads", "uploads/bills"];
uploadDirs.forEach(dir => {
  const fullPath = path.join(__dirname, dir);
  if (!fs.existsSync(fullPath)) {
    fs.mkdirSync(fullPath, { recursive: true });
  }
});

/* ------------------ STATIC FILES ------------------ */
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

/* ------------------ ROUTES ------------------ */
app.use("/auth", authRoutes);
app.use("/billing", billingRoutes);
app.use("/ads", advertisementRoutes);
app.use("/admin", adminRoutes);
app.use("/shop", shopRoutes);
app.use("/inventory", inventoryRoutes);
app.use("/expenses", expenseRoutes);
app.use("/user", auth, userRoutes);

/* ------------------ HEALTH CHECK ------------------ */
app.get("/", (req, res) => {
  res.status(200).json({
    status: "online",
    system: "KVM Enterprise POS Backend",
    timestamp: new Date(),
  });
});

/* ------------------ SERVER ------------------ */
const PORT = process.env.PORT || 5000;
const server = http.createServer(app);

// 🔥 SOCKET.IO SETUP
const io = new Server(server, {
    cors: {
    origin: "https://multibill.netlify.app",
    methods: ["GET", "POST"],
  },
});

// Make io available in all routes
app.set("io", io);

io.on("connection", (socket) => {
  console.log("🔌 Client connected:", socket.id);

  // ✅ Get userId from frontend
  socket.on("registerUser", (userId) => {
    socket.join(userId); // 🔥 THIS IS THE FIX
    console.log("User joined room:", userId);
  });
});

server.listen(PORT, () => {
  console.log(`
--------------------------------------------------
🚀 KVM BACKEND SYSTEMS OPERATIONAL
📡 Port: ${PORT}
🛠️  Mode: Production / Multi-Tenant
⚡ Real-time Engine: ACTIVE
--------------------------------------------------
`);
});

const bcrypt = require("bcrypt");
const mongoose = require("mongoose");
const connectDB = require("./db");
const User = require("./models/User");

(async () => {
  await connectDB(); // 🔥 VERY IMPORTANT

  try {
    const password = await bcrypt.hash("admin123", 10);

    await User.create({
      username: "admin",
      password,
      role: "admin"
    });

    console.log("✅ Admin created");
  } catch (err) {
    console.error("❌ Error:", err.message);
  } finally {
    mongoose.connection.close();
  }
})();
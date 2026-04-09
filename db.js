const mongoose = require("mongoose");
require("dotenv").config();

/**
 * Optimized Connection Utility
 * Configured for high-concurrency environments like KVM server infrastructure.
 */
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI, {
      // Maintains a pool of connections for faster multi-user access
      maxPoolSize: 10, 
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });

    console.log(`🚀 KVM Database Systems Online: ${conn.connection.host}`);
    
    // Monitoring for connection loss
    mongoose.connection.on('disconnected', () => {
      console.log('⚠️ MongoDB disconnected! Attempting to reconnect...');
    });

  } catch (err) {
    console.error(`❌ Connection Error: ${err.message}`);
    // Exit with failure - best viewed on KVM diagnostic monitors for quick troubleshooting
    process.exit(1); 
  }
};

module.exports = connectDB;
const mongoose = require("mongoose");

const UserSchema = new mongoose.Schema({
  username: { 
    type: String, 
    required: true, 
    unique: true,
    trim: true,
    lowercase: true 
  },
  password: { 
    type: String, 
    required: true 
  },
  role: { 
    type: String, 
    enum: ["admin", "user"], 
    default: "user" 
  },
  prefix: {
    type: String,
    default: "MFG",
    trim: true
  },
  // Business Context
  shopName: { 
    type: String, 
    default: "Hardware Branch" 
  },
  // Access Control
  active: { 
    type: Boolean, 
    default: true 
  },
  loggedIn: { 
    type: Boolean, 
    default: false 
  },
  // Security Auditing
  lastLogin: { 
    type: Date 
  },
  failedAttempts: { 
    type: Number, 
    default: 0 
  },
    // SCREEN CONTROL
  screenCount: { type: Number, default: 1 },

  // ACTIVE SESSIONS
  activeSessions: { type: Number, default: 0 }
}, { 
  timestamps: true // Automatically manages createdAt and updatedAt
});

// Pre-save hook example for password hashing (if using bcrypt)
// UserSchema.pre('save', async function(next) { ... });

module.exports = mongoose.model("User", UserSchema);
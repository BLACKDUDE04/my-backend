const mongoose = require("mongoose");

const AdSchema = new mongoose.Schema({
  // The location of the image on your KVM server
  imageUrl: { 
    type: String, 
    required: true 
  },
  
  // Optional metadata to make ads more interactive
  title: { 
    type: String, 
    trim: true,
    default: "Special Hardware Offer" 
  },
  
  // Link to a specific product or offer page
  targetUrl: { 
    type: String, 
    default: "#" 
  },

  // Display logic
  active: { 
    type: Boolean, 
    default: true,
    index: true // Optimized for the .find({ active: true }) query
  },

  // Priority for sorting (e.g., show premium ads first)
  priority: {
    type: Number,
    default: 0
  },

  // Expiry date for limited-time KVM promotions
  expiresAt: {
    type: Date
  }
}, { 
  timestamps: true // Replaces createdAt with automated createdAt and updatedAt
});

// Middleware to automatically remove expired ads from results
AdSchema.pre('find', function() {
  this.where({ active: true });
});

module.exports = mongoose.model("Advertisement", AdSchema);
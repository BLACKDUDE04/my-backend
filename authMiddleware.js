const jwt = require("jsonwebtoken");
require("dotenv").config();

module.exports = function(req, res, next) {
  const authHeader = req.headers.authorization;

  // 1. Initial Check: Is the hardware sending an authorization header?
  if (!authHeader) {
    return res.status(401).json({ error: "Access Denied: No credentials provided" });
  }

  // 2. Token Extraction: Supports standard 'Bearer <token>' format
  const token = authHeader.startsWith("Bearer ") ? authHeader.split(" ")[1] : authHeader;

  if (!token) {
    return res.status(401).json({ error: "Access Denied: Token missing" });
  }

  try {
    // 3. Verification: Validates against your KVM server's secret key
    const verified = jwt.verify(token, process.env.JWT_SECRET);

    /**
     * 4. Multi-Tenant Standardization
     * We ensure req.user.id is always available, whether the token
     * payload used '_id' or 'id'. This prevents "undefined" errors 
     * in your isolated billing queries.
     */
    req.user = {
      id: verified.id || verified._id,
      role: verified.role
    };

    next();
  } catch (err) {
    // 4. Detailed Error Handling for Debugging
    if (err.name === "TokenExpiredError") {
      return res.status(401).json({ error: "Session Expired. Please login again." });
    }
    res.status(401).json({ error: "Invalid Security Token" });
  }
};
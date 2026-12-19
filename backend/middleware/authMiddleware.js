const jwt = require("jsonwebtoken");

function verifyAdmin(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      message: "Authentication required. Please log in.",
    });
  }

  const { secret } = require("../authConfig");
  if (!secret) return res.status(503).json({ message: "Admin authentication is not configured." });
  const token = authHeader.slice(7);

  try {
    const decoded = jwt.verify(token, secret, { algorithms: ["HS256"] });

    if (decoded.role !== "admin") {
      return res.status(403).json({
        message: "Access denied. Admin privileges required.",
      });
    }

    req.admin = decoded;
  } catch (error) {
    return res.status(401).json({
      message: "Invalid or expired authentication token.",
    });
  }
  next();
}

module.exports = verifyAdmin;

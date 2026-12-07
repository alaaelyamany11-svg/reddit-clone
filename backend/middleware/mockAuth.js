// TEMPORARY: fake login until Member 1's real JWT middleware is ready.
// In Postman, send a header:   x-user-id: <some user's _id>
const mongoose = require("mongoose");

function requireAuth(req, res, next) {
  const userId = req.header("x-user-id");

  // No id, or not a valid MongoDB id → treat as not logged in
  if (!userId || !mongoose.isValidObjectId(userId)) {
    return res.status(401).json({ message: "Not logged in" });
  }

  // Attach the user to the request so controllers can use req.user._id
  req.user = { _id: userId };
  next();
}

module.exports = { requireAuth };
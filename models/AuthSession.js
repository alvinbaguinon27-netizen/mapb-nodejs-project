const mongoose = require("mongoose");

const authSessionSchema = new mongoose.Schema(
  {
    tokenHash: { type: String, required: true, unique: true },
    email: { type: String, required: true },
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
  },
  { collection: "auth_sessions" }
);

module.exports = mongoose.model("AuthSession", authSessionSchema);

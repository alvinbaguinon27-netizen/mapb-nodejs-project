const crypto = require("crypto");
const { promisify } = require("util");
const express = require("express");
const AuthSession = require("../models/AuthSession");
const {
  SESSION_COOKIE,
  getSessionToken,
  hashToken,
  sessionCookieClearOptions,
  sessionCookieOptions,
} = require("../middleware/auth");

const router = express.Router();
const scrypt = promisify(crypto.scrypt);
const SESSION_LIFETIME_MS = 8 * 60 * 60 * 1000;
const loginAttempts = new Map();

async function passwordsMatch(attempt, configuredPassword) {
  const salt = process.env.SESSION_SECRET;
  const [attemptHash, configuredHash] = await Promise.all([
    scrypt(attempt, salt, 64),
    scrypt(configuredPassword, salt, 64),
  ]);
  return crypto.timingSafeEqual(attemptHash, configuredHash);
}

function isThrottled(ip) {
  const entry = loginAttempts.get(ip);
  if (!entry) return false;
  if (entry.blockedUntil && entry.blockedUntil > Date.now()) return true;
  if (entry.blockedUntil && entry.blockedUntil <= Date.now()) loginAttempts.delete(ip);
  return false;
}

function recordFailedLogin(ip) {
  const entry = loginAttempts.get(ip) || { count: 0 };
  entry.count += 1;
  if (entry.count >= 5) entry.blockedUntil = Date.now() + 15 * 60 * 1000;
  loginAttempts.set(ip, entry);
}

router.post("/login", async (req, res, next) => {
  try {
    const ip = req.ip;
    if (isThrottled(ip)) {
      return res.status(429).json({ message: "Too many login attempts. Try again in 15 minutes." });
    }

    const { email, password } = req.body || {};
    const adminEmail = process.env.ADMIN_EMAIL;
    const adminPassword = process.env.ADMIN_PASSWORD;
    const sessionSecret = process.env.SESSION_SECRET;
    if (!adminEmail || !adminPassword || adminPassword.length < 12 || !sessionSecret || sessionSecret.length < 32) {
      return res.status(503).json({ message: "Login is not configured. Set ADMIN_EMAIL, an ADMIN_PASSWORD of at least 12 characters, and a SESSION_SECRET of at least 32 characters." });
    }

    const emailMatches = typeof email === "string" &&
      email.trim().toLowerCase() === adminEmail.trim().toLowerCase();
    const passwordMatches = typeof password === "string"
      ? await passwordsMatch(password, adminPassword)
      : false;

    if (!emailMatches || !passwordMatches) {
      recordFailedLogin(ip);
      return res.status(401).json({ message: "Email or password is incorrect." });
    }

    loginAttempts.delete(ip);
    const token = crypto.randomBytes(32).toString("base64url");
    await AuthSession.create({
      tokenHash: hashToken(token),
      email: adminEmail.trim().toLowerCase(),
      expiresAt: new Date(Date.now() + SESSION_LIFETIME_MS),
    });
    res.cookie(SESSION_COOKIE, token, sessionCookieOptions());
    res.status(200).json({ message: "Logged in successfully." });
  } catch (error) {
    next(error);
  }
});

router.post("/logout", async (req, res, next) => {
  try {
    const token = getSessionToken(req);
    if (token) await AuthSession.deleteOne({ tokenHash: hashToken(token) });
    res.clearCookie(SESSION_COOKIE, sessionCookieClearOptions());
    res.status(200).json({ message: "Logged out successfully." });
  } catch (error) {
    next(error);
  }
});

module.exports = router;

const crypto = require("crypto");
const AuthSession = require("../models/AuthSession");

const SESSION_COOKIE = "campus_portal_session";

function sessionCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 8 * 60 * 60 * 1000,
  };
}

function sessionCookieClearOptions() {
  const options = sessionCookieOptions();
  delete options.maxAge;
  return options;
}

function getSessionToken(req) {
  const cookies = req.headers.cookie || "";
  const entry = cookies.split(";").map((part) => part.trim())
    .find((part) => part.startsWith(`${SESSION_COOKIE}=`));
  return entry ? decodeURIComponent(entry.slice(SESSION_COOKIE.length + 1)) : null;
}

function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

async function requireAuth(req, res, next) {
  try {
    const token = getSessionToken(req);
    if (token) {
      const session = await AuthSession.findOne({
        tokenHash: hashToken(token),
        expiresAt: { $gt: new Date() },
      }).lean();
      if (session) {
        req.auth = { email: session.email };
        return next();
      }
    }

    res.clearCookie(SESSION_COOKIE, sessionCookieClearOptions());
    if (req.path.startsWith("/api/")) {
      return res.status(401).json({ message: "Please log in to continue." });
    }
    return res.redirect("/login");
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  SESSION_COOKIE,
  getSessionToken,
  hashToken,
  requireAuth,
  sessionCookieClearOptions,
  sessionCookieOptions,
};

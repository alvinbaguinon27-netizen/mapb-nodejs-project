const express = require("express");
const mongoose = require("mongoose");
const path = require("path");
const studentRoutes = require("./routes/StudentRoutes");
const teacherRoutes = require("./routes/TeacherRoutes");
const authRoutes = require("./routes/AuthRoutes");
const { requireAuth } = require("./middleware/auth");
const Student = require("./models/Student");
const Teacher = require("./models/Teacher");

try {
  process.loadEnvFile();
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}

const app = express();
const PORT = 3000;

app.use(express.json());

app.use((req, res, next) => {
  res.set("X-Content-Type-Options", "nosniff");
  res.set("X-Frame-Options", "DENY");
  res.set("Referrer-Policy", "no-referrer");
  res.set("Cache-Control", "no-store");
  if (process.env.NODE_ENV === "production") {
    res.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }
  console.log(`${req.method} ${req.originalUrl}`);
  next();
});

app.get(["/login", "/login.html"], (req, res) => {
  res.sendFile(path.join(__dirname, "public", "login.html"));
});
app.get("/portal.css", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "portal.css"));
});
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "login.html"));
});
app.use("/api/auth", authRoutes);
app.use(requireAuth);
app.get("/students", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});
app.use(express.static(path.join(__dirname, "public")));

app.get("/home", (req, res) => {
  res.redirect("/students");
});
app.get("/teachers", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "teachers.html"));
});
app.use("/api/students", studentRoutes);
app.use("/api/teachers", teacherRoutes);

app.use((req, res) => {
  res.status(404).json({ message: "Unknown endpoint" });
});

app.use((error, req, res, next) => {
  console.error("Request failed:", error.message);
  if (res.headersSent) return next(error);
  res.status(500).json({ message: "Internal server error" });
});

async function startServer() {
  try {
    if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD || process.env.ADMIN_PASSWORD.length < 12 ||
        !process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32) {
      throw new Error("Configure ADMIN_EMAIL, an ADMIN_PASSWORD of at least 12 characters, and a SESSION_SECRET of at least 32 characters in .env");
    }
    const mongoUri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/StudentDb";
    await mongoose.connect(mongoUri);
    console.log("Connected to MongoDB");
    await Student.renumberStudents();
    await Teacher.renumberTeachers();

    app.listen(PORT, () => {
      console.log(`Server is running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Startup failed:", error.message);
    process.exitCode = 1;
  }
}

startServer();

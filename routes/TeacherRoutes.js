const express = require("express");
const mongoose = require("mongoose");
const Teacher = require("../models/Teacher");

const router = express.Router();

function validTeacherFields({ name, email, subject } = {}) {
  return typeof name === "string" && !!name.trim() &&
    typeof email === "string" && !!email.trim() &&
    typeof subject === "string" && !!subject.trim();
}

router.get("/", async (req, res) => {
  try {
    const teachers = await Teacher.find().sort({ id: 1 });
    res.status(200).json(teachers);
  } catch (error) {
    res.status(500).json({ message: "Error retrieving teachers", error: error.message });
  }
});

router.get("/number/:teacherId", async (req, res) => {
  const teacherId = Number(req.params.teacherId);
  if (!Number.isSafeInteger(teacherId) || teacherId < 1) {
    return res.status(400).json({ message: "Enter a valid numeric teacher ID" });
  }

  try {
    const teacher = await Teacher.findOne({ id: teacherId });
    if (!teacher) return res.status(404).json({ message: "Teacher not found" });
    res.status(200).json(teacher);
  } catch (error) {
    res.status(500).json({ message: "Error retrieving teacher", error: error.message });
  }
});

router.post("/", async (req, res) => {
  if (!validTeacherFields(req.body)) {
    return res.status(400).json({ message: "Name, email, and subject are required." });
  }

  try {
    const latestTeacher = await Teacher.findOne().sort({ id: -1 }).select("id");
    const teacher = await Teacher.create({
      id: (latestTeacher?.id ?? 0) + 1,
      name: req.body.name.trim(),
      email: req.body.email.trim(),
      subject: req.body.subject.trim(),
    });
    res.status(201).json({ message: "Teacher added successfully", teacher });
  } catch (error) {
    if (error.code === 11000) {
      const field = error.keyPattern?.id ? "teacher ID" : "email address";
      return res.status(409).json({ message: `That ${field} is already in use.` });
    }
    res.status(400).json({ message: "Error adding teacher", error: error.message });
  }
});

router.put("/:id", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: "Invalid teacher ID" });
  }
  if (!validTeacherFields(req.body)) {
    return res.status(400).json({ message: "Name, email, and subject are required." });
  }

  try {
    const teacher = await Teacher.findByIdAndUpdate(
      req.params.id,
      {
        name: req.body.name.trim(),
        email: req.body.email.trim(),
        subject: req.body.subject.trim(),
      },
      { new: true, runValidators: true }
    );
    if (!teacher) return res.status(404).json({ message: "Teacher not found" });
    res.status(200).json({ message: "Teacher updated successfully", teacher });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "That email address is already in use." });
    }
    res.status(400).json({ message: "Error updating teacher", error: error.message });
  }
});

router.delete("/:id", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: "Invalid teacher ID" });
  }

  try {
    const teacher = await Teacher.findByIdAndDelete(req.params.id);
    if (!teacher) return res.status(404).json({ message: "Teacher not found" });
    await Teacher.renumberTeachers();
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ message: "Error deleting teacher", error: error.message });
  }
});

module.exports = router;

const express = require("express");
const mongoose = require("mongoose");
const Student = require("../models/Student");

const router = express.Router();

function isValidStudentId(id) {
  return mongoose.isValidObjectId(id);
}


router.get("/", async (req, res) => {
  try {
    const students = await Student.find().sort({ id: 1 });
    res.status(200).json(students);
  } catch (error) {
    res.status(500).json({ message: "Error retrieving students", error: error.message });
  }
});


router.get("/number/:studentId", async (req, res) => {
  const studentId = Number(req.params.studentId);
  if (!Number.isSafeInteger(studentId) || studentId < 1) {
    return res.status(400).json({ message: "Enter a valid numeric student ID" });
  }

  try {
    const student = await Student.findOne({ id: studentId });
    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }
    res.status(200).json(student);
  } catch (error) {
    res.status(500).json({ message: "Error retrieving student", error: error.message });
  }
});


router.get("/:id", async (req, res) => {
  if (!isValidStudentId(req.params.id)) {
    return res.status(400).json({ message: "Invalid student ID" });
  }

  try {
    const student = await Student.findById(req.params.id);
    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }
    res.status(200).json(student);
  } catch (error) {
    res.status(500).json({ message: "Error retrieving student", error: error.message });
  }
});


router.post("/", async (req, res) => {
  const { name, email, course, yearLevel } = req.body;
  if (
    typeof name !== "string" || !name.trim() ||
    typeof email !== "string" || !email.trim() ||
    typeof course !== "string" || !course.trim() ||
    !Number.isInteger(yearLevel) || yearLevel < 1
  ) {
    return res.status(400).json({
      message: "Name, email, course, and a valid yearLevel are required.",
    });
  }

  try {
    const latestStudent = await Student.findOne().sort({ id: -1 }).select("id");
    const student = await Student.create({
      id: (latestStudent?.id ?? 0) + 1,
      name: name.trim(),
      email: email.trim(),
      course: course.trim(),
      yearLevel,
    });
    res.status(201).json({ message: "Student added successfully", student });
  } catch (error) {
    if (error.code === 11000) {
      const field = error.keyPattern?.id ? "student ID" : "email address";
      return res.status(409).json({ message: `That ${field} is already in use.` });
    }
    res.status(400).json({ message: "Error adding student", error: error.message });
  }
});


router.put("/:id", async (req, res) => {
  if (!isValidStudentId(req.params.id)) {
    return res.status(400).json({ message: "Invalid student ID" });
  }

  const { name, email, course, yearLevel } = req.body;
  if (
    typeof name !== "string" || !name.trim() ||
    typeof email !== "string" || !email.trim() ||
    typeof course !== "string" || !course.trim() ||
    !Number.isInteger(yearLevel) || yearLevel < 1
  ) {
    return res.status(400).json({
      message: "Name, email, course, and a valid yearLevel are required.",
    });
  }

  try {
    const student = await Student.findByIdAndUpdate(
      req.params.id,
      { name: name.trim(), email: email.trim(), course: course.trim(), yearLevel },
      { new: true, runValidators: true }
    );
    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }
    res.status(200).json({ message: "Student updated successfully", student });
  } catch (error) {
    res.status(400).json({ message: "Error updating student", error: error.message });
  }
});


router.delete("/:id", async (req, res) => {
  if (!isValidStudentId(req.params.id)) {
    return res.status(400).json({ message: "Invalid student ID" });
  }

  try {
    const student = await Student.findByIdAndDelete(req.params.id);
    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }
    await Student.renumberStudents();
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ message: "Error deleting student", error: error.message });
  }
});

module.exports = router;

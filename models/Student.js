const mongoose = require("mongoose");

const studentSchema = new mongoose.Schema(
  {
    id: {
      type: Number,
      required: true,
      min: 1,
      validate: Number.isInteger,
    },
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    course: { type: String, required: true },
    yearLevel: { type: Number, required: true },
  },
  { collection: "student" }
);

studentSchema.index({ id: 1 }, { unique: true, sparse: true });

studentSchema.statics.renumberStudents = async function () {
  const students = await this.find().sort({ id: 1 }).select("_id id");

  // Move every row out of the positive ID range first. This avoids collisions
  // when an ID being assigned is still held by another row (including rows
  // with a missing ID in a sparse unique index).
  for (let index = 0; index < students.length; index += 1) {
    await this.updateOne(
      { _id: students[index]._id },
      { $set: { id: -(index + 1) } }
    );
  }

  for (let index = 0; index < students.length; index += 1) {
    await this.updateOne(
      { _id: students[index]._id },
      { $set: { id: index + 1 } }
    );
  }
};

module.exports = mongoose.model("Student", studentSchema);

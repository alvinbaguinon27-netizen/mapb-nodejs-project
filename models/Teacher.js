const mongoose = require("mongoose");

const teacherSchema = new mongoose.Schema(
  {
    id: { type: Number, required: true, min: 1, validate: Number.isInteger, unique: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, trim: true },
    subject: { type: String, required: true, trim: true },
  },
  { collection: "teacher", timestamps: true }
);

teacherSchema.statics.renumberTeachers = async function () {
  const teachers = await this.find().sort({ id: 1 }).select("_id id");

  // Stage IDs first so the unique index cannot collide while IDs are reassigned.
  for (let index = 0; index < teachers.length; index += 1) {
    await this.updateOne(
      { _id: teachers[index]._id },
      { $set: { id: -(index + 1) } }
    );
  }

  for (let index = 0; index < teachers.length; index += 1) {
    await this.updateOne(
      { _id: teachers[index]._id },
      { $set: { id: index + 1 } }
    );
  }
};

module.exports = mongoose.model("Teacher", teacherSchema);

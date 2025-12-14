// backend/src/models/counter.model.js
const mongoose = require("mongoose");

const counterSchema = new mongoose.Schema({
  _id: { type: String, required: true }, // e.g. 'student'
  seq: { type: Number, default: 0 },
});

counterSchema.statics.getNext = async function (name) {
  const updated = await this.findByIdAndUpdate(
    name,
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
  return updated.seq;
};

module.exports = mongoose.model("Counter", counterSchema);

const mongoose = require("mongoose");
const Student = require("../src/models/student.model");
const Counter = require("../src/models/counter.model");

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  const last = await Student.findOne({ studentId: { $exists: true } })
    .sort({ studentId: -1 })
    .lean();

  const currentMax = last ? parseInt(last.studentId.replace(/^STU/, ""), 10) : 0;
  await Counter.findByIdAndUpdate(
    "student",
    { $set: { seq: currentMax } },
    { upsert: true }
  );

  console.log("Initialized student counter to", currentMax);
  await mongoose.disconnect();
})();
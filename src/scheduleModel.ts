import mongoose from "mongoose";

const scheduleSchema = new mongoose.Schema({
  time: { type: String, required: true },
  message: { type: String, required: true },
});

const Schedule = mongoose.model("Schedule", scheduleSchema);

export default Schedule;

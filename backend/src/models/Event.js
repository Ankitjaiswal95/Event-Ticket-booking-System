const mongoose = require("mongoose");
const eventSchema = new mongoose.Schema(
  {
    eventCode: { type: String, required: true, unique: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    venue: { type: String, required: true, trim: true, maxlength: 160 },
    category: { type: String, required: true, trim: true, maxlength: 60 },
    date: { type: Date, required: true },
    ticketPrice: { type: Number, required: true, min: 0 },
    availableSeats: { type: Number, required: true, min: 0, validate: Number.isInteger },
    description: { type: String, required: true, trim: true, maxlength: 3000 },
    imageUrl: { type: String, trim: true, default: "" },
  },
  { timestamps: true }
);
eventSchema.index({ name: "text", venue: "text", category: "text" });
module.exports = mongoose.model("Event", eventSchema);

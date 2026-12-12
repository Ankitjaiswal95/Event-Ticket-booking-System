const mongoose = require("mongoose");

const { Schema } = mongoose;

const userSchema = new Schema({
  name: { type: String, required: true, trim: true, minlength: 1, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ["user", "admin"], default: "user", required: true },
}, { timestamps: true, versionKey: false });

const eventSchema = new Schema({
  eventCode: { type: String, required: true, unique: true, uppercase: true, trim: true },
  name: { type: String, required: true, trim: true, maxlength: 120 },
  venue: { type: String, required: true, trim: true, maxlength: 160 },
  category: { type: String, required: true, trim: true, maxlength: 60 },
  date: { type: Date, required: true },
  ticketPrice: { type: Number, required: true, min: 0 },
  availableSeats: {
    type: Number,
    required: true,
    min: 0,
    validate: Number.isInteger,
  },
  description: { type: String, required: true, trim: true, maxlength: 3000 },
  imageUrl: { type: String, default: "" },
}, { timestamps: true, versionKey: false });

eventSchema.index({ date: 1 });

const bookingSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: "User", required: true },
  event: { type: Schema.Types.ObjectId, ref: "Event", required: true },
  quantity: {
    type: Number,
    required: true,
    min: 1,
    validate: Number.isInteger,
  },
  originalTicketPrice: { type: Number, required: true, min: 0 },
  totalPrice: { type: Number, required: true, min: 0 },
  status: { type: String, enum: ["confirmed", "cancelled"], default: "confirmed" },
}, { timestamps: true, versionKey: false });

bookingSchema.index({ user: 1, createdAt: -1 });
bookingSchema.index({ event: 1 });

const UserRecord = mongoose.models.User || mongoose.model("User", userSchema, "users");
const EventRecord = mongoose.models.Event || mongoose.model("Event", eventSchema, "events");
const BookingRecord = mongoose.models.Booking || mongoose.model("Booking", bookingSchema, "bookings");

module.exports = { UserRecord, EventRecord, BookingRecord };

const mongoose = require("mongoose");
const { BookingRecord, EventRecord } = require("./records");
const { mapEvent } = require("./Event");

const mapBooking = (record, event = record.event) => record && ({
  _id: record._id.toString(),
  user: (record.user._id || record.user).toString(),
  event: mapEvent(event),
  quantity: record.quantity,
  originalTicketPrice: Number(record.originalTicketPrice),
  totalPrice: Number(record.totalPrice),
  status: record.status,
  createdAt: record.createdAt,
  updatedAt: record.updatedAt,
});

const mapFailure = (error, statusCode) => ({ error, statusCode });
const sameId = (left, right) => left.toString() === right.toString();

exports.book = async ({ eventId, userId, quantity }) => {
  const session = await mongoose.startSession();
  try {
    return await session.withTransaction(async () => {
      const event = await EventRecord.findOneAndUpdate(
        { _id: eventId, date: { $gt: new Date() }, availableSeats: { $gte: quantity } },
        { $inc: { availableSeats: -quantity } },
        { new: true, session },
      ).lean();

      if (!event) {
        const existingEvent = await EventRecord.findById(eventId).session(session).lean();
        if (!existingEvent) return mapFailure("Event not found", 404);
        if (existingEvent.date <= new Date())
          return mapFailure("Cannot book a past event", 400);
        return mapFailure("Insufficient seats available", 409);
      }

      const [booking] = await BookingRecord.create([{
        user: userId,
        event: eventId,
        quantity,
        originalTicketPrice: event.ticketPrice,
        totalPrice: event.ticketPrice * quantity,
      }], { session });
      return mapBooking(booking.toObject(), event);
    });
  } finally {
    await session.endSession();
  }
};

exports.findForUser = async (userId) => {
  const bookings = await BookingRecord.find({ user: userId })
    .populate("event")
    .sort({ createdAt: -1 })
    .lean();
  return bookings.map((booking) => mapBooking(booking));
};

exports.findById = async (id) => {
  const booking = await BookingRecord.findById(id).populate("event").lean();
  return mapBooking(booking);
};

exports.cancel = async (bookingId, userId) => {
  const session = await mongoose.startSession();
  try {
    return await session.withTransaction(async () => {
      const booking = await BookingRecord.findById(bookingId).session(session).lean();
      if (!booking) return mapFailure("Booking not found", 404);
      if (!sameId(booking.user, userId))
        return mapFailure("You can only cancel your own booking", 403);
      if (booking.status === "cancelled")
        return mapFailure("Booking is already cancelled", 409);

      const event = await EventRecord.findOneAndUpdate(
        { _id: booking.event, date: { $gt: new Date() } },
        { $inc: { availableSeats: booking.quantity } },
        { new: true, session },
      ).lean();
      if (!event) {
        return mapFailure("Cancellation is allowed only before the event starts", 400);
      }

      const updatedBooking = await BookingRecord.findByIdAndUpdate(
        booking._id,
        { status: "cancelled" },
        { new: true, session },
      ).lean();
      return mapBooking(updatedBooking, event);
    });
  } finally {
    await session.endSession();
  }
};

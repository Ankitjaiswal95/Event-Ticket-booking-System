const mongoose = require("mongoose");
const Event = require("../models/Event");
const Booking = require("../models/Booking");
const AppError = require("../utils/appError");

exports.bookEvent = async (req, res, next) => {
  const session = await mongoose.startSession();
  try {
    const quantity = Number(req.body.quantity);
    if (!Number.isInteger(quantity) || quantity < 1)
      throw new AppError("Ticket quantity must be a whole number of at least 1");
    if (!mongoose.isValidObjectId(req.params.id)) throw new AppError("Event not found", 404);

    let booking;
    await session.withTransaction(async () => {
      const event = await Event.findOneAndUpdate(
        { _id: req.params.id, date: { $gt: new Date() }, availableSeats: { $gte: quantity } },
        { $inc: { availableSeats: -quantity } },
        { new: true, session, runValidators: true }
      );
      if (!event) {
        const existing = await Event.findById(req.params.id).session(session);
        if (!existing) throw new AppError("Event not found", 404);
        if (existing.date <= new Date()) throw new AppError("Cannot book a past event", 400);
        throw new AppError("Insufficient seats available", 409);
      }
      [booking] = await Booking.create([{
        user: req.user._id,
        event: event._id,
        quantity,
        originalTicketPrice: event.ticketPrice,
        totalPrice: event.ticketPrice * quantity,
      }], { session });
      booking = await booking.populate("event");
    });
    res.status(201).json(booking);
  } catch (error) {
    if (error.message?.includes("Transaction numbers are only allowed")) {
      try {
        const quantity = Number(req.body.quantity);
        const event = await Event.findOneAndUpdate(
          { _id: req.params.id, date: { $gt: new Date() }, availableSeats: { $gte: quantity } },
          { $inc: { availableSeats: -quantity } },
          { new: true }
        );
        if (!event) {
          const existing = await Event.findById(req.params.id);
          if (!existing) return next(new AppError("Event not found", 404));
          if (existing.date <= new Date()) return next(new AppError("Cannot book a past event", 400));
          return next(new AppError("Insufficient seats available", 409));
        }
        const booking = await Booking.create({
          user: req.user._id,
          event: event._id,
          quantity,
          originalTicketPrice: event.ticketPrice,
          totalPrice: event.ticketPrice * quantity,
        });
        return res.status(201).json(await booking.populate("event"));
      } catch (fallbackError) {
        return next(fallbackError);
      }
    }
    next(error);
  } finally {
    await session.endSession();
  }
};

exports.getMyBookings = async (req, res, next) => {
  try {
    res.json(await Booking.find({ user: req.user._id }).populate("event").sort({ createdAt: -1 }));
  } catch (error) {
    next(error);
  }
};

exports.cancelBooking = async (req, res, next) => {
  const session = await mongoose.startSession();
  try {
    if (!mongoose.isValidObjectId(req.params.id)) throw new AppError("Booking not found", 404);
    let booking;
    await session.withTransaction(async () => {
      booking = await Booking.findById(req.params.id).populate("event").session(session);
      if (!booking) throw new AppError("Booking not found", 404);
      if (booking.user.toString() !== req.user._id.toString())
        throw new AppError("You can only cancel your own booking", 403);
      if (booking.status === "cancelled") throw new AppError("Booking is already cancelled", 409);
      if (!booking.event || booking.event.date <= new Date())
        throw new AppError("Cancellation is allowed only before the event starts", 400);
      await Event.findByIdAndUpdate(
        booking.event._id,
        { $inc: { availableSeats: booking.quantity } },
        { session, runValidators: true }
      );
      booking.status = "cancelled";
      await booking.save({ session });
    });
    res.json(booking);
  } catch (error) {
    if (error.message?.includes("Transaction numbers are only allowed")) {
      try {
        let booking = await Booking.findById(req.params.id).populate("event");
        if (!booking) return next(new AppError("Booking not found", 404));
        if (booking.user.toString() !== req.user._id.toString())
          return next(new AppError("You can only cancel your own booking", 403));
        if (booking.status === "cancelled")
          return next(new AppError("Booking is already cancelled", 409));
        if (!booking.event || booking.event.date <= new Date())
          return next(new AppError("Cancellation is allowed only before the event starts", 400));

        const claim = await Booking.findOneAndUpdate(
          { _id: booking._id, status: "confirmed" },
          { $set: { status: "cancelled" } },
          { new: true }
        );
        if (!claim) return next(new AppError("Booking is already cancelled", 409));
        await Event.findByIdAndUpdate(booking.event._id, { $inc: { availableSeats: booking.quantity } });
        return res.json(await claim.populate("event"));
      } catch (fallbackError) {
        return next(fallbackError);
      }
    }
    next(error);
  } finally {
    await session.endSession();
  }
};

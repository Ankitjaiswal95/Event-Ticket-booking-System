const Booking = require("../models/Booking");
const AppError = require("../utils/appError");
const { isValidId } = require("../utils/ids");

const throwRpcError = (result) => {
  if (result?.error) throw new AppError(result.error, result.statusCode || 400);
};

exports.bookEvent = async (req, res, next) => {
  try {
    const quantity = Number(req.body.quantity);
    if (!Number.isInteger(quantity) || quantity < 1)
      throw new AppError("Ticket quantity must be a whole number of at least 1");
    if (!isValidId(req.params.id)) throw new AppError("Event not found", 404);

    const booking = await Booking.book({
      eventId: req.params.id,
      userId: req.user._id,
      quantity,
    });
    throwRpcError(booking);
    res.status(201).json(booking);
  } catch (error) {
    next(error);
  }
};

exports.getMyBookings = async (req, res, next) => {
  try {
    res.json(await Booking.findForUser(req.user._id));
  } catch (error) {
    next(error);
  }
};

exports.cancelBooking = async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) throw new AppError("Booking not found", 404);
    const booking = await Booking.findById(req.params.id);
    if (!booking) throw new AppError("Booking not found", 404);
    if (booking.user !== req.user._id)
      throw new AppError("You can only cancel your own booking", 403);
    const result = await Booking.cancel(req.params.id, req.user._id);
    throwRpcError(result);
    res.json(result);
  } catch (error) {
    next(error);
  }
};

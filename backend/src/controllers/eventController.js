const mongoose = require("mongoose");
const Event = require("../models/Event");
const AppError = require("../utils/appError");

const validateEvent = (body) => {
  if (!body.eventCode || !body.name || !body.venue || !body.category || !body.date || !body.description)
    throw new AppError("Missing required event fields");
  if (!Number.isFinite(Number(body.ticketPrice)) || Number(body.ticketPrice) < 0)
    throw new AppError("Ticket price must be zero or greater");
  if (!Number.isInteger(Number(body.availableSeats)) || Number(body.availableSeats) < 0)
    throw new AppError("Available seats must be a non-negative whole number");
  if (new Date(body.date).toString() === "Invalid Date") throw new AppError("Invalid event date");
};

exports.createEvent = async (req, res, next) => {
  try {
    validateEvent(req.body);
    const eventCode = req.body.eventCode.toUpperCase().trim();
    if (await Event.findOne({ eventCode })) throw new AppError("Duplicate event code", 409);
    const event = await Event.create({
      ...req.body,
      eventCode,
      ticketPrice: Number(req.body.ticketPrice),
      availableSeats: Number(req.body.availableSeats),
    });
    res.status(201).json(event);
  } catch (error) {
    next(error);
  }
};

exports.getEvents = async (req, res, next) => {
  try {
    res.json(await Event.find({ date: { $gte: new Date() } }).sort({ date: 1 }));
  } catch (error) {
    next(error);
  }
};

exports.getEvent = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) throw new AppError("Event not found", 404);
    const event = await Event.findById(req.params.id);
    if (!event) throw new AppError("Event not found", 404);
    res.json(event);
  } catch (error) {
    next(error);
  }
};

exports.searchEvents = async (req, res, next) => {
  try {
    const filter = { date: { $gte: new Date() } };
    if (req.query.name) filter.name = { $regex: req.query.name, $options: "i" };
    if (req.query.venue) filter.venue = { $regex: req.query.venue, $options: "i" };
    if (req.query.category) filter.category = { $regex: `^${req.query.category}$`, $options: "i" };
    if (req.query.from || req.query.to) {
      filter.date = { $gte: req.query.from ? new Date(req.query.from) : new Date() };
      if (req.query.to) filter.date.$lte = new Date(req.query.to);
    }
    if (req.query.minPrice || req.query.maxPrice) {
      filter.ticketPrice = {};
      if (req.query.minPrice) filter.ticketPrice.$gte = Number(req.query.minPrice);
      if (req.query.maxPrice) filter.ticketPrice.$lte = Number(req.query.maxPrice);
    }
    res.json(await Event.find(filter).sort({ date: 1 }));
  } catch (error) {
    next(error);
  }
};

exports.updateEvent = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) throw new AppError("Event not found", 404);
    const updates = { ...req.body };
    if (updates.eventCode) updates.eventCode = updates.eventCode.toUpperCase().trim();
    if (updates.ticketPrice !== undefined) updates.ticketPrice = Number(updates.ticketPrice);
    if (updates.availableSeats !== undefined) updates.availableSeats = Number(updates.availableSeats);
    const event = await Event.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
    if (!event) throw new AppError("Event not found", 404);
    res.json(event);
  } catch (error) {
    next(error);
  }
};

exports.deleteEvent = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) throw new AppError("Event not found", 404);
    const event = await Event.findByIdAndDelete(req.params.id);
    if (!event) throw new AppError("Event not found", 404);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
};

exports.addSeats = async (req, res, next) => {
  try {
    const seats = Number(req.body.seats);
    if (!Number.isInteger(seats) || seats < 1) throw new AppError("Seats must be a whole number of at least 1");
    if (!mongoose.isValidObjectId(req.params.id)) throw new AppError("Event not found", 404);
    const event = await Event.findByIdAndUpdate(req.params.id, { $inc: { availableSeats: seats } }, {
      new: true,
      runValidators: true,
    });
    if (!event) throw new AppError("Event not found", 404);
    res.json(event);
  } catch (error) {
    next(error);
  }
};

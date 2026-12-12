const Event = require("../models/Event");
const AppError = require("../utils/appError");
const { isValidId } = require("../utils/ids");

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
    if (await Event.findByCode(eventCode)) throw new AppError("Duplicate event code", 409);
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
    res.json(await Event.findUpcoming());
  } catch (error) {
    next(error);
  }
};

exports.getEvent = async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) throw new AppError("Event not found", 404);
    const event = await Event.findById(req.params.id);
    if (!event) throw new AppError("Event not found", 404);
    res.json(event);
  } catch (error) {
    next(error);
  }
};

exports.searchEvents = async (req, res, next) => {
  try {
    res.json(await Event.search(req.query));
  } catch (error) {
    next(error);
  }
};

exports.updateEvent = async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) throw new AppError("Event not found", 404);
    const updates = { ...req.body };
    if (updates.eventCode) updates.eventCode = updates.eventCode.toUpperCase().trim();
    if (updates.ticketPrice !== undefined) updates.ticketPrice = Number(updates.ticketPrice);
    if (updates.availableSeats !== undefined) updates.availableSeats = Number(updates.availableSeats);
    const event = await Event.update(req.params.id, updates);
    if (!event) throw new AppError("Event not found", 404);
    res.json(event);
  } catch (error) {
    next(error);
  }
};

exports.deleteEvent = async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) throw new AppError("Event not found", 404);
    const event = await Event.delete(req.params.id);
    if (!event) throw new AppError("Event not found", 404);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
};

exports.addSeats = async (req, res, next) => {
  try {
    const seats = Number(req.body.seats);
    if (!Number.isInteger(seats) || seats < 1)
      throw new AppError("Seats must be a whole number of at least 1");
    if (!isValidId(req.params.id)) throw new AppError("Event not found", 404);
    const event = await Event.addSeats(req.params.id, seats);
    if (!event) throw new AppError("Event not found", 404);
    res.json(event);
  } catch (error) {
    next(error);
  }
};

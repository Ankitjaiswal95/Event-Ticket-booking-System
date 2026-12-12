const mongoose = require("mongoose");
const { EventRecord, BookingRecord } = require("./records");

const mapEvent = (record) => record && ({
  _id: record._id.toString(),
  eventCode: record.eventCode,
  name: record.name,
  venue: record.venue,
  category: record.category,
  date: record.date,
  ticketPrice: Number(record.ticketPrice),
  availableSeats: record.availableSeats,
  description: record.description,
  imageUrl: record.imageUrl || "",
  createdAt: record.createdAt,
  updatedAt: record.updatedAt,
});

exports.mapEvent = mapEvent;

exports.findByCode = async (eventCode) =>
  mapEvent(await EventRecord.findOne({ eventCode }).lean());

exports.create = async (event) => mapEvent(await EventRecord.create({
  ...event,
  eventCode: event.eventCode.toUpperCase().trim(),
}));

exports.findUpcoming = async () => {
  const events = await EventRecord.find({ date: { $gte: new Date() } })
    .sort({ date: 1 })
    .lean();
  return events.map(mapEvent);
};

exports.findById = async (id) => mapEvent(await EventRecord.findById(id).lean());

exports.search = async (query) => {
  const filters = { date: { $gte: query.from ? new Date(query.from) : new Date() } };
  if (query.name) filters.name = { $regex: escapeRegex(query.name), $options: "i" };
  if (query.venue) filters.venue = { $regex: escapeRegex(query.venue), $options: "i" };
  if (query.category) filters.category = { $regex: `^${escapeRegex(query.category)}$`, $options: "i" };
  if (query.to) filters.date.$lte = new Date(query.to);
  if (query.minPrice !== undefined && query.minPrice !== "") {
    filters.ticketPrice = { $gte: Number(query.minPrice) };
  }
  if (query.maxPrice !== undefined && query.maxPrice !== "") {
    filters.ticketPrice = { ...filters.ticketPrice, $lte: Number(query.maxPrice) };
  }
  const events = await EventRecord.find(filters).sort({ date: 1 }).lean();
  return events.map(mapEvent);
};

exports.update = async (id, values) => {
  const updates = { ...values };
  if (updates.eventCode) updates.eventCode = updates.eventCode.toUpperCase().trim();
  return mapEvent(await EventRecord.findByIdAndUpdate(id, updates, {
    new: true,
    runValidators: true,
  }).lean());
};

exports.delete = async (id) => {
  const session = await mongoose.startSession();
  try {
    let event;
    await session.withTransaction(async () => {
      const booking = await BookingRecord.findOne({ event: id })
        .session(session)
        .select("_id")
        .lean();
      if (booking) {
        const error = new Error("Cannot delete an event with bookings");
        error.statusCode = 409;
        throw error;
      }
      event = await EventRecord.findByIdAndDelete(id, { session }).lean();
    });
    return mapEvent(event);
  } finally {
    await session.endSession();
  }
};

exports.addSeats = async (id, seats) =>
  mapEvent(await EventRecord.findByIdAndUpdate(
    id,
    { $inc: { availableSeats: seats } },
    { new: true, runValidators: true },
  ).lean());

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

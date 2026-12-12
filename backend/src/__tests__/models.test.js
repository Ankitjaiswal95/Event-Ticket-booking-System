require("../models/User");
require("../models/Event");
require("../models/Booking");

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const Booking = require("../models/Booking");
const { BookingRecord, EventRecord } = require("../models/records");
const { isValidId } = require("../utils/ids");

afterEach(() => {
  jest.restoreAllMocks();
});

test("user records require a password hash and validate user fields", async () => {
  const UserRecord = mongoose.model("User");
  const user = new UserRecord({
    name: "Test User",
    email: "user@test.com",
    passwordHash: "stored-hash",
  });

  await expect(user.validate()).resolves.toBeUndefined();
  expect(user.passwordHash).toBe("stored-hash");
});

test("password verification compares against the stored bcrypt hash", async () => {
  const passwordHash = await bcrypt.hash("secret123", 4);
  const user = { password: passwordHash };

  await expect(User.verifyPassword(user, "secret123")).resolves.toBe(true);
  await expect(User.verifyPassword(user, "wrong")).resolves.toBe(false);
});

test("MongoDB document IDs must be 24 hexadecimal characters", () => {
  expect(isValidId("0123456789abcdef01234567")).toBe(true);
  expect(isValidId("not-an-object-id")).toBe(false);
});

test("booking reserves seats conditionally inside a MongoDB transaction", async () => {
  const eventId = new mongoose.Types.ObjectId().toString();
  const userId = new mongoose.Types.ObjectId().toString();
  const event = {
    _id: new mongoose.Types.ObjectId(eventId),
    eventCode: "EVT-100",
    name: "Concert",
    venue: "Arena",
    category: "Music",
    date: new Date(Date.now() + 86400000),
    ticketPrice: 25.5,
    availableSeats: 3,
    description: "Live music",
  };
  const booking = {
    _id: new mongoose.Types.ObjectId(),
    user: new mongoose.Types.ObjectId(userId),
    event: new mongoose.Types.ObjectId(eventId),
    quantity: 2,
    originalTicketPrice: 25.5,
    totalPrice: 51,
    status: "confirmed",
    toObject() { return this; },
  };
  const session = {
    withTransaction: jest.fn(async (callback) => callback()),
    endSession: jest.fn(),
  };
  jest.spyOn(mongoose, "startSession").mockResolvedValue(session);
  jest.spyOn(EventRecord, "findOneAndUpdate").mockReturnValue({
    lean: jest.fn().mockResolvedValue(event),
  });
  jest.spyOn(BookingRecord, "create").mockResolvedValue([booking]);

  const result = await Booking.book({ eventId, userId, quantity: 2 });

  expect(EventRecord.findOneAndUpdate).toHaveBeenCalledWith(
    {
      _id: eventId,
      date: { $gt: expect.any(Date) },
      availableSeats: { $gte: 2 },
    },
    { $inc: { availableSeats: -2 } },
    { new: true, session },
  );
  expect(BookingRecord.create).toHaveBeenCalledWith(
    [expect.objectContaining({ quantity: 2, totalPrice: 51 })],
    { session },
  );
  expect(session.endSession).toHaveBeenCalled();
  expect(result.totalPrice).toBe(51);
  expect(result.event._id).toBe(eventId);
});

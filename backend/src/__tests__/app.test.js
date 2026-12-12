const request = require("supertest");

jest.mock("../models/User", () => ({
  findByEmail: jest.fn(),
  findById: jest.fn(),
  create: jest.fn(),
  verifyPassword: jest.fn(),
}));
jest.mock("../models/Event", () => ({
  findByCode: jest.fn(),
  create: jest.fn(),
  findUpcoming: jest.fn(),
  findById: jest.fn(),
  search: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
  addSeats: jest.fn(),
}));
jest.mock("../models/Booking", () => ({
  book: jest.fn(),
  findForUser: jest.fn(),
  findById: jest.fn(),
  cancel: jest.fn(),
}));

const User = require("../models/User");
const Event = require("../models/Event");
const Booking = require("../models/Booking");
const app = require("../app");

const USER_ID = "000000000000000000000001";
const ADMIN_ID = "000000000000000000000002";
const EVENT_ID = "000000000000000000000003";
const BOOKING_ID = "000000000000000000000004";

const futureEvent = (overrides = {}) => ({
  _id: EVENT_ID,
  eventCode: "EVT-100",
  name: "Future Concert",
  venue: "Grand Arena",
  category: "Music",
  date: new Date(Date.now() + 86400000 * 30).toISOString(),
  ticketPrice: 750,
  availableSeats: 10,
  description: "A great live concert.",
  ...overrides,
});

let users;
let events;
let bookings;
let userToken;
let adminToken;

beforeEach(async () => {
  jest.clearAllMocks();
  users = [
    { _id: USER_ID, name: "Regular User", email: "user@test.com", password: "secret123", role: "user" },
    { _id: ADMIN_ID, name: "Admin User", email: "admin@test.com", password: "secret123", role: "admin" },
  ];
  events = [];
  bookings = [];

  User.findByEmail.mockImplementation(async (email) => users.find((user) => user.email === email) || null);
  User.findById.mockImplementation(async (id) => users.find((user) => user._id === id) || null);
  User.create.mockImplementation(async (data) => {
    const user = { _id: `new-${users.length}`, ...data, role: "user" };
    users.push(user);
    return user;
  });
  User.verifyPassword.mockImplementation(async (user, password) => user.password === password);

  Event.findByCode.mockImplementation(async (code) => events.find((event) => event.eventCode === code) || null);
  Event.create.mockImplementation(async (data) => {
    const event = { _id: EVENT_ID, ...data };
    events.push(event);
    return event;
  });
  Event.findUpcoming.mockImplementation(async () => events.filter((event) => new Date(event.date) >= new Date()));
  Event.findById.mockImplementation(async (id) => events.find((event) => event._id === id) || null);
  Event.search.mockImplementation(async (query) => events.filter((event) =>
    (!query.category || event.category.toLowerCase() === query.category.toLowerCase()) &&
    (query.minPrice === undefined || event.ticketPrice >= Number(query.minPrice)) &&
    (query.maxPrice === undefined || event.ticketPrice <= Number(query.maxPrice))
  ));
  Event.update.mockImplementation(async (id, values) => {
    const event = events.find((entry) => entry._id === id);
    if (event) Object.assign(event, values);
    return event || null;
  });
  Event.delete.mockImplementation(async (id) => {
    const index = events.findIndex((event) => event._id === id);
    return index < 0 ? null : events.splice(index, 1)[0];
  });
  Event.addSeats.mockImplementation(async (id, seats) => {
    const event = events.find((entry) => entry._id === id);
    if (event) event.availableSeats += seats;
    return event || null;
  });

  Booking.book.mockImplementation(async ({ eventId, userId, quantity }) => {
    const event = events.find((entry) => entry._id === eventId);
    if (!event) return { error: "Event not found", statusCode: 404 };
    if (new Date(event.date) <= new Date()) return { error: "Cannot book a past event", statusCode: 400 };
    if (event.availableSeats < quantity) return { error: "Insufficient seats available", statusCode: 409 };
    event.availableSeats -= quantity;
    const booking = {
      _id: BOOKING_ID,
      user: userId,
      event,
      quantity,
      originalTicketPrice: event.ticketPrice,
      totalPrice: event.ticketPrice * quantity,
      status: "confirmed",
    };
    bookings.push(booking);
    return booking;
  });
  Booking.findForUser.mockImplementation(async (userId) => bookings.filter((booking) => booking.user === userId));
  Booking.findById.mockImplementation(async (id) => bookings.find((booking) => booking._id === id) || null);
  Booking.cancel.mockImplementation(async (id, userId) => {
    const booking = bookings.find((entry) => entry._id === id);
    if (!booking) return { error: "Booking not found", statusCode: 404 };
    if (booking.user !== userId)
      return { error: "You can only cancel your own booking", statusCode: 403 };
    if (booking.status === "cancelled")
      return { error: "Booking is already cancelled", statusCode: 409 };
    if (new Date(booking.event.date) <= new Date())
      return { error: "Cancellation is allowed only before the event starts", statusCode: 400 };
    booking.event.availableSeats += booking.quantity;
    booking.status = "cancelled";
    return booking;
  });

  const loginUser = await request(app).post("/api/auth/login")
    .send({ email: "user@test.com", password: "secret123" });
  const loginAdmin = await request(app).post("/api/auth/login")
    .send({ email: "admin@test.com", password: "secret123" });
  userToken = loginUser.body.token;
  adminToken = loginAdmin.body.token;
});

test("register creates a user and returns a JWT", async () => {
  const res = await request(app).post("/api/auth/register").send({
    name: "New User",
    email: "new@test.com",
    password: "secret123",
  });
  expect(res.status).toBe(201);
  expect(res.body.token).toBeTruthy();
  expect(res.body.user.role).toBe("user");
  expect(User.create).toHaveBeenCalledWith({
    name: "New User",
    email: "new@test.com",
    password: "secret123",
  });
});

test("login returns a JWT and invalid login is rejected", async () => {
  const good = await request(app).post("/api/auth/login")
    .send({ email: "user@test.com", password: "secret123" });
  expect(good.status).toBe(200);
  expect(good.body.token).toBeTruthy();
  const bad = await request(app).post("/api/auth/login")
    .send({ email: "user@test.com", password: "wrong" });
  expect(bad.status).toBe(401);
});

test("JWT authentication rejects missing and invalid tokens", async () => {
  expect((await request(app).get("/api/bookings/me")).status).toBe(401);
  expect((await request(app).get("/api/bookings/me").set("Authorization", "Bearer invalid")).status).toBe(401);
});

test("admin can create event and duplicate event code is rejected", async () => {
  const created = await request(app).post("/api/events")
    .set("Authorization", `Bearer ${adminToken}`).send(futureEvent());
  expect(created.status).toBe(201);
  const duplicate = await request(app).post("/api/events")
    .set("Authorization", `Bearer ${adminToken}`).send(futureEvent());
  expect(duplicate.status).toBe(409);
});

test("non-admin cannot create event", async () => {
  const res = await request(app).post("/api/events")
    .set("Authorization", `Bearer ${userToken}`).send(futureEvent());
  expect(res.status).toBe(403);
});

test("event search filters by category and price", async () => {
  events.push(futureEvent());
  events.push(futureEvent({ eventCode: "EVT-101", name: "Rock Night", category: "Rock", ticketPrice: 1200 }));
  const res = await request(app).get("/api/events/search")
    .query({ category: "Rock", minPrice: 1000, maxPrice: 1500 });
  expect(res.status).toBe(200);
  expect(res.body).toHaveLength(1);
  expect(res.body[0].eventCode).toBe("EVT-101");
});

test("valid booking decreases seats and stores original price", async () => {
  events.push(futureEvent());
  const res = await request(app).post(`/api/events/${EVENT_ID}/book`)
    .set("Authorization", `Bearer ${userToken}`).send({ quantity: 3 });
  expect(res.status).toBe(201);
  expect(res.body.quantity).toBe(3);
  expect(res.body.totalPrice).toBe(2250);
  expect(events[0].availableSeats).toBe(7);
});

test("rejects invalid quantity, insufficient seats, and past event", async () => {
  events.push(futureEvent({ availableSeats: 2 }));
  const invalid = await request(app).post(`/api/events/${EVENT_ID}/book`)
    .set("Authorization", `Bearer ${userToken}`).send({ quantity: 1.5 });
  expect(invalid.status).toBe(400);
  const insufficient = await request(app).post(`/api/events/${EVENT_ID}/book`)
    .set("Authorization", `Bearer ${userToken}`).send({ quantity: 3 });
  expect(insufficient.status).toBe(409);
  const pastId = "000000000000000000000005";
  events.push(futureEvent({
    _id: pastId,
    eventCode: "EVT-PAST",
    date: new Date(Date.now() - 86400000).toISOString(),
  }));
  const pastRes = await request(app).post(`/api/events/${pastId}/book`)
    .set("Authorization", `Bearer ${userToken}`).send({ quantity: 1 });
  expect(pastRes.status).toBe(400);
});

test("booking cancellation restores seats and rejects duplicate or unauthorized cancel", async () => {
  events.push(futureEvent());
  const booked = await request(app).post(`/api/events/${EVENT_ID}/book`)
    .set("Authorization", `Bearer ${userToken}`).send({ quantity: 4 });
  const unauthorized = await request(app).post(`/api/bookings/${BOOKING_ID}/cancel`)
    .set("Authorization", `Bearer ${adminToken}`);
  expect(unauthorized.status).toBe(403);
  const cancelled = await request(app).post(`/api/bookings/${BOOKING_ID}/cancel`)
    .set("Authorization", `Bearer ${userToken}`);
  expect(cancelled.status).toBe(200);
  expect(events[0].availableSeats).toBe(10);
  const duplicate = await request(app).post(`/api/bookings/${BOOKING_ID}/cancel`)
    .set("Authorization", `Bearer ${userToken}`);
  expect(duplicate.status).toBe(409);
  expect(booked.status).toBe(201);
});

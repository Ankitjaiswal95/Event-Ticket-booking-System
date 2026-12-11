const request = require("supertest");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const app = require("../app");
const User = require("../models/User");
const Event = require("../models/Event");
const Booking = require("../models/Booking");

let mongo;
let userToken;
let adminToken;
let user;
let admin;

const futureEvent = (overrides = {}) => ({
  eventCode: "EVT-100",
  name: "Future Concert",
  venue: "Grand Arena",
  category: "Music",
  date: new Date(Date.now() + 86400000 * 30),
  ticketPrice: 750,
  availableSeats: 10,
  description: "A great live concert.",
  ...overrides,
});

jest.setTimeout(120000);

beforeAll(async () => {
  mongo = await MongoMemoryServer.create({ replSet: { name: "rs0", count: 1 } });
  await mongoose.connect(mongo.getUri(), { dbName: "event_test" });
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongo) await mongo.stop();
});

beforeEach(async () => {
  await mongoose.connection.dropDatabase();
  user = await User.create({ name: "Regular User", email: "user@test.com", password: "secret123" });
  admin = await User.create({
    name: "Admin User",
    email: "admin@test.com",
    password: "secret123",
    role: "admin",
  });
  const loginUser = await request(app).post("/api/auth/login").send({ email: "user@test.com", password: "secret123" });
  const loginAdmin = await request(app).post("/api/auth/login").send({ email: "admin@test.com", password: "secret123" });
  userToken = loginUser.body.token;
  adminToken = loginAdmin.body.token;
});

test("register creates a user and hashes the password", async () => {
  const res = await request(app).post("/api/auth/register").send({
    name: "New User",
    email: "new@test.com",
    password: "secret123",
  });
  expect(res.status).toBe(201);
  expect(res.body.token).toBeTruthy();
  expect(res.body.user.role).toBe("user");
  const stored = await User.findOne({ email: "new@test.com" }).select("+password");
  expect(stored.password).not.toBe("secret123");
});

test("login returns a JWT and invalid login is rejected", async () => {
  const good = await request(app).post("/api/auth/login").send({ email: "user@test.com", password: "secret123" });
  expect(good.status).toBe(200);
  expect(good.body.token).toBeTruthy();
  const bad = await request(app).post("/api/auth/login").send({ email: "user@test.com", password: "wrong" });
  expect(bad.status).toBe(401);
});

test("JWT authentication rejects missing and invalid tokens", async () => {
  expect((await request(app).get("/api/bookings/me")).status).toBe(401);
  expect((await request(app).get("/api/bookings/me").set("Authorization", "Bearer invalid")).status).toBe(401);
});

test("admin can create event and duplicate event code is rejected", async () => {
  const created = await request(app).post("/api/events").set("Authorization", `Bearer ${adminToken}`).send(futureEvent());
  expect(created.status).toBe(201);
  const duplicate = await request(app).post("/api/events").set("Authorization", `Bearer ${adminToken}`).send(futureEvent());
  expect(duplicate.status).toBe(409);
});

test("non-admin cannot create event", async () => {
  const res = await request(app).post("/api/events").set("Authorization", `Bearer ${userToken}`).send(futureEvent());
  expect(res.status).toBe(403);
});

test("event search filters by category and price", async () => {
  await Event.create(futureEvent());
  await Event.create(futureEvent({ eventCode: "EVT-101", name: "Rock Night", category: "Rock", ticketPrice: 1200 }));
  const res = await request(app).get("/api/events/search").query({ category: "Rock", minPrice: 1000, maxPrice: 1500 });
  expect(res.status).toBe(200);
  expect(res.body).toHaveLength(1);
  expect(res.body[0].eventCode).toBe("EVT-101");
});

test("valid booking decreases seats and stores original price", async () => {
  const event = await Event.create(futureEvent());
  const res = await request(app).post(`/api/events/${event._id}/book`).set("Authorization", `Bearer ${userToken}`).send({ quantity: 3 });
  expect(res.status).toBe(201);
  expect(res.body.quantity).toBe(3);
  expect(res.body.totalPrice).toBe(2250);
  expect((await Event.findById(event._id)).availableSeats).toBe(7);
});

test("rejects invalid quantity, insufficient seats, and past event", async () => {
  const event = await Event.create(futureEvent({ availableSeats: 2 }));
  const invalid = await request(app).post(`/api/events/${event._id}/book`).set("Authorization", `Bearer ${userToken}`).send({ quantity: 1.5 });
  expect(invalid.status).toBe(400);
  const insufficient = await request(app).post(`/api/events/${event._id}/book`).set("Authorization", `Bearer ${userToken}`).send({ quantity: 3 });
  expect(insufficient.status).toBe(409);
  const past = await Event.create(futureEvent({ eventCode: "EVT-PAST", date: new Date(Date.now() - 86400000) }));
  const pastRes = await request(app).post(`/api/events/${past._id}/book`).set("Authorization", `Bearer ${userToken}`).send({ quantity: 1 });
  expect(pastRes.status).toBe(400);
});

test("booking cancellation restores seats and rejects duplicate or unauthorized cancel", async () => {
  const event = await Event.create(futureEvent());
  const booked = await request(app).post(`/api/events/${event._id}/book`).set("Authorization", `Bearer ${userToken}`).send({ quantity: 4 });
  const bookingId = booked.body._id;
  const unauthorized = await request(app).post(`/api/bookings/${bookingId}/cancel`).set("Authorization", `Bearer ${adminToken}`);
  expect(unauthorized.status).toBe(403);
  const cancelled = await request(app).post(`/api/bookings/${bookingId}/cancel`).set("Authorization", `Bearer ${userToken}`);
  expect(cancelled.status).toBe(200);
  expect((await Event.findById(event._id)).availableSeats).toBe(10);
  const duplicate = await request(app).post(`/api/bookings/${bookingId}/cancel`).set("Authorization", `Bearer ${userToken}`);
  expect(duplicate.status).toBe(409);
});

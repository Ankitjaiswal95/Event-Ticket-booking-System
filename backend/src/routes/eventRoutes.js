const router = require("express").Router();
const { protect, authorize } = require("../middleware/auth");
const event = require("../controllers/eventController");
const booking = require("../controllers/bookingController");

router.get("/search", event.searchEvents);
router.get("/", event.getEvents);
router.post("/", protect, authorize("admin"), event.createEvent);
router.post("/:id/add-seats", protect, authorize("admin"), event.addSeats);
router.post("/:id/book", protect, booking.bookEvent);
router.get("/:id", event.getEvent);
router.put("/:id", protect, authorize("admin"), event.updateEvent);
router.delete("/:id", protect, authorize("admin"), event.deleteEvent);
module.exports = router;

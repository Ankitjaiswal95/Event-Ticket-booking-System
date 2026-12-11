const router = require("express").Router();
const { protect } = require("../middleware/auth");
const booking = require("../controllers/bookingController");
router.post("/:id/cancel", protect, booking.cancelBooking);
router.get("/me", protect, booking.getMyBookings);
module.exports = router;

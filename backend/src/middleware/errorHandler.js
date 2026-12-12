const errorHandler = (error, req, res, next) => {
  let statusCode = error.statusCode || 500;
  let message = error.message || "Internal server error";
  if (error.name === "ValidationError") {
    statusCode = 400;
    message = Object.values(error.errors)[0]?.message || message;
  }
  if (error.name === "CastError") {
    statusCode = 400;
    message = "Invalid identifier or value";
  }
  if (error.code === 11000) {
    statusCode = 409;
    message = "Duplicate value";
  }
  res.status(statusCode).json({ message });
};
module.exports = errorHandler;

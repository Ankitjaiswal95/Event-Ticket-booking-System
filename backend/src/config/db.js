const mongoose = require("mongoose");

const connectDB = async () => {
  const { MONGO_URI } = process.env;
  if (!MONGO_URI) throw new Error("MONGO_URI must be configured");

  await mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS: 10000 });
  console.log("Connected to MongoDB");
};

module.exports = { connectDB };

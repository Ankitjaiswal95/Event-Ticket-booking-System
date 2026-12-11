const User = require("../models/User");
const AppError = require("../utils/appError");
const { signToken } = require("../utils/tokens");

const publicUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
});

exports.register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) throw new AppError("Name, email, and password are required");
    if (password.length < 6) throw new AppError("Password must be at least 6 characters");
    if (await User.findOne({ email: email.toLowerCase().trim() }))
      throw new AppError("Email is already registered", 409);
    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
    });
    res.status(201).json({ token: signToken(user), user: publicUser(user) });
  } catch (error) {
    next(error);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) throw new AppError("Email and password are required");
    const user = await User.findOne({ email: email.toLowerCase().trim() }).select("+password");
    if (!user || !(await user.comparePassword(password)))
      throw new AppError("Invalid email or password", 401);
    res.json({ token: signToken(user), user: publicUser(user) });
  } catch (error) {
    next(error);
  }
};

const bcrypt = require("bcryptjs");
const { UserRecord } = require("./records");

const mapUser = (record) => record && ({
  _id: record._id.toString(),
  name: record.name,
  email: record.email,
  ...(record.passwordHash ? { password: record.passwordHash } : {}),
  role: record.role,
  createdAt: record.createdAt,
  updatedAt: record.updatedAt,
});

exports.findByEmail = async (email, { includePassword = false } = {}) => {
  let query = UserRecord.findOne({ email: email.toLowerCase().trim() });
  if (includePassword) query = query.select("+passwordHash");
  return mapUser(await query.lean());
};

exports.findById = async (id) => mapUser(await UserRecord.findById(id).lean());

exports.create = async ({ name, email, password, role = "user" }) => {
  const passwordHash = await bcrypt.hash(password, 12);
  const record = await UserRecord.create({
    name,
    email: email.toLowerCase().trim(),
    passwordHash,
    role,
  });
  return mapUser(record);
};

exports.verifyPassword = (user, password) => bcrypt.compare(password, user.password);

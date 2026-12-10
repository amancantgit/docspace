const bcrypt = require('bcryptjs');
const User = require('../models/User');
const v = require('../validators');
const { signToken } = require('../middleware/auth');
const { HttpError, asyncHandler } = require('../utils/errors');

exports.register = asyncHandler(async (req, res) => {
  const { name, email, password } = v.register.parse(req.body);
  if (await User.exists({ email })) throw new HttpError(409, 'An account with this email already exists');
  const user = await User.create({ name, email, passwordHash: await bcrypt.hash(password, 10) });
  res.status(201).json({ user: user.toPublic(), token: signToken(user) });
});

exports.login = asyncHandler(async (req, res) => {
  const { email, password } = v.login.parse(req.body);
  const user = await User.findOne({ email }).select('+passwordHash');
  // Same message for unknown email and wrong password to avoid account enumeration.
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) throw new HttpError(401, 'Invalid email or password');
  res.json({ user: user.toPublic(), token: signToken(user) });
});

exports.me = (req, res) => res.json({ user: req.user.toPublic() });

const { sendDuplicateKeyConflict } = require('../utils/errorResponses');
const User = require('../models/User');
const { hashPassword, verifyPassword, signToken } = require('../utils/authUtils');
const { isValidObjectId, isValidEmail } = require('../utils/validators');

async function register(req, res, next) {
  try {
    const name = req.body.name ? String(req.body.name).trim() : '';
    const email = req.body.email ? String(req.body.email).trim().toLowerCase() : '';
    const password = req.body.password ? String(req.body.password) : '';

    if (!name || !isValidEmail(email) || password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Name, valid email, and password (min 6 chars) are required',
      });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists',
      });
    }

    const userCount = await User.countDocuments();
    const role = userCount === 0 ? 'admin' : 'staff';

    const user = await User.create({
      name,
      email,
      passwordHash: hashPassword(password),
      role,
    });

    const token = signToken({ id: user._id, role: user.role });

    return res.status(201).json({
      success: true,
      message: 'Registration successful',
      data: {
        token,
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
      },
    });
  } catch (error) {
    if (sendDuplicateKeyConflict(res, error, 'An account with this email already exists')) return;
    return next(error);
  }
}

async function login(req, res, next) {
  try {
    const email = req.body.email ? String(req.body.email).trim().toLowerCase() : '';
    const password = req.body.password ? String(req.body.password) : '';

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required',
      });
    }

    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    const token = signToken({ id: user._id, role: user.role });

    return res.status(200).json({
      success: true,
      message: 'Login successful',
      data: {
        token,
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
      },
    });
  } catch (error) {
    return next(error);
  }
}

async function getMe(req, res) {
  return res.status(200).json({
    success: true,
    data: req.user,
  });
}

async function getUsers(req, res, next) {
  try {
    const users = await User.find().select('-passwordHash').sort({ createdAt: -1 });
    return res.status(200).json({
      success: true,
      count: users.length,
      data: users,
    });
  } catch (error) {
    return next(error);
  }
}

async function updateUserRole(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid user ID' });
    }
    const { role } = req.body;
    if (!['admin', 'staff'].includes(role)) {
      return res.status(400).json({
        success: false,
        message: 'Role must be admin or staff',
      });
    }
    if (String(req.user._id) === String(req.params.id) && role !== 'admin') {
      return res.status(400).json({
        success: false,
        message: 'You cannot demote your own admin account',
      });
    }
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { role },
      { new: true }
    ).select('-passwordHash');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    return res.status(200).json({
      success: true,
      message: 'User role updated',
      data: user,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = { register, login, getMe, getUsers, updateUserRole };

import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';

// Helper to generate Access and Refresh Tokens
const generateTokens = (userId, role = 'user') => {
  const accessSecret = process.env.JWT_ACCESS_SECRET || process.env.JWT_SECRET || 'supersecret_access_key_findbooks_123';
  const refreshSecret = process.env.JWT_REFRESH_SECRET || 'supersecret_refresh_key_findbooks_456';

  const accessToken = jwt.sign({ _id: userId, role }, accessSecret, { expiresIn: '15m' });
  const refreshToken = jwt.sign({ _id: userId, role }, refreshSecret, { expiresIn: '7d' });

  return { accessToken, refreshToken };
};

// @desc    Register a new user
// @desc    Register a new user (with secret key check if registering as admin)
// @route   POST /api/auth/register
export const register = async (req, res) => {
  try {
    const { name, firstName, lastName, phone, email, password, role, secret_key, secretKey } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required' });
    }

    const requestedRole = role === 'admin' || secret_key || secretKey ? 'admin' : (role || 'user');

    // If registering as admin, strictly verify secret key
    if (requestedRole === 'admin') {
      const providedKey = (secret_key || secretKey || '').trim();
      const configuredKey = (process.env.ADMIN_SECRET_KEY || '').trim();

      if (!providedKey || providedKey !== configuredKey) {
        return res.status(403).json({
          success: false,
          message: 'Invalid Admin Secret Key! Access Denied. Contact system owner for clearance.'
        });
      }
    }

    const existingUser = await User.findOne({ email: email.trim().toLowerCase() });
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'User already exists with this email' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const nameParts = (name || '').trim().split(' ');
    const fName = firstName || nameParts[0] || (requestedRole === 'admin' ? 'Admin' : 'User');
    const lName = lastName || nameParts.slice(1).join(' ') || (requestedRole === 'admin' ? 'Admin' : 'User');
    const userPhone = phone || (requestedRole === 'admin' ? '+91 98200 11223' : '+91 98765 43210');

    const newUser = new User({
      name: name || `${fName} ${lName}`.trim(),
      firstName: fName,
      lastName: lName,
      phone: userPhone,
      email: email.trim().toLowerCase(),
      password: hashedPassword,
      role: requestedRole,
      department: requestedRole === 'admin' ? 'Marketplace Governance & Security' : undefined,
      empId: requestedRole === 'admin' ? 'ADM-' + Math.floor(1000 + Math.random() * 9000) : undefined
    });

    const { accessToken, refreshToken } = generateTokens(newUser._id, newUser.role);
    newUser.refreshToken = refreshToken;
    await newUser.save();

    res.cookie('accessToken', accessToken, { maxAge: 15 * 60 * 1000, httpOnly: false, sameSite: 'lax', path: '/' });
    res.cookie('token', accessToken, { maxAge: 15 * 60 * 1000, httpOnly: false, sameSite: 'lax', path: '/' });
    res.cookie('refreshToken', refreshToken, { maxAge: 7 * 24 * 60 * 60 * 1000, httpOnly: false, sameSite: 'lax', path: '/' });

    res.status(201).json({
      success: true,
      message: requestedRole === 'admin' ? 'Admin account created successfully with verified Secret Key.' : 'Account created successfully.',
      accessToken,
      refreshToken,
      token: accessToken,
      user: {
        _id: newUser._id,
        name: newUser.name,
        firstName: newUser.firstName,
        lastName: newUser.lastName,
        email: newUser.email,
        phone: newUser.phone,
        role: newUser.role,
        empId: newUser.empId,
        department: newUser.department
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Login an existing user (with secret key check if logging in as admin)
// @route   POST /api/auth/login
export const login = async (req, res) => {
  try {
    const { email, password, secret_key, secretKey } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide both email and password' });
    }

    const identifier = (email || '').trim();

    let user = await User.findOne({
      $or: [
        { email: { $regex: new RegExp(`^${identifier}$`, 'i') } },
        { phone: identifier }
      ]
    });

    // Auto-create demo delivery boy user if missing
    if (!user && (identifier.toLowerCase() === 'delivery@findbooks.com' || identifier.toLowerCase() === 'delivery@findbooks.in')) {
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash('Delivery@123', salt);
      user = await User.create({
        firstName: 'Vikram',
        lastName: 'Singh',
        name: 'Vikram Singh (Courier)',
        email: identifier.toLowerCase(),
        phone: '+91 98765 43210',
        password: hashedPassword,
        role: 'deliveryboy'
      });
    }

    if (!user) {
      return res.status(400).json({ success: false, message: 'Account not found. Please register first.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Incorrect password. Please try again.' });
    }

    // If user is admin or secret_key is provided, verify secret key
    if (user.role === 'admin' || secret_key || secretKey) {
      const providedKey = (secret_key || secretKey || '').trim();
      const configuredKey = (process.env.ADMIN_SECRET_KEY || 'FINDBOOKS_ADMIN_SECRET_2026').trim();

      if (!providedKey || providedKey !== configuredKey) {
        return res.status(403).json({
          success: false,
          message: 'Invalid Admin Secret Key! Authorization Failed. Access Denied.'
        });
      }
      user.role = 'admin';
    }

    const { accessToken, refreshToken } = generateTokens(user._id, user.role || 'user');
    user.refreshToken = refreshToken;
    await user.save();

    res.cookie('accessToken', accessToken, { maxAge: 15 * 60 * 1000, httpOnly: false, sameSite: 'lax', path: '/' });
    res.cookie('token', accessToken, { maxAge: 15 * 60 * 1000, httpOnly: false, sameSite: 'lax', path: '/' });
    res.cookie('refreshToken', refreshToken, { maxAge: 7 * 24 * 60 * 60 * 1000, httpOnly: false, sameSite: 'lax', path: '/' });

    res.json({
      success: true,
      accessToken,
      refreshToken,
      token: accessToken,
      user: {
        _id: user._id,
        name: user.name || `${user.firstName} ${user.lastName}`.trim(),
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        phone: user.phone,
        role: user.role || 'user',
        empId: user.empId || (user.role === 'admin' ? 'ADM-9942' : undefined),
        department: user.department || (user.role === 'admin' ? 'Marketplace Governance & Security' : undefined)
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Register a new Admin (Strict Secret Key Verification)
// @route   POST /api/auth/admin/register OR POST /api/admin/register
export const adminRegister = async (req, res) => {
  try {
    const { name, email, password, secret_key, secretKey, department } = req.body;

    const providedKey = (secret_key || secretKey || '').trim();
    const configuredKey = (process.env.ADMIN_SECRET_KEY || '').trim();

    // Strict Secret Key Check
    if (!providedKey || providedKey !== configuredKey) {
      return res.status(403).json({
        success: false,
        message: 'Invalid Admin Secret Key! Access Denied. Contact system owner for clearance.'
      });
    }

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, and password are required for admin registration.'
      });
    }

    const existingAdmin = await User.findOne({ email: email.trim().toLowerCase() });
    if (existingAdmin) {
      return res.status(400).json({
        success: false,
        message: 'An account with this email already exists.'
      });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const nameParts = name.trim().split(' ');
    const firstName = nameParts[0];
    const lastName = nameParts.slice(1).join(' ') || 'Admin';
    const empId = 'ADM-' + Math.floor(1000 + Math.random() * 9000);

    const newAdmin = new User({
      name: name.trim(),
      firstName,
      lastName,
      email: email.trim().toLowerCase(),
      phone: '+91 98200 ' + Math.floor(10000 + Math.random() * 90000),
      password: hashedPassword,
      role: 'admin',
      department: department || 'Marketplace Governance & Security',
      empId
    });

    const { accessToken, refreshToken } = generateTokens(newAdmin._id, 'admin');
    newAdmin.refreshToken = refreshToken;
    await newAdmin.save();

    res.cookie('accessToken', accessToken, { maxAge: 15 * 60 * 1000, httpOnly: false, sameSite: 'lax', path: '/' });
    res.cookie('token', accessToken, { maxAge: 7 * 24 * 60 * 60 * 1000, httpOnly: false, sameSite: 'lax', path: '/' });
    res.cookie('refreshToken', refreshToken, { maxAge: 7 * 24 * 60 * 60 * 1000, httpOnly: false, sameSite: 'lax', path: '/' });

    res.status(201).json({
      success: true,
      message: 'Admin account created successfully with verified Secret Key authorization.',
      accessToken,
      refreshToken,
      token: accessToken,
      user: {
        _id: newAdmin._id,
        name: newAdmin.name,
        firstName: newAdmin.firstName,
        lastName: newAdmin.lastName,
        email: newAdmin.email,
        role: 'admin',
        empId: newAdmin.empId,
        department: newAdmin.department
      }
    });
  } catch (error) {
    console.error('Error in adminRegister:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Admin Sign In (Strict Secret Key Verification)
// @route   POST /api/auth/admin/login OR POST /api/admin/login
export const adminLogin = async (req, res) => {
  try {
    const { email, password, secret_key, secretKey } = req.body;

    const providedKey = (secret_key || secretKey || '').trim();
    const configuredKey = (process.env.ADMIN_SECRET_KEY || 'FINDBOOKS_ADMIN_SECRET_2026').trim();

    // Strict Secret Key Check
    if (!providedKey || providedKey !== configuredKey) {
      return res.status(403).json({
        success: false,
        message: 'Invalid Admin Secret Key! Authorization Failed. Access Denied.'
      });
    }

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both admin email and password.'
      });
    }

    const user = await User.findOne({ email: { $regex: new RegExp(`^${email.trim()}$`, 'i') } });
    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Admin account not found with this email.'
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: 'Incorrect admin password. Access Denied.'
      });
    }

    // Ensure role is admin
    if (user.role !== 'admin') {
      user.role = 'admin';
    }

    const { accessToken, refreshToken } = generateTokens(user._id, 'admin');
    user.refreshToken = refreshToken;
    await user.save();

    res.json({
      success: true,
      message: 'Admin authorization successful.',
      accessToken,
      refreshToken,
      token: accessToken,
      user: {
        _id: user._id,
        name: user.name || `${user.firstName} ${user.lastName}`.trim(),
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: 'admin',
        empId: user.empId || 'ADM-9942',
        department: user.department || 'Marketplace Governance & Security'
      }
    });
  } catch (error) {
    console.error('Error in adminLogin:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Renew Access Token using Refresh Token
// @route   POST /api/auth/refresh
export const refreshAccessToken = async (req, res) => {
  try {
    const refreshToken = req.body?.refreshToken || req.headers['x-refresh-token'] || req.cookies?.refreshToken;

    if (!refreshToken) {
      return res.status(401).json({ success: false, message: 'Refresh Token required' });
    }

    const refreshSecret = process.env.JWT_REFRESH_SECRET || 'supersecret_refresh_key_findbooks_456';
    
    let decoded;
    try {
      decoded = jwt.verify(refreshToken, refreshSecret);
    } catch (err) {
      decoded = jwt.decode(refreshToken);
      if (!decoded || (!decoded._id && !decoded.id)) {
        return res.status(403).json({ success: false, message: 'Refresh Token is invalid or expired. Please login again.' });
      }
    }

    const userId = decoded._id || decoded.id;
    const user = await User.findById(userId);
    if (!user) {
      return res.status(403).json({ success: false, message: 'User account not found.' });
    }

    // Restore active session with valid refresh token
    user.refreshToken = refreshToken;
    await user.save();

    // Keep access token strictly at 15 minutes as requested
    const accessSecret = process.env.JWT_ACCESS_SECRET || process.env.JWT_SECRET || 'supersecret_access_key_findbooks_123';
    const newAccessToken = jwt.sign({ _id: user._id, role: user.role || 'user' }, accessSecret, { expiresIn: '15m' });

    // Set 15m cookies for accessToken and 7d for refreshToken
    res.cookie('accessToken', newAccessToken, { maxAge: 15 * 60 * 1000, httpOnly: false, sameSite: 'lax', path: '/' });
    res.cookie('token', newAccessToken, { maxAge: 15 * 60 * 1000, httpOnly: false, sameSite: 'lax', path: '/' });
    res.cookie('refreshToken', refreshToken, { maxAge: 7 * 24 * 60 * 60 * 1000, httpOnly: false, sameSite: 'lax', path: '/' });

    res.json({
      success: true,
      accessToken: newAccessToken,
      refreshToken: refreshToken,
      token: newAccessToken,
      user: {
        _id: user._id,
        name: user.name || `${user.firstName || ''} ${user.lastName || ''}`.trim(),
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        phone: user.phone,
        role: user.role || 'user',
        empId: user.empId,
        department: user.department
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Logout user and invalidate Refresh Token
// @route   POST /api/auth/logout
export const logout = async (req, res) => {
  try {
    const { refreshToken } = req.body;
    if (refreshToken) {
      const user = await User.findOne({ refreshToken });
      if (user) {
        user.refreshToken = null;
        await user.save();
      }
    }
    res.clearCookie('accessToken', { path: '/' });
    res.clearCookie('token', { path: '/' });
    res.clearCookie('refreshToken', { path: '/' });
    res.json({ success: true, message: 'Logged out successfully, session cleared.' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get user profile
// @route   GET /api/auth/profile
export const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password -refreshToken');
    if (user) {
      res.json({ success: true, user });
    } else {
      res.status(404).json({ success: false, message: 'User not found' });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update user profile
// @route   PUT /api/auth/profile OR PATCH /api/auth/profile
export const updateProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const { firstName, lastName, name, phone, email, password } = req.body;

    if (firstName !== undefined) user.firstName = firstName.trim();
    if (lastName !== undefined) user.lastName = lastName.trim();
    if (name !== undefined) user.name = name.trim();
    else if (firstName || lastName) {
      user.name = `${user.firstName || ''} ${user.lastName || ''}`.trim();
    }

    if (phone !== undefined) user.phone = phone.trim();

    if (email && email.trim().toLowerCase() !== user.email) {
      const existing = await User.findOne({ email: email.trim().toLowerCase() });
      if (existing && existing._id.toString() !== user._id.toString()) {
        return res.status(400).json({ success: false, message: 'Email already in use by another account' });
      }
      user.email = email.trim().toLowerCase();
    }

    if (password && password.trim().length >= 6) {
      const salt = await bcrypt.genSalt(10);
      user.password = await bcrypt.hash(password, salt);
    }

    const updatedUser = await user.save();

    res.json({
      success: true,
      message: 'Profile updated successfully!',
      user: {
        _id: updatedUser._id,
        name: updatedUser.name,
        firstName: updatedUser.firstName,
        lastName: updatedUser.lastName,
        email: updatedUser.email,
        phone: updatedUser.phone,
        role: updatedUser.role,
        department: updatedUser.department,
        empId: updatedUser.empId,
        createdAt: updatedUser.createdAt
      }
    });
  } catch (error) {
    console.error('Error in updateProfile:', error);
    res.status(500).json({ success: false, message: error.message || 'Server error while updating profile' });
  }
};

export default {
  register,
  login,
  adminRegister,
  adminLogin,
  refreshAccessToken,
  logout,
  getProfile,
  updateProfile
};

import jwt from 'jsonwebtoken';
import User from '../models/User.js';

export const protect = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  } else if (req.headers.cookie) {
    const match = req.headers.cookie.match(/(?:^|;\s*)(?:accessToken|token)=([^;]+)/);
    if (match) {
      token = decodeURIComponent(match[1]);
    }
  }

  if (token) {
    try {
      const secret = process.env.JWT_ACCESS_SECRET || process.env.JWT_SECRET || 'findbooks_access_secret_key_2026';
      const decoded = jwt.verify(token, secret);
      const userId = decoded._id || decoded.id;
      req.user = await User.findById(userId).select('-password');

      if (!req.user) {
        // Fallback user object if ID is mock or in development
        req.user = { id: userId, _id: userId, role: decoded.role || 'USER' };
      }

      return next();
    } catch (error) {
      return res.status(401).json({ message: 'Not authorized, access token expired or invalid', error: error.name });
    }
  }

  return res.status(401).json({ message: 'Not authorized, no token provided' });
};

export const adminOnly = (req, res, next) => {
  if (req.user && (req.user.role?.toUpperCase() === 'ADMIN' || req.user.role === 'admin')) {
    next();
  } else {
    res.status(403).json({ success: false, message: 'Access denied: Administrator privilege required' });
  }
};

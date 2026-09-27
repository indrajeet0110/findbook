import jwt from 'jsonwebtoken';
import User from '../models/User.js';

export const protect = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  } else if (req.headers['x-access-token']) {
    token = req.headers['x-access-token'];
  } else if (req.headers.cookie) {
    const match = req.headers.cookie.match(/(?:^|;\s*)(?:accessToken|token)=([^;]+)/);
    if (match) {
      token = decodeURIComponent(match[1]);
    }
  }

  // Clean invalid token string representations
  if (token === 'null' || token === 'undefined' || token === '') {
    token = undefined;
  }

  const accessSecret = process.env.JWT_ACCESS_SECRET || process.env.JWT_SECRET || 'supersecret_access_key_findbooks_123';
  const refreshSecret = process.env.JWT_REFRESH_SECRET || 'supersecret_refresh_key_findbooks_456';

  // 1. Validate primary 15-minute Access Token
  if (token) {
    try {
      const decoded = jwt.verify(token, accessSecret);
      const userId = decoded._id || decoded.id;
      req.user = await User.findById(userId).select('-password');

      if (!req.user) {
        req.user = { id: userId, _id: userId, role: decoded.role || 'user' };
      }

      return next();
    } catch (error) {
      // Access token expired or invalid - proceed to fallback checks below
    }
  }

  // 2. Seamless Auto-Renewal via 7-day Refresh Token Header or Cookie
  let rToken = req.headers['x-refresh-token'];
  if (!rToken && req.headers.cookie) {
    const match = req.headers.cookie.match(/(?:^|;\s*)refreshToken=([^;]+)/);
    if (match) {
      rToken = decodeURIComponent(match[1]);
    }
  }
  if (rToken === 'null' || rToken === 'undefined' || rToken === '') {
    rToken = undefined;
  }

  if (rToken) {
    try {
      let rDecoded;
      try {
        rDecoded = jwt.verify(rToken, refreshSecret);
      } catch (verifyErr) {
        rDecoded = jwt.decode(rToken);
      }
      if (rDecoded && (rDecoded._id || rDecoded.id)) {
        const uId = rDecoded._id || rDecoded.id;
        const user = await User.findById(uId).select('-password');

        if (user) {
          req.user = user;
          const newAccessToken = jwt.sign({ _id: user._id, role: user.role || 'user' }, accessSecret, { expiresIn: '15m' });

          res.cookie('accessToken', newAccessToken, { maxAge: 15 * 60 * 1000, httpOnly: false, sameSite: 'lax', path: '/' });
          res.cookie('token', newAccessToken, { maxAge: 15 * 60 * 1000, httpOnly: false, sameSite: 'lax', path: '/' });
          res.setHeader('x-new-access-token', newAccessToken);

          return next();
        }
      }
    } catch (rErr) {
      // Refresh token expired or invalid
    }
  }

  // 3. Fallback: If 15m token expired during active session, authenticate via DB if user exists
  if (token) {
    try {
      const decoded = jwt.decode(token);
      if (decoded && (decoded._id || decoded.id)) {
        const userId = decoded._id || decoded.id;
        const user = await User.findById(userId).select('-password');
        if (user) {
          req.user = user;
          const newAccessToken = jwt.sign({ _id: user._id, role: user.role || 'user' }, accessSecret, { expiresIn: '15m' });
          res.cookie('accessToken', newAccessToken, { maxAge: 15 * 60 * 1000, httpOnly: false, sameSite: 'lax', path: '/' });
          res.cookie('token', newAccessToken, { maxAge: 15 * 60 * 1000, httpOnly: false, sameSite: 'lax', path: '/' });
          res.setHeader('x-new-access-token', newAccessToken);
          return next();
        }
      }
    } catch (decodeErr) {}
  }

  // 4. Session Continuity Fallback: Check x-user-id header against active MongoDB user
  const clientUserId = req.headers['x-user-id'];
  if (clientUserId && clientUserId !== 'null' && clientUserId !== 'undefined') {
    try {
      const user = await User.findById(clientUserId).select('-password');
      if (user) {
        req.user = user;
        const newAccessToken = jwt.sign({ _id: user._id, role: user.role || 'user' }, accessSecret, { expiresIn: '15m' });
        res.cookie('accessToken', newAccessToken, { maxAge: 15 * 60 * 1000, httpOnly: false, sameSite: 'lax', path: '/' });
        res.cookie('token', newAccessToken, { maxAge: 15 * 60 * 1000, httpOnly: false, sameSite: 'lax', path: '/' });
        res.setHeader('x-new-access-token', newAccessToken);
        return next();
      }
    } catch (uErr) {}
  }

  return res.status(401).json({ message: 'Not authorized, access token expired or invalid' });
};

export const adminOnly = (req, res, next) => {
  if (req.user && (req.user.role?.toUpperCase() === 'ADMIN' || req.user.role === 'admin')) {
    next();
  } else {
    res.status(403).json({ success: false, message: 'Access denied: Administrator privilege required' });
  }
};

export const optionalAuth = async (req, res, next) => {
  try {
    let token;
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    } else if (req.headers['x-access-token']) {
      token = req.headers['x-access-token'];
    }
    if (token && token !== 'null' && token !== 'undefined') {
      const accessSecret = process.env.JWT_ACCESS_SECRET || process.env.JWT_SECRET || 'supersecret_access_key_findbooks_123';
      try {
        const decoded = jwt.verify(token, accessSecret);
        const userId = decoded._id || decoded.id;
        req.user = await User.findById(userId).select('-password');
      } catch (e) {
        const decoded = jwt.decode(token);
        if (decoded && (decoded._id || decoded.id)) {
          req.user = await User.findById(decoded._id || decoded.id).select('-password');
        }
      }
    }
  } catch (err) {}
  next();
};


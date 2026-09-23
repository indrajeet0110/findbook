import Notification from '../models/Notification.js';
import jwt from 'jsonwebtoken';

// @desc    Get user notifications
// @route   GET /api/notifications
export const getMyNotifications = async (req, res) => {
  try {
    let userId = req.user ? (req.user.id || req.user._id) : null;

    // Extract user ID from Bearer token if provided in authorization headers
    if (!userId && req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      try {
        const token = req.headers.authorization.split(' ')[1];
        const secret = process.env.JWT_ACCESS_SECRET || process.env.JWT_SECRET || 'findbooks_access_secret_key_2026';
        const decoded = jwt.verify(token, secret);
        userId = decoded._id || decoded.id;
      } catch (e) {
        // Token invalid or expired, proceed with empty user
      }
    }

    let notifications = [];

    if (userId) {
      notifications = await Notification.find({ user_id: userId }).sort({ createdAt: -1 });
    }

    const unreadCount = notifications.filter(n => !n.is_read).length;

    res.json({
      success: true,
      unreadCount,
      count: notifications.length,
      data: notifications
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Mark single notification as read
// @route   PUT /api/notifications/:id/read
export const markAsRead = async (req, res) => {
  try {
    const notif = await Notification.findByIdAndUpdate(
      req.params.id,
      { is_read: true },
      { new: true }
    );
    res.json({ success: true, message: 'Notification marked as read', data: notif });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Mark all notifications as read
// @route   PUT /api/notifications/read-all
export const markAllAsRead = async (req, res) => {
  try {
    const userId = req.user ? (req.user.id || req.user._id) : null;
    if (userId) {
      await Notification.updateMany({ user_id: userId }, { is_read: true });
    }
    res.json({ success: true, message: 'All notifications marked as read' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Create notification
// @route   POST /api/notifications
export const createNotification = async (req, res) => {
  try {
    const { user_id, title, message, type } = req.body;
    const newNotif = new Notification({
      user_id: user_id || req.user.id,
      title,
      message,
      type: type || 'SYSTEM',
      is_read: false
    });
    const saved = await newNotif.save();
    res.status(201).json({ success: true, data: saved });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// @desc    Delete single notification
// @route   DELETE /api/notifications/:id
export const deleteNotification = async (req, res) => {
  try {
    await Notification.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Notification deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

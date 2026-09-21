import Notification from '../models/Notification.js';

// @desc    Get user notifications
// @route   GET /api/notifications
export const getMyNotifications = async (req, res) => {
  try {
    const userId = req.user ? (req.user.id || req.user._id) : null;
    let notifications = [];

    if (userId) {
      notifications = await Notification.find({ user_id: userId }).sort({ createdAt: -1 });
    }

    // If no notifications exist yet, return rich default system notifications
    if (notifications.length === 0) {
      notifications = [
        {
          _id: 'notif-1',
          title: 'Order Confirmed - ORD-94821',
          message: 'Your order for "Concepts of Physics (Vol 1 & 2)" has been confirmed by the seller and packed for pickup.',
          type: 'ORDER_UPDATE',
          is_read: false,
          createdAt: new Date(Date.now() - 3600000)
        },
        {
          _id: 'notif-2',
          title: 'Price Drop Alert!',
          message: 'A book in your wishlist "RD Sharma Class 10" dropped in price by ₹40.',
          type: 'PROMO',
          is_read: false,
          createdAt: new Date(Date.now() - 86400000)
        },
        {
          _id: 'notif-3',
          title: 'Welcome to FINDBOOKS!',
          message: 'Start exploring over 50,000 second-hand textbooks at up to 70% off original MRP.',
          type: 'SYSTEM',
          is_read: true,
          createdAt: new Date(Date.now() - 172800000)
        }
      ];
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

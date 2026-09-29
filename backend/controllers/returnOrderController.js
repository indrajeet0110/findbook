import Order from '../models/Order.js';
import ReturnOrder from '../models/ReturnOrder.js';
import Notification from '../models/Notification.js';

// @desc    Submit a return request for an order (strictly New books within 7-day window)
// @route   POST /api/returns/request
export const createReturnRequest = async (req, res) => {
  try {
    const { order_id, reason, comments, refund_upi_id } = req.body;
    const buyerId = req.user?._id || req.user?.id;

    if (!order_id) {
      return res.status(400).json({ success: false, message: 'Order ID is required' });
    }

    if (!reason || !String(reason).trim()) {
      return res.status(400).json({ success: false, message: 'Please select a valid return reason' });
    }

    const order = await Order.findById(order_id).populate('delivery_address_id');
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    // Check ownership
    if (buyerId && String(order.buyer_id) !== String(buyerId) && req.user?.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Unauthorized to request return for this order' });
    }

    // Check if order is delivered
    if (order.order_status !== 'DELIVERED') {
      return res.status(400).json({ success: false, message: 'Returns can only be requested after the order is delivered' });
    }

    // Check that order contains NEW books (Resell books are strictly final sale with no return policy)
    const hasNewBooks = order.items && order.items.some(it => (it.book_type || '').toLowerCase() === 'new');
    if (!hasNewBooks) {
      return res.status(400).json({
        success: false,
        message: 'Resell pre-owned books are final sale and do not have a return policy. Returns are eligible strictly for brand-new books.'
      });
    }

    // Check 7-Day Return Window
    const deliveryDate = new Date(order.delivered_at || order.updatedAt);
    const diffInDays = (Date.now() - deliveryDate.getTime()) / (1000 * 60 * 60 * 24);
    if (diffInDays > 7) {
      return res.status(400).json({
        success: false,
        message: 'The 7-day return policy window for this order has expired.'
      });
    }

    // Check if return is already requested
    const existingReturn = await ReturnOrder.findOne({ order_id: order._id });
    if (existingReturn) {
      return res.status(400).json({
        success: false,
        message: `A return request is already in status '${existingReturn.return_status}' for this order.`
      });
    }

    // Validate UPI ID if COD order for Instant UPI refund
    const refundMethod = (order.payment_method === 'COD') ? 'INSTANT_UPI' : 'RAZORPAY_REVERSAL';
    if (refundMethod === 'INSTANT_UPI' && (!refund_upi_id || !refund_upi_id.trim())) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid UPI ID (e.g. yourname@okaxis) to receive your instant refund for this COD order.'
      });
    }

    // Filter only new items for return
    const newItems = order.items
      .filter(it => (it.book_type || '').toLowerCase() === 'new')
      .map(it => ({
        book_id: it.book_id,
        title: it.title,
        price: it.price,
        quantity: it.quantity || 1,
        book_type: 'new'
      }));

    const refundAmount = newItems.reduce((sum, it) => sum + (it.price * it.quantity), 0);
    const returnOtp = Math.floor(1000 + Math.random() * 9000).toString();

    // Create ReturnOrder Document
    const returnOrder = await ReturnOrder.create({
      order_id: order._id,
      order_number: order.order_number,
      buyer_id: order.buyer_id,
      delivery_address_id: order.delivery_address_id?._id || order.delivery_address_id,
      items: newItems,
      return_reason: reason.trim(),
      return_comments: (comments || '').trim(),
      return_status: 'REQUESTED',
      return_otp: returnOtp,
      return_otp_released: false,
      refund_amount: refundAmount,
      refund_method: refundMethod,
      refund_upi_id: (refund_upi_id || '').trim(),
      refund_status: 'PENDING'
    });

    // Link back to Order
    order.is_return_requested = true;
    order.return_order_id = returnOrder._id;
    await order.save();

    // Send Buyer In-App Notification
    await Notification.create({
      user_id: order.buyer_id,
      type: 'ORDER_UPDATE',
      title: 'Return Request Received 📦',
      message: `Return request submitted for Order #${order.order_number} (${reason}). A collection cluster partner will be assigned for doorstep pickup. Instant refund of ₹${refundAmount} will be processed upon pickup.`,
      metadata: { order_id: order._id, return_order_id: returnOrder._id }
    });

    return res.status(201).json({
      success: true,
      message: 'Return request submitted successfully. A collection cluster partner will pick up the book.',
      data: returnOrder
    });
  } catch (error) {
    console.error('Error creating return request:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get return order details by Order ID
// @route   GET /api/returns/order/:orderId
export const getReturnOrderByOrderId = async (req, res) => {
  try {
    const { orderId } = req.params;
    const returnOrder = await ReturnOrder.findOne({ order_id: orderId })
      .populate('delivery_address_id')
      .populate('buyer_id', 'firstName lastName name phone email');

    if (!returnOrder) {
      return res.status(404).json({ success: false, message: 'No return request found for this order' });
    }

    res.json({ success: true, data: returnOrder });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all return orders for logged-in user
// @route   GET /api/returns/my-returns
export const getMyReturnOrders = async (req, res) => {
  try {
    const buyerId = req.user?._id || req.user?.id;
    const returns = await ReturnOrder.find({ buyer_id: buyerId })
      .populate('delivery_address_id')
      .sort({ createdAt: -1 });

    res.json({ success: true, data: returns });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

import Order from '../models/Order.js';
import Book from '../models/Book.js';
import BookFilterMapping from '../models/BookFilterMapping.js';
import Address from '../models/Address.js';
import Notification from '../models/Notification.js';
import Cart from '../models/Cart.js';

// @desc    Create a new order
// @route   POST /api/orders
export const createOrder = async (req, res) => {
  try {
    const { items, delivery_address_id, payment_method, total_amount } = req.body;

    const buyer_id = req.user ? (req.user.id || req.user._id) : req.body.buyer_id;
    if (!buyer_id) {
      return res.status(401).json({ success: false, message: 'Buyer authentication required' });
    }

    if (!items || items.length === 0) {
      return res.status(400).json({ success: false, message: 'Cart items cannot be empty' });
    }

    // Generate readable Order Number
    const order_number = 'ORD-' + Math.floor(10000 + Math.random() * 90000);

    // Calculate delivery ETA: 3 days from now
    const deliveryEta = new Date();
    deliveryEta.setDate(deliveryEta.getDate() + 3);

    // Process and snapshot each item directly into Order
    const embeddedItems = [];
    for (const item of items) {
      const bId = item.book_id || item._id;
      let dbBook = null;
      if (bId && String(bId).match(/^[0-9a-fA-F]{24}$/)) {
        dbBook = await Book.findById(bId);
      }

      const itemTitle = dbBook?.title || item.title || 'Academic Book';
      const itemAuthor = dbBook?.author_or_publisher || dbBook?.author || item.author || '';
      const itemPrice = Number(item.price ?? item.expected_price ?? dbBook?.expected_price ?? 0);
      const itemType = (dbBook?.book_type || item.book_type || 'reseller').toLowerCase();
      const itemCondition = dbBook?.condition || item.condition || 'Good';
      const itemImage = dbBook?.image_front_url || item.image_front_url || item.image || '';
      const sellerId = dbBook?.seller_id || item.seller_id || null;
      const qty = Number(item.quantity || 1);

      embeddedItems.push({
        book_id: dbBook?._id || (String(bId).match(/^[0-9a-fA-F]{24}$/) ? bId : null),
        price: itemPrice,
        quantity: qty
      });

      // Handle stock and old book deletion
      if (dbBook) {
        if (itemType === 'reseller') {
          // OLD / RESELL BOOK: Automatically deleted from database upon purchase!
          await Book.findByIdAndDelete(dbBook._id);
          try {
            await BookFilterMapping.deleteMany({ book_id: dbBook._id });
          } catch (delErr) {
            console.warn('Filter mapping cleanup error:', delErr.message);
          }
        } else {
          // NEW BOOK: Decrement stock added and managed by admin
          dbBook.stock = Math.max(0, (dbBook.stock || 1) - qty);
          if (dbBook.stock === 0) {
            dbBook.status = 'INACTIVE';
          }
          await dbBook.save();
        }
      }
    }

    const newOrder = new Order({
      order_number,
      buyer_id,
      delivery_address_id: delivery_address_id || null,
      items: embeddedItems,
      total_amount: Number(total_amount) || 0,
      payment_method: payment_method || 'UPI',
      payment_status: payment_method === 'COD' ? 'PENDING' : 'PAID',
      order_status: 'PLACED',
      delivery_eta: deliveryEta,
      delivery_agent_name: 'Delivery Partner',
      delivery_agent_phone: 'Support Helpdesk'
    });

    const savedOrder = await newOrder.save();

    // Create real notification for buyer
    try {
      await Notification.create({
        user_id: buyer_id,
        title: `Order Placed - ${order_number}`,
        message: `Your order #${order_number} for ${embeddedItems.length} item(s) has been placed successfully.`,
        type: 'ORDER_UPDATE',
        is_read: false
      });
    } catch (notifErr) {
      console.warn('Could not create order notification:', notifErr.message);
    }

    // Automatically empty buyer's cart in database once order is successfully created
    try {
      await Cart.findOneAndUpdate({ user_id: buyer_id }, { $set: { items: [] } });
    } catch (cartErr) {
      console.warn('Could not clear cart after order conversion:', cartErr.message);
    }

    res.status(201).json({
      success: true,
      message: 'Order placed successfully!',
      data: {
        order: savedOrder,
        items: savedOrder.items
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all orders for logged-in user
// @route   GET /api/orders/my-orders
export const getMyOrders = async (req, res) => {
  try {
    const userId = req.user ? (req.user.id || req.user._id) : null;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }

    const orders = await Order.find({ buyer_id: userId })
      .populate('delivery_address_id')
      .populate('items.book_id')
      .sort({ createdAt: -1 });

    const formattedOrders = orders.map((order) => {
      const orderObj = order.toObject();
      const items = (order.items && order.items.length > 0)
        ? order.items.map(it => {
            const b = it.book_id && typeof it.book_id === 'object' ? it.book_id : {};
            return {
              ...it,
              book: b,
              book_id: b._id || it.book_id,
              title: b.title || it.title || 'Book',
              author: b.author || b.author_or_publisher || it.author || '',
              author_or_publisher: b.author_or_publisher || b.author || '',
              image_front_url: b.image_front_url || it.image_front_url || '',
              book_type: b.book_type || it.book_type || 'reseller',
              condition: b.condition || it.condition || 'Good',
              price: it.price ?? it.price_at_purchase ?? b.expected_price ?? 0,
              price_at_purchase: it.price ?? it.price_at_purchase ?? b.expected_price ?? 0,
              quantity: it.quantity || 1
            };
          })
        : [];
      return {
        ...orderObj,
        items
      };
    });

    res.json({
      success: true,
      count: formattedOrders.length,
      data: formattedOrders
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get order tracking details by order number or ID
// @route   GET /api/orders/:orderIdentifier
export const getOrderByNumber = async (req, res) => {
  try {
    const identifier = req.params.orderIdentifier;

    let order = await Order.findOne({ 
      $or: [
        { order_number: identifier.toUpperCase() },
        { _id: identifier.match(/^[0-9a-fA-F]{24}$/) ? identifier : null }
      ]
    })
      .populate('delivery_address_id')
      .populate('buyer_id', 'firstName lastName email phone')
      .populate('items.book_id');

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    const orderObj = order.toObject();
    const items = (order.items && order.items.length > 0)
      ? order.items.map(it => {
          const b = it.book_id && typeof it.book_id === 'object' ? it.book_id : {};
          return {
            ...it,
            book: b,
            book_id: b._id || it.book_id,
            title: b.title || it.title || 'Book',
            author: b.author || b.author_or_publisher || it.author || '',
            author_or_publisher: b.author_or_publisher || b.author || '',
            image_front_url: b.image_front_url || it.image_front_url || '',
            book_type: b.book_type || it.book_type || 'reseller',
            condition: b.condition || it.condition || 'Good',
            price: it.price ?? it.price_at_purchase ?? b.expected_price ?? 0,
            price_at_purchase: it.price ?? it.price_at_purchase ?? b.expected_price ?? 0,
            quantity: it.quantity || 1
          };
        })
      : [];

    res.json({
      success: true,
      data: {
        ...orderObj,
        items
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Cancel an order
// @route   PUT /api/orders/:id/cancel
export const cancelOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    if (['OUT_FOR_DELIVERY', 'DELIVERED'].includes(order.order_status)) {
      return res.status(400).json({
        success: false,
        message: 'Order cannot be cancelled as it is already out for delivery or delivered. Please initiate a return.'
      });
    }

    order.order_status = 'CANCELLED';
    await order.save();

    try {
      if (order.buyer_id) {
        await Notification.create({
          user_id: order.buyer_id,
          title: `Order Cancelled - ${order.order_number}`,
          message: `Your order #${order.order_number} has been cancelled. Any refund has been initiated to your source payment method.`,
          type: 'ORDER_UPDATE',
          is_read: false
        });
      }
    } catch (notifErr) {
      console.warn('Could not create cancel notification:', notifErr.message);
    }

    res.json({
      success: true,
      message: 'Order cancelled successfully. Refund initiated to your source payment method.',
      data: order
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update order status (Admin/Logistics)
// @route   PUT /api/orders/:id/status
export const updateOrderStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { order_status: status },
      { new: true }
    );

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    try {
      if (order.buyer_id) {
        await Notification.create({
          user_id: order.buyer_id,
          title: `Order Status Updated: ${status}`,
          message: `Order #${order.order_number} status has been updated to ${status}.`,
          type: 'ORDER_UPDATE',
          is_read: false
        });
      }
    } catch (notifErr) {
      console.warn('Could not create order update notification:', notifErr.message);
    }

    res.json({ success: true, message: `Order status updated to ${status}`, data: order });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

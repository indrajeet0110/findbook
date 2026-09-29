import User from '../models/User.js';
import Book from '../models/Book.js';
import Order from '../models/Order.js';
import Category from '../models/Category.js';
import ShopConfig from '../models/ShopConfig.js';

// @desc    Get aggregate KPI dashboard metrics directly from MongoDB
// @route   GET /api/admin/metrics
export const getAdminMetrics = async (req, res) => {
  try {
    const totalUsers = await User.countDocuments({ role: { $in: ['user', 'deliveryboy'] } });
    const totalBooks = await Book.countDocuments();
    const activeListings = await Book.countDocuments({ status: 'ACTIVE' });
    const totalOrders = await Order.countDocuments();
    const totalCategories = await Category.countDocuments();
    
    // Read inquiries from ShopConfig
    const shopConfig = await ShopConfig.findOne();
    const allInquiries = shopConfig?.contact_messages || [];
    const totalInquiries = allInquiries.length;
    const pendingInquiries = allInquiries.filter(m => String(m.status).toUpperCase() === 'PENDING').length;

    // Calculate total revenue from paid orders
    const paidOrders = await Order.find({ payment_status: 'PAID' });
    const totalRevenue = paidOrders.reduce((acc, curr) => acc + (curr.total_amount || 0), 0);

    const pendingPickups = await Order.countDocuments({ order_status: { $in: ['PLACED', 'CONFIRMED'] } });
    const activeDeliveries = await Order.countDocuments({ order_status: { $in: ['DISPATCHED', 'OUT_FOR_DELIVERY'] } });
    const returnRequests = await Order.countDocuments({ order_status: { $in: ['RETURN_REQUESTED', 'RETURNED'] } });

    res.json({
      success: true,
      data: {
        totalRevenue,
        totalOrders,
        activeListings,
        totalBooks,
        totalUsers,
        totalCategories,
        totalInquiries,
        pendingInquiries,
        pendingPickups,
        activeDeliveries,
        returnRequests,
        fulfillmentRate: totalOrders > 0 ? `${Math.round(((totalOrders - returnRequests) / totalOrders) * 100)}%` : '100%'
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all orders for admin table
// @route   GET /api/admin/orders
export const getAdminOrders = async (req, res) => {
  try {
    const orders = await Order.find()
      .populate('buyer_id', 'firstName lastName email phone')
      .populate('delivery_address_id')
      .populate('items.book_id')
      .sort({ createdAt: -1 });

    const ordersWithItems = orders.map((order) => {
      const items = (order.items && order.items.length > 0)
        ? order.items.map(it => {
            const b = it.book_id && typeof it.book_id === 'object' ? it.book_id : {};
            return {
              ...it,
              book: b,
              book_id: b._id || it.book_id,
              title: b.title || it.title || 'Book',
              author: b.author || b.author_or_publisher || it.author || '',
              image_front_url: b.image_front_url || it.image_front_url || '',
              price: it.price ?? it.price_at_purchase ?? b.expected_price ?? 0,
              quantity: it.quantity || 1
            };
          })
        : [];
      return {
        ...order.toObject(),
        items
      };
    });

    res.json({
      success: true,
      count: ordersWithItems.length,
      data: ordersWithItems
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update order status
// @route   PUT /api/admin/orders/:id/status
export const updateAdminOrderStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { order_status: status },
      { new: true }
    ).populate('buyer_id', 'firstName lastName email');

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    res.json({ success: true, message: `Order marked as ${status}`, data: order });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all registered users with metrics
// @route   GET /api/admin/users
export const getAdminUsers = async (req, res) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    
    // Attach order counts and book listings count for each user
    const usersWithStats = await Promise.all(
      users.map(async (u) => {
        const orderCount = await Order.countDocuments({ buyer_id: u._id });
        const listedBooksCount = await Book.countDocuments({ seller_id: u._id });
        return {
          ...u.toObject(),
          orderCount,
          listedBooksCount
        };
      })
    );

    res.json({
      success: true,
      count: usersWithStats.length,
      data: usersWithStats
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Toggle user status (Active / Banned)
// @route   PUT /api/admin/users/:id/toggle-status
export const toggleUserStatus = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    user.status = user.status === 'banned' ? 'active' : 'banned';
    await user.save();

    res.json({ success: true, message: `User status changed to ${user.status}`, data: user });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all verified resellers & sellers with listings & payouts
// @route   GET /api/admin/resellers
export const getAdminResellers = async (req, res) => {
  try {
    // Find users who have listed books or have role 'user'
    const sellers = await User.find({ role: 'user' }).select('-password');

    const resellersData = await Promise.all(
      sellers.map(async (seller) => {
        const books = await Book.find({ seller_id: seller._id });
        const soldBooks = books.filter(b => b.status === 'SOLD');
        const activeBooks = books.filter(b => b.status === 'ACTIVE');
        const totalEarnings = soldBooks.reduce((sum, b) => sum + (b.expected_price || 0), 0);

        return {
          _id: seller._id,
          firstName: seller.firstName,
          lastName: seller.lastName,
          email: seller.email,
          phone: seller.phone || 'Not provided',
          college: seller.college || '—',
          joinedAt: seller.createdAt,
          totalListings: books.length,
          activeListings: activeBooks.length,
          soldListings: soldBooks.length,
          totalEarnings,
          payoutStatus: totalEarnings > 0 ? 'ELIGIBLE' : 'NO_EARNINGS',
          kycStatus: 'VERIFIED'
        };
      })
    );

    res.json({
      success: true,
      count: resellersData.length,
      data: resellersData
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get Logistics & Deliveries
// @route   GET /api/admin/deliveries
export const getAdminDeliveries = async (req, res) => {
  try {
    const deliveries = await Order.find()
      .populate('buyer_id', 'firstName lastName email phone')
      .populate('delivery_address_id')
      .populate('items.book_id')
      .sort({ createdAt: -1 });

    const deliveryList = deliveries.map((order) => {
      const items = (order.items && order.items.length > 0) ? order.items : [];
      return {
        _id: order._id,
        order_number: order.order_number,
        buyer: order.buyer_id,
        address: order.delivery_address_id,
        order_status: order.order_status,
        delivery_agent_name: order.delivery_agent_name || 'Delivery Partner',
        delivery_agent_phone: order.delivery_agent_phone || 'Support Helpdesk',
        delivery_eta: order.delivery_eta,
        itemsCount: items.length,
        items,
        collection_issue: order.collection_issue || null,
        total_amount: order.total_amount,
        createdAt: order.createdAt
      };
    });

    res.json({
      success: true,
      count: deliveryList.length,
      data: deliveryList
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get Returns and Cancellations
// @route   GET /api/admin/returns
export const getAdminReturns = async (req, res) => {
  try {
    const returns = await Order.find({
      order_status: { $in: ['RETURN_REQUESTED', 'RETURNED', 'CANCELLED'] }
    })
      .populate('buyer_id', 'firstName lastName email phone')
      .populate('delivery_address_id')
      .sort({ updatedAt: -1 });

    const returnList = returns.map((order) => {
      const items = (order.items && order.items.length > 0) ? order.items : [];
      return {
        ...order.toObject(),
        items
      };
    });

    res.json({
      success: true,
      count: returnList.length,
      data: returnList
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get Business Reports & Breakdown
// @route   GET /api/admin/reports
export const getAdminReports = async (req, res) => {
  try {
    const categories = await Category.find();
    const categoryStats = await Promise.all(
      categories.map(async (cat) => {
        const count = await Book.countDocuments({ category_id: cat._id });
        return {
          categoryName: cat.name,
          bookCount: count
        };
      })
    );

    const bookTypeStats = [
      { type: 'New Books', count: await Book.countDocuments({ book_type: 'new' }) },
      { type: 'Reseller Books', count: await Book.countDocuments({ book_type: 'reseller' }) }
    ];

    const orders = await Order.find().sort({ createdAt: -1 }).limit(10);

    res.json({
      success: true,
      data: {
        categoryStats,
        bookTypeStats,
        conditionStats: bookTypeStats,
        recentActivity: orders
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Moderate listing (Approve / Reject)
// @route   PUT /api/admin/listings/:id/status
export const moderateListing = async (req, res) => {
  try {
    const { status } = req.body; // 'ACTIVE', 'INACTIVE', 'REJECTED'
    const book = await Book.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );

    if (!book) {
      return res.status(404).json({ success: false, message: 'Book listing not found' });
    }

    res.json({ success: true, message: `Listing marked as ${status}`, data: book });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

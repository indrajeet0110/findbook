import Transaction from '../models/Transaction.js';
import Order from '../models/Order.js';
import User from '../models/User.js';

/**
 * Helper to record complete transaction statements for an order:
 * 1. Platform Credit (Gross order amount from customer)
 * 2. Delivery Fee & Delivery Boy Payout (Driver earnings)
 * 3. Seller Payouts (Item earnings for sellers)
 * 4. Platform Commission (Marketplace cut)
 */
export const recordOrderTransactions = async (order, bookDetailsList = [], options = {}) => {
  try {
    if (!order) return;

    const orderId = order._id;
    const orderNumber = order.order_number || `ORD-${orderId}`;
    const paymentMethod = order.payment_method || 'RAZORPAY';
    const totalAmount = Number(order.total_amount || 0);
    const buyerId = order.buyer_id;
    const gatewayRef = options.payment_gateway_ref || order.razorpay_payment_id || '';
    const initialStatus = paymentMethod === 'COD' ? 'PENDING' : 'COMPLETED';

    const transactionsCreated = [];

    // 1. PLATFORM CREDIT STATEMENT (Gross customer payment)
    const platformCreditId = `TXN-CR-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
    const platformTxn = await Transaction.create({
      transaction_id: platformCreditId,
      order_id: orderId,
      order_number: orderNumber,
      user_id: buyerId,
      recipient_name: 'FINDBOOKS Platform',
      role: 'platform',
      category: 'PLATFORM_CREDIT',
      direction: 'CREDIT',
      amount: totalAmount,
      currency: 'INR',
      payment_method: paymentMethod,
      payment_gateway_ref: gatewayRef,
      status: initialStatus,
      statement: `Platform Credit: Received ₹${totalAmount} for Order #${orderNumber} via ${paymentMethod}`,
      breakdown: {
        book_price: totalAmount,
        platform_commission: 0,
        seller_earnings: 0,
        delivery_fee: 0,
        delivery_earnings: 0
      },
      metadata: {
        buyer_id: buyerId,
        payment_status: order.payment_status,
        item_count: order.items?.length || 0
      }
    });
    transactionsCreated.push(platformTxn);

    // 2. SELLER PAYOUT STATEMENTS (for each seller)
    let totalSellerPayouts = 0;
    let totalPlatformCommission = 0;

    for (const item of bookDetailsList) {
      const sellerId = item.seller_id;
      const itemPrice = Number(item.price || item.expected_price || 0) * Number(item.quantity || 1);
      const isReseller = (item.book_type || 'reseller').toLowerCase() === 'reseller';

      if (itemPrice > 0) {
        // Platform fee: 15% commission kept by platform, 85% debited to seller
        const commissionRate = 0.15;
        const commissionAmt = Math.round(itemPrice * commissionRate);
        const sellerEarnings = Math.max(0, itemPrice - commissionAmt);

        totalSellerPayouts += sellerEarnings;
        totalPlatformCommission += commissionAmt;

        if (sellerId) {
          const sellerTxnId = `TXN-SEL-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
          const sellerTxn = await Transaction.create({
            transaction_id: sellerTxnId,
            order_id: orderId,
            order_number: orderNumber,
            user_id: sellerId,
            recipient_name: item.seller_name || 'Book Seller',
            role: 'seller',
            category: 'SELLER_PAYOUT',
            direction: 'CREDIT',
            amount: sellerEarnings,
            currency: 'INR',
            payment_method: paymentMethod === 'COD' ? 'COD' : 'INTERNAL_WALLET',
            payment_gateway_ref: gatewayRef,
            status: 'PENDING', // Payout pending until delivery completion
            statement: `Seller Payout: ₹${sellerEarnings} allocated for book "${item.title || 'Book'}" (Order #${orderNumber})`,
            breakdown: {
              book_price: itemPrice,
              platform_commission: commissionAmt,
              seller_earnings: sellerEarnings
            },
            metadata: {
              book_id: item.book_id || item._id,
              book_title: item.title,
              seller_id: sellerId,
              commission_rate: `${commissionRate * 100}%`
            }
          });
          transactionsCreated.push(sellerTxn);
        }
      }
    }

    // 3. DELIVERY BOY PAYOUT & DELIVERY CHARGE STATEMENT
    const estimatedDeliveryFee = Math.max(35, Math.round(totalAmount * 0.1)); // ~₹35 - ₹60
    const driverEarnings = Math.round(estimatedDeliveryFee * 0.75); // 75% of delivery fee to delivery boy

    const driverTxnId = `TXN-DRV-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
    const driverTxn = await Transaction.create({
      transaction_id: driverTxnId,
      order_id: orderId,
      order_number: orderNumber,
      recipient_name: order.delivery_agent_name || 'Delivery Partner Pool',
      role: 'deliveryboy',
      category: 'DELIVERY_PAYOUT',
      direction: 'CREDIT',
      amount: driverEarnings,
      currency: 'INR',
      payment_method: 'INTERNAL_WALLET',
      status: 'PENDING', // Cleared upon successful doorstep delivery
      statement: `Delivery Boy Payout: ₹${driverEarnings} allocated for delivering Order #${orderNumber}`,
      breakdown: {
        delivery_fee: estimatedDeliveryFee,
        delivery_earnings: driverEarnings
      },
      metadata: {
        order_id: orderId,
        order_number: orderNumber,
        delivery_agent: order.delivery_agent_name || 'Assigned Driver'
      }
    });
    transactionsCreated.push(driverTxn);

    // 4. PLATFORM NET COMMISSION STATEMENT
    const platformCommissionId = `TXN-COMM-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
    const commTxn = await Transaction.create({
      transaction_id: platformCommissionId,
      order_id: orderId,
      order_number: orderNumber,
      role: 'platform',
      category: 'PLATFORM_COMMISSION',
      direction: 'CREDIT',
      amount: totalPlatformCommission + (estimatedDeliveryFee - driverEarnings),
      currency: 'INR',
      payment_method: paymentMethod,
      status: initialStatus,
      statement: `Platform Commission: Net fee earned ₹${totalPlatformCommission + (estimatedDeliveryFee - driverEarnings)} from Order #${orderNumber}`,
      breakdown: {
        platform_commission: totalPlatformCommission,
        delivery_fee: estimatedDeliveryFee - driverEarnings
      },
      metadata: {
        order_id: orderId,
        order_number: orderNumber
      }
    });
    transactionsCreated.push(commTxn);

    return transactionsCreated;
  } catch (err) {
    console.error('Error logging order transactions:', err.message);
  }
};

/**
 * Helper called when delivery partner verifies Pickup OTP from Reseller Seller:
 * 1. Debits platform / marks SELLER_PAYOUT transaction as COMPLETED
 * 2. Creates a PLATFORM_DEBIT statement recording seller payout disbursement
 */
export const completeSellerPayout = async (orderId) => {
  try {
    if (!orderId) return;
    const order = await Order.findById(orderId);
    if (!order) return;

    // Prevent duplicate payout logs if already disbursed
    const existingDebit = await Transaction.findOne({ order_id: orderId, direction: 'DEBIT', category: 'SELLER_PAYOUT' });
    if (existingDebit) {
      return;
    }

    // 1. Mark existing pending seller payout transaction as COMPLETED
    await Transaction.updateMany(
      { order_id: orderId, category: 'SELLER_PAYOUT', direction: 'CREDIT' },
      { $set: { status: 'COMPLETED' } }
    );

    // 2. Also log a PLATFORM_DEBIT transaction representing the outflow from platform to reseller seller
    const sellerTxns = await Transaction.find({ order_id: orderId, category: 'SELLER_PAYOUT', direction: 'CREDIT' });
    for (const stxn of sellerTxns) {
      const debitTxnId = `TXN-DB-SEL-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
      await Transaction.create({
        transaction_id: debitTxnId,
        order_id: orderId,
        order_number: order.order_number,
        user_id: stxn.user_id,
        recipient_name: stxn.recipient_name || 'Reseller Seller',
        role: 'platform',
        category: 'SELLER_PAYOUT',
        direction: 'DEBIT',
        amount: stxn.amount,
        currency: 'INR',
        payment_method: 'INTERNAL_WALLET',
        status: 'COMPLETED',
        statement: `Platform Debit: ₹${stxn.amount} disbursed to ${stxn.recipient_name} upon pickup OTP confirmation (Order #${order.order_number})`,
        breakdown: stxn.breakdown,
        metadata: {
          order_id: orderId,
          order_number: order.order_number,
          trigger: 'PICKUP_OTP_VERIFIED'
        }
      });
    }
  } catch (err) {
    console.error('Error completing seller payout:', err.message);
  }
};

/**
 * Helper called when delivery partner verifies Delivery OTP from Customer:
 * 1. For Prepaid orders: Marks PLATFORM_CREDIT, DELIVERY_PAYOUT, PLATFORM_COMMISSION as COMPLETED
 * 2. For COD orders: Marks DELIVERY_PAYOUT and PLATFORM_COMMISSION as COMPLETED, 
 *    while PLATFORM_CREDIT stays PENDING until driver deposits cash to platform via UPI / EOD Hub.
 */
export const completeDeliveryAndCodTransactions = async (orderId) => {
  try {
    if (!orderId) return;
    const order = await Order.findById(orderId);
    if (!order) return;

    if (order.payment_method === 'COD') {
      // For COD: Driver earned payout & platform commission is recognized, but cash is still in driver's hand (Pending platform deposit)
      await Transaction.updateMany(
        { order_id: orderId, category: { $in: ['DELIVERY_PAYOUT', 'PLATFORM_COMMISSION'] } },
        { $set: { status: 'COMPLETED' } }
      );
    } else {
      // For Prepaid orders: Platform already has the funds, mark all COMPLETED
      await Transaction.updateMany(
        { order_id: orderId, category: { $in: ['PLATFORM_CREDIT', 'DELIVERY_PAYOUT', 'PLATFORM_COMMISSION'] } },
        { $set: { status: 'COMPLETED' } }
      );
    }
  } catch (err) {
    console.error('Error completing delivery transactions:', err.message);
  }
};

/**
 * Helper called when a reseller seller sells a book outside after customer purchase:
 * 1. Debits the 15% cancellation penalty from the seller
 * 2. Credits the 15% penalty to the Platform financial ledger
 * 3. Cancels/reverses pending payouts associated with the order
 */
export const recordSellerPenaltyTransaction = async (orderId, penaltyAmount, reason, driverName) => {
  try {
    if (!orderId || !penaltyAmount) return;
    const order = await Order.findById(orderId).populate('items.seller_id');
    if (!order) return;

    const firstItem = order.items?.[0] || {};
    const sellerObj = firstItem.seller_id;
    const sellerId = sellerObj?._id || sellerObj || order.buyer_id;
    const sellerName = firstItem.seller_name || (sellerObj?.firstName ? `${sellerObj.firstName} ${sellerObj.lastName || ''}`.trim() : (sellerObj?.name || 'Campus Reseller'));
    const orderNumber = order.order_number || `ORD-${order._id}`;
    const bookPrice = Number(firstItem.price || order.total_amount || 0);

    // 1. Mark pending seller payout and driver payout as REVERSED
    await Transaction.updateMany(
      { order_id: orderId, category: { $in: ['SELLER_PAYOUT', 'DELIVERY_PAYOUT', 'PLATFORM_CREDIT', 'PLATFORM_COMMISSION'] } },
      { $set: { status: 'REVERSED' } }
    );

    // 2. Create SELLER_PENALTY Transaction (Debit from Seller)
    const penaltyTxnId = `TXN-PNL-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
    const penaltyTxn = await Transaction.create({
      transaction_id: penaltyTxnId,
      order_id: order._id,
      order_number: orderNumber,
      user_id: sellerId,
      recipient_name: sellerName,
      role: 'seller',
      category: 'SELLER_PENALTY',
      direction: 'DEBIT',
      amount: Number(penaltyAmount),
      currency: 'INR',
      payment_method: 'INTERNAL_WALLET',
      status: 'COMPLETED',
      statement: `Seller Penalty (15%): ₹${penaltyAmount} debited from ${sellerName} for selling book "${firstItem.title || 'Book'}" outside after order was placed (Order #${orderNumber})`,
      breakdown: {
        book_price: bookPrice,
        platform_commission: Number(penaltyAmount),
        seller_earnings: 0,
        delivery_fee: 0,
        delivery_earnings: 0
      },
      metadata: {
        order_id: order._id,
        order_number: orderNumber,
        reason: reason || 'Book sold outside after purchase',
        reported_by: driverName || 'Delivery Partner',
        penalty_percentage: '15%'
      }
    });

    // 3. Create PLATFORM_CREDIT Transaction for Penalty Collection (Platform compensation)
    const platformIncomeId = `TXN-CR-PNL-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
    await Transaction.create({
      transaction_id: platformIncomeId,
      order_id: order._id,
      order_number: orderNumber,
      recipient_name: 'FINDBOOKS Platform',
      role: 'platform',
      category: 'PLATFORM_COMMISSION',
      direction: 'CREDIT',
      amount: Number(penaltyAmount),
      currency: 'INR',
      payment_method: 'INTERNAL_WALLET',
      status: 'COMPLETED',
      statement: `Platform Income: ₹${penaltyAmount} penalty collected from seller ${sellerName} for selling book outside on Order #${orderNumber}`,
      breakdown: {
        platform_commission: Number(penaltyAmount)
      },
      metadata: {
        order_id: order._id,
        order_number: orderNumber,
        trigger: 'SELLER_SOLD_OUTSIDE_PENALTY'
      }
    });

    return penaltyTxn;
  } catch (err) {
    console.error('Error recording seller penalty transaction:', err.message);
  }
};

/**
 * Helper called when a return order is collected and verified by delivery partner:
 * 1. Debits the refund amount from the Platform financial ledger to the Buyer
 * 2. Records BUYER_REFUND transaction in the ledger
 */
export const recordOrderRefundTransaction = async (returnOrder) => {
  try {
    if (!returnOrder) return;
    const refundTxnId = returnOrder.refund_ref || `TXN-REF-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
    const buyerId = returnOrder.buyer_id?._id || returnOrder.buyer_id;
    const recipientName = returnOrder.buyer_name || 'Customer';
    const amount = Number(returnOrder.refund_amount || 0);

    const refundTxn = await Transaction.create({
      transaction_id: refundTxnId,
      order_id: returnOrder.order_id,
      order_number: returnOrder.order_number,
      user_id: buyerId,
      recipient_name: recipientName,
      role: 'buyer',
      category: 'BUYER_REFUND',
      direction: 'DEBIT',
      amount: amount,
      currency: 'INR',
      payment_method: returnOrder.refund_method || 'UPI',
      payment_gateway_ref: returnOrder.refund_upi_id || '',
      status: 'COMPLETED',
      statement: `Buyer Refund: ₹${amount} refunded to ${recipientName} (${returnOrder.refund_method || 'UPI'}) for returned Order #${returnOrder.order_number}`,
      metadata: {
        return_order_id: returnOrder._id,
        order_number: returnOrder.order_number,
        refund_method: returnOrder.refund_method,
        refund_upi_id: returnOrder.refund_upi_id,
        reason: returnOrder.reason
      }
    });

    return refundTxn;
  } catch (err) {
    console.error('Error recording order refund transaction:', err.message);
  }
};

// @desc    Get all transactions (Admin Ledger)
// @route   GET /api/transactions
export const getAllTransactions = async (req, res) => {
  try {
    const {
      category,
      direction,
      status,
      role,
      search,
      page = 1,
      limit = 50,
      startDate,
      endDate
    } = req.query;

    const filter = {};

    if (category) filter.category = category;
    if (direction) filter.direction = direction;
    if (status) filter.status = status;
    if (role) filter.role = role;

    if (search) {
      filter.$or = [
        { transaction_id: { $regex: search, $options: 'i' } },
        { order_number: { $regex: search, $options: 'i' } },
        { statement: { $regex: search, $options: 'i' } },
        { recipient_name: { $regex: search, $options: 'i' } },
        { payment_gateway_ref: { $regex: search, $options: 'i' } }
      ];
    }

    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) filter.createdAt.$gte = new Date(startDate);
      if (endDate) filter.createdAt.$lte = new Date(endDate);
    }

    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const skip = (pageNum - 1) * limitNum;

    const [transactions, totalCount] = await Promise.all([
      Transaction.find(filter)
        .populate('user_id', 'name firstName lastName email phone role')
        .populate('order_id', 'order_number total_amount order_status payment_status')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      Transaction.countDocuments(filter)
    ]);

    // Aggregate summary stats
    const statsAgg = await Transaction.aggregate([
      {
        $group: {
          _id: '$category',
          totalAmount: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      }
    ]);

    const summary = {
      total_platform_credit: 0,
      total_seller_payouts: 0,
      total_delivery_payouts: 0,
      total_platform_commission: 0,
      total_refunds: 0
    };

    statsAgg.forEach(item => {
      if (item._id === 'PLATFORM_CREDIT') summary.total_platform_credit = item.totalAmount;
      if (item._id === 'SELLER_PAYOUT') summary.total_seller_payouts = item.totalAmount;
      if (item._id === 'DELIVERY_PAYOUT') summary.total_delivery_payouts = item.totalAmount;
      if (item._id === 'PLATFORM_COMMISSION') summary.total_platform_commission = item.totalAmount;
      if (item._id === 'CUSTOMER_REFUND') summary.total_refunds = item.totalAmount;
    });

    // Minus all debits (driver payouts, seller payouts, refunds) from gross platform credits
    summary.gross_platform_credit = summary.total_platform_credit;
    const totalDebits = summary.total_seller_payouts + summary.total_delivery_payouts + summary.total_refunds;
    summary.total_debits = totalDebits;
    summary.total_platform_credit = Math.max(0, summary.gross_platform_credit - totalDebits);
    summary.net_platform_credit = summary.total_platform_credit;

    res.json({
      success: true,
      data: transactions,
      pagination: {
        total: totalCount,
        page: pageNum,
        pages: Math.ceil(totalCount / limitNum),
        limit: limitNum
      },
      summary
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get transactions for logged in user (Seller / Driver statement)
// @route   GET /api/transactions/my
export const getMyTransactions = async (req, res) => {
  try {
    const userId = req.user ? (req.user.id || req.user._id) : null;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }

    const transactions = await Transaction.find({ user_id: userId })
      .populate('order_id', 'order_number order_status total_amount')
      .sort({ createdAt: -1 });

    const totalEarned = transactions
      .filter(t => t.direction === 'CREDIT' && t.status === 'COMPLETED')
      .reduce((sum, t) => sum + (t.amount || 0), 0);

    const pendingPayout = transactions
      .filter(t => t.direction === 'CREDIT' && t.status === 'PENDING')
      .reduce((sum, t) => sum + (t.amount || 0), 0);

    res.json({
      success: true,
      data: transactions,
      stats: {
        totalEarned,
        pendingPayout,
        transactionCount: transactions.length
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update transaction status (e.g. process Seller/Delivery Payout)
// @route   PUT /api/transactions/:id/status
export const updateTransactionStatus = async (req, res) => {
  try {
    const { status, payment_gateway_ref, note } = req.body;
    const txn = await Transaction.findById(req.params.id);

    if (!txn) {
      return res.status(404).json({ success: false, message: 'Transaction not found' });
    }

    if (status) txn.status = status;
    if (payment_gateway_ref) txn.payment_gateway_ref = payment_gateway_ref;
    if (note) {
      txn.metadata = { ...txn.metadata, admin_note: note, processed_at: new Date() };
    }

    const updated = await txn.save();
    res.json({ success: true, data: updated, message: `Transaction marked as ${status}` });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Create manual adjustment / payout entry
// @route   POST /api/transactions/manual
export const createManualTransaction = async (req, res) => {
  try {
    const {
      user_id,
      recipient_name,
      role,
      category,
      direction,
      amount,
      payment_method,
      payment_gateway_ref,
      statement,
      status = 'COMPLETED',
      metadata
    } = req.body;

    if (!category || !direction || !amount || !statement) {
      return res.status(400).json({ success: false, message: 'Category, direction, amount, and statement are required' });
    }

    const transaction_id = `TXN-MAN-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;

    const newTxn = await Transaction.create({
      transaction_id,
      user_id: user_id || null,
      recipient_name: recipient_name || 'User',
      role: role || 'platform',
      category,
      direction,
      amount: Number(amount),
      currency: 'INR',
      payment_method: payment_method || 'BANK_TRANSFER',
      payment_gateway_ref: payment_gateway_ref || '',
      status,
      statement,
      metadata: metadata || {}
    });

    res.status(201).json({ success: true, data: newTxn, message: 'Transaction record created successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get dashboard statistics for financial ledger
// @route   GET /api/transactions/stats
export const getTransactionStats = async (req, res) => {
  try {
    const stats = await Transaction.aggregate([
      {
        $group: {
          _id: { category: '$category', status: '$status' },
          totalAmount: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      }
    ]);

    res.json({ success: true, data: stats });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

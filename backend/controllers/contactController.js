import ShopConfig from '../models/ShopConfig.js';

// Helper to get or initialize the platform's ShopConfig document
const getOrCreateShopConfig = async () => {
  let config = await ShopConfig.findOne({ is_active: true });
  if (!config) {
    config = await ShopConfig.findOne();
  }
  if (!config) {
    config = await ShopConfig.create({
      shop_name: 'FINDBOOKS Central Hub',
      address_line: 'Near University Ground, Navrangpura',
      area: 'Navrangpura',
      city: 'Ahmedabad',
      state: 'Gujarat',
      pincode: '380009',
      latitude: 23.0373,
      longitude: 72.5524,
      contact_messages: []
    });
  }
  if (!Array.isArray(config.contact_messages)) {
    config.contact_messages = [];
  }
  return config;
};

/**
 * @desc    Create / Submit a contact message inquiry (stored in ShopConfig)
 * @route   POST /api/contact OR POST /api/contact-messages
 * @access  Public
 */
export const createContactMessage = async (req, res) => {
  try {
    const { name, email, phone, subject, category, message } = req.body;

    if (!name || !email || !message) {
      return res.status(400).json({
        success: false,
        message: 'Please provide full name, email address, and inquiry message.'
      });
    }

    // Basic email validation
    const emailRegex = /^\S+@\S+\.\S+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid email address.'
      });
    }

    const config = await getOrCreateShopConfig();

    const newMessage = {
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phone: phone ? phone.trim() : '',
      subject: subject ? subject.trim() : 'General Inquiry',
      category: category ? category.trim() : 'Customer Support',
      message: message.trim(),
      status: 'PENDING',
      createdAt: new Date()
    };

    config.contact_messages.unshift(newMessage);
    await config.save();

    const saved = config.contact_messages[0];

    res.status(201).json({
      success: true,
      message: 'Your inquiry has been submitted successfully! Our support team will reply within 4 hours.',
      data: saved
    });
  } catch (error) {
    console.error('Error in createContactMessage:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Server error while saving contact message'
    });
  }
};

export const submitContact = createContactMessage;

/**
 * @desc    Get all contact messages from ShopConfig (with optional status & search filters)
 * @route   GET /api/contact OR GET /api/contact-messages
 * @access  Public / Admin
 */
export const getContactMessages = async (req, res) => {
  try {
    const { status, search } = req.query;
    const config = await getOrCreateShopConfig();

    let messages = config.contact_messages || [];

    if (status && status !== 'ALL') {
      messages = messages.filter(m => String(m.status).toUpperCase() === status.toUpperCase());
    }

    if (search && String(search).trim()) {
      const q = String(search).trim().toLowerCase();
      messages = messages.filter(m => 
        (m.name && m.name.toLowerCase().includes(q)) ||
        (m.email && m.email.toLowerCase().includes(q)) ||
        (m.subject && m.subject.toLowerCase().includes(q)) ||
        (m.message && m.message.toLowerCase().includes(q))
      );
    }

    // Sort descending by creation date
    messages.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

    res.json({
      success: true,
      count: messages.length,
      data: messages
    });
  } catch (error) {
    console.error('Error in getContactMessages:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Server error while fetching contact messages'
    });
  }
};

/**
 * @desc    Get single contact message by ID from ShopConfig
 * @route   GET /api/contact/:id
 */
export const getContactMessageById = async (req, res) => {
  try {
    const config = await getOrCreateShopConfig();
    const message = config.contact_messages.id(req.params.id);

    if (!message) {
      return res.status(404).json({
        success: false,
        message: 'Contact message not found'
      });
    }

    res.json({
      success: true,
      data: message
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

/**
 * @desc    Update contact message status in ShopConfig
 * @route   PATCH /api/contact/:id/status
 */
export const updateContactMessageStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ['PENDING', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'];

    if (!validStatuses.includes(status?.toUpperCase())) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Allowed values: ${validStatuses.join(', ')}`
      });
    }

    const config = await getOrCreateShopConfig();
    const message = config.contact_messages.id(req.params.id);

    if (!message) {
      return res.status(404).json({
        success: false,
        message: 'Contact message not found'
      });
    }

    message.status = status.toUpperCase();
    await config.save();

    res.json({
      success: true,
      message: `Status updated to ${status.toUpperCase()}`,
      data: message
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

/**
 * @desc    Delete a contact message from ShopConfig
 * @route   DELETE /api/contact/:id
 */
export const deleteContactMessage = async (req, res) => {
  try {
    const config = await getOrCreateShopConfig();
    const message = config.contact_messages.id(req.params.id);

    if (!message) {
      return res.status(404).json({
        success: false,
        message: 'Contact message not found'
      });
    }

    config.contact_messages.pull(req.params.id);
    await config.save();

    res.json({
      success: true,
      message: 'Contact message deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

export default {
  createContactMessage,
  submitContact,
  getContactMessages,
  getContactMessageById,
  updateContactMessageStatus,
  deleteContactMessage
};

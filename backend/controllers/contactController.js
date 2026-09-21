import ContactMessage from '../models/ContactMessage.js';

/**
 * @desc    Create / Submit a contact message inquiry
 * @route   POST /api/contact OR POST /api/contact-messages OR POST /api/contact/create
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

    const newMessage = new ContactMessage({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phone: phone ? phone.trim() : undefined,
      subject: subject ? subject.trim() : 'General Inquiry',
      category: category ? category.trim() : 'Customer Support',
      message: message.trim(),
      status: 'PENDING'
    });

    const saved = await newMessage.save();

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
 * @desc    Get all contact messages (with optional status & search query filters)
 * @route   GET /api/contact OR GET /api/contact-messages
 * @access  Public / Admin
 */
export const getContactMessages = async (req, res) => {
  try {
    const { status, search } = req.query;
    let query = {};

    if (status && status !== 'ALL') {
      query.status = status.toUpperCase();
    }

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { subject: { $regex: search, $options: 'i' } },
        { message: { $regex: search, $options: 'i' } }
      ];
    }

    const messages = await ContactMessage.find(query).sort({ createdAt: -1 });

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
 * @desc    Get single contact message by ID
 * @route   GET /api/contact/:id
 */
export const getContactMessageById = async (req, res) => {
  try {
    const message = await ContactMessage.findById(req.params.id);
    if (!message) {
      return res.status(400).json({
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
 * @desc    Update contact message status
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

    const updated = await ContactMessage.findByIdAndUpdate(
      req.params.id,
      { status: status.toUpperCase() },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({
        success: false,
        message: 'Contact message not found'
      });
    }

    res.json({
      success: true,
      message: `Status updated to ${status.toUpperCase()}`,
      data: updated
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

/**
 * @desc    Delete a contact message
 * @route   DELETE /api/contact/:id
 */
export const deleteContactMessage = async (req, res) => {
  try {
    const deleted = await ContactMessage.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'Contact message not found'
      });
    }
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

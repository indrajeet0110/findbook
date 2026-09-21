import Address from '../models/Address.js';

// @desc    Get all addresses for logged in user
// @route   GET /api/addresses
export const getMyAddresses = async (req, res) => {
  try {
    const userId = req.user ? (req.user.id || req.user._id) : null;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }

    const addresses = await Address.find({ user_id: userId }).sort({ is_default: -1, createdAt: -1 });

    res.json({
      success: true,
      count: addresses.length,
      data: addresses
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Create a new address
// @route   POST /api/addresses
export const createAddress = async (req, res) => {
  try {
    const userId = req.user ? (req.user.id || req.user._id) : req.body.user_id;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }

    const { pincode, state, city, address, type, is_default } = req.body;

    if (is_default) {
      await Address.updateMany({ user_id: userId }, { is_default: false });
    }

    const newAddress = new Address({
      user_id: userId,
      pincode,
      state,
      city,
      address,
      type: type || 'HOME',
      is_default: Boolean(is_default)
    });

    const savedAddress = await newAddress.save();

    res.status(201).json({
      success: true,
      message: 'Address saved successfully!',
      data: savedAddress
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// @desc    Update an address
// @route   PUT /api/addresses/:id
export const updateAddress = async (req, res) => {
  try {
    const { is_default } = req.body;
    const userId = req.user ? (req.user.id || req.user._id) : null;

    if (is_default && userId) {
      await Address.updateMany({ user_id: userId }, { is_default: false });
    }

    const updatedAddress = await Address.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true }
    );

    if (!updatedAddress) {
      return res.status(404).json({ success: false, message: 'Address not found' });
    }

    res.json({
      success: true,
      message: 'Address updated successfully',
      data: updatedAddress
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// @desc    Delete an address
// @route   DELETE /api/addresses/:id
export const deleteAddress = async (req, res) => {
  try {
    const address = await Address.findByIdAndDelete(req.params.id);
    if (!address) {
      return res.status(404).json({ success: false, message: 'Address not found' });
    }
    res.json({ success: true, message: 'Address removed successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Set address as default
// @route   PUT /api/addresses/:id/default
export const setDefaultAddress = async (req, res) => {
  try {
    const userId = req.user ? (req.user.id || req.user._id) : null;
    if (userId) {
      await Address.updateMany({ user_id: userId }, { is_default: false });
    }

    const address = await Address.findByIdAndUpdate(
      req.params.id,
      { is_default: true },
      { new: true }
    );

    if (!address) {
      return res.status(404).json({ success: false, message: 'Address not found' });
    }

    res.json({ success: true, message: 'Default address updated', data: address });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

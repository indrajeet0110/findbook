import Address from '../models/Address.js';

// @desc    Get all addresses for logged in user
// @route   GET /api/addresses
export const getMyAddresses = async (req, res) => {
  try {
    const userId = req.user ? (req.user.id || req.user._id) : null;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }

    const addresses = await Address.find({ user_id: userId }).sort({ is_primary: -1, is_default: -1, createdAt: -1 });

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

    const {
      pincode,
      state,
      city,
      area,
      address,
      address_line,
      formatted_address,
      latitude,
      longitude,
      is_primary,
      is_default
    } = req.body;

    // Check count of user's existing addresses.
    // If user has 0 addresses, this first address automatically becomes primary.
    const existingCount = await Address.countDocuments({ user_id: userId });
    const shouldBePrimary = existingCount === 0 || Boolean(is_primary) || Boolean(is_default);

    if (shouldBePrimary) {
      await Address.updateMany({ user_id: userId }, { is_primary: false, is_default: false, tag: '' });
    }

    let resolvedFormatted = formatted_address;
    if (!resolvedFormatted && city && pincode) {
      const areaPart = area ? `${area}, ` : '';
      const geoPart = (longitude !== undefined && latitude !== undefined && longitude !== null && latitude !== null)
        ? ` (${Number(longitude).toFixed(4)}, ${Number(latitude).toFixed(4)})`
        : '';
      resolvedFormatted = `${areaPart}${city} - ${pincode}${geoPart}`;
    }

    const newAddress = new Address({
      user_id: userId,
      pincode,
      state,
      city,
      area: area || '',
      address: address || address_line,
      address_line: address_line || address,
      formatted_address: resolvedFormatted || '',
      latitude: latitude ? Number(latitude) : undefined,
      longitude: longitude ? Number(longitude) : undefined,
      is_primary: shouldBePrimary,
      is_default: shouldBePrimary, // is_default becomes true if address is primary tagged
      tag: shouldBePrimary ? 'primary' : ''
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
    const { is_primary, is_default } = req.body;
    const userId = req.user ? (req.user.id || req.user._id) : null;

    if ((is_primary || is_default) && userId) {
      await Address.updateMany({ user_id: userId }, { is_primary: false, is_default: false, tag: '' });
      req.body.tag = 'primary';
      req.body.is_primary = true;
      req.body.is_default = true;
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

    // If deleted address was primary, make the first remaining address primary
    if (address.is_primary || address.is_default) {
      const nextPrimary = await Address.findOne({ user_id: address.user_id }).sort({ createdAt: -1 });
      if (nextPrimary) {
        nextPrimary.is_primary = true;
        nextPrimary.is_default = true;
        nextPrimary.tag = 'primary';
        await nextPrimary.save();
      }
    }

    res.json({ success: true, message: 'Address removed successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Set address as primary / default
// @route   PUT /api/addresses/:id/primary
export const setPrimaryAddress = async (req, res) => {
  try {
    const userId = req.user ? (req.user.id || req.user._id) : null;
    if (userId) {
      await Address.updateMany({ user_id: userId }, { is_primary: false, is_default: false, tag: '' });
    }

    const address = await Address.findByIdAndUpdate(
      req.params.id,
      { is_primary: true, is_default: true, tag: 'primary' },
      { new: true }
    );

    if (!address) {
      return res.status(404).json({ success: false, message: 'Address not found' });
    }

    res.json({ success: true, message: 'Primary address updated successfully', data: address });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const setDefaultAddress = setPrimaryAddress;


import Address from '../models/Address.js';

// @desc    Get address for logged in user (Single address per user)
// @route   GET /api/addresses
export const getMyAddresses = async (req, res) => {
  try {
    const userId = req.user ? (req.user.id || req.user._id) : null;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }

    // Find user's address. If multiple legacy records exist, retain the primary or latest one and remove duplicates.
    const allAddresses = await Address.find({ user_id: userId }).sort({ is_primary: -1, is_default: -1, updatedAt: -1 });

    let singleAddress = null;
    if (allAddresses.length > 0) {
      singleAddress = allAddresses[0];
      if (!singleAddress.is_primary || !singleAddress.is_default) {
        singleAddress.is_primary = true;
        singleAddress.is_default = true;
        singleAddress.tag = 'primary';
        await singleAddress.save();
      }

      // Purge any extra legacy addresses to enforce single address per user
      if (allAddresses.length > 1) {
        const extraIds = allAddresses.slice(1).map(a => a._id);
        await Address.deleteMany({ _id: { $in: extraIds } });
      }
    }

    res.json({
      success: true,
      count: singleAddress ? 1 : 0,
      data: singleAddress ? [singleAddress] : [],
      address: singleAddress
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Create or update the single address for logged in user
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
      longitude
    } = req.body;

    let resolvedFormatted = formatted_address;
    if (!resolvedFormatted && city && pincode) {
      const areaPart = area ? `${area}, ` : '';
      const geoPart = (longitude !== undefined && latitude !== undefined && longitude !== null && latitude !== null)
        ? ` (${Number(longitude).toFixed(4)}, ${Number(latitude).toFixed(4)})`
        : '';
      resolvedFormatted = `${areaPart}${city} - ${pincode}${geoPart}`;
    }

    // Enforce single address: Check if user already has an address
    let addressDoc = await Address.findOne({ user_id: userId }).sort({ is_primary: -1, updatedAt: -1 });

    if (addressDoc) {
      // Update existing single address
      addressDoc.pincode = pincode || addressDoc.pincode;
      addressDoc.state = state || addressDoc.state;
      addressDoc.city = city || addressDoc.city;
      addressDoc.area = area !== undefined ? area : addressDoc.area;
      addressDoc.address = address || address_line || addressDoc.address;
      addressDoc.address_line = address_line || address || addressDoc.address_line;
      addressDoc.formatted_address = resolvedFormatted || addressDoc.formatted_address;
      if (latitude !== undefined) addressDoc.latitude = latitude ? Number(latitude) : undefined;
      if (longitude !== undefined) addressDoc.longitude = longitude ? Number(longitude) : undefined;
      addressDoc.is_primary = true;
      addressDoc.is_default = true;
      addressDoc.tag = 'primary';

      const updated = await addressDoc.save();

      // Clean up any extra duplicates
      await Address.deleteMany({ user_id: userId, _id: { $ne: updated._id } });

      return res.status(200).json({
        success: true,
        message: 'Delivery address updated successfully!',
        data: updated
      });
    }

    // Create single address for the user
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
      is_primary: true,
      is_default: true,
      tag: 'primary'
    });

    const savedAddress = await newAddress.save();

    res.status(201).json({
      success: true,
      message: 'Delivery address saved successfully!',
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


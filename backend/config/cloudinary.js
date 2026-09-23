import dotenv from 'dotenv';
import crypto from 'crypto';
dotenv.config();

let cloudinarySDK = null;

// Initialize Cloudinary SDK if package is installed
export const initCloudinary = async () => {
  if (cloudinarySDK) return cloudinarySDK;
  try {
    const pkg = await import('cloudinary');
    const cloudinary = pkg.v2 || pkg.default?.v2 || pkg.default;
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME || '',
      api_key: process.env.CLOUDINARY_API_KEY || '',
      api_secret: process.env.CLOUDINARY_API_SECRET || '',
      secure: true
    });
    cloudinarySDK = cloudinary;
    return cloudinarySDK;
  } catch (err) {
    return null;
  }
};

/**
 * Universal Cloudinary Image Uploader
 * Supports:
 * 1. Cloudinary official SDK (if installed)
 * 2. Direct Cloudinary REST API fallback (using built-in Node crypto & fetch)
 *
 * @param {string|Buffer} fileInput - Base64 data URI, HTTP URL, or image buffer
 * @param {string} [folder='findbooks/books'] - Cloudinary folder name
 * @returns {Promise<{ url: string, public_id: string, secure_url: string }>}
 */
export const uploadToCloudinary = async (fileInput, folder = 'findbooks/books') => {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME || '';
  const apiKey = process.env.CLOUDINARY_API_KEY || '';
  const apiSecret = process.env.CLOUDINARY_API_SECRET || '';

  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error('Cloudinary credentials missing in .env (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET). Please add your values to backend/.env');
  }

  // Attempt upload using official SDK
  try {
    const sdk = await initCloudinary();
    if (sdk) {
      const result = await sdk.uploader.upload(fileInput, {
        folder,
        resource_type: 'image'
      });
      return {
        url: result.secure_url || result.url,
        secure_url: result.secure_url,
        public_id: result.public_id
      };
    }
  } catch (sdkErr) {
    // If SDK is missing or fails, proceed to Direct REST API
    if (sdkErr.message && !sdkErr.message.includes('Cannot find package')) {
      console.warn('Cloudinary SDK upload notice:', sdkErr.message);
    }
  }

  // Fallback: Upload directly to Cloudinary REST API
  const timestamp = Math.round(new Date().getTime() / 1000);
  const paramsToSign = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
  const signature = crypto.createHash('sha1').update(paramsToSign).digest('hex');

  const formData = new FormData();
  formData.append('file', fileInput);
  formData.append('api_key', apiKey);
  formData.append('timestamp', String(timestamp));
  formData.append('signature', signature);
  formData.append('folder', folder);

  const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
    method: 'POST',
    body: formData
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error?.message || 'Failed to upload image to Cloudinary');
  }

  return {
    url: data.secure_url || data.url,
    secure_url: data.secure_url,
    public_id: data.public_id
  };
};

export default {
  initCloudinary,
  uploadToCloudinary
};

import dotenv from 'dotenv';
dotenv.config();

export const getTomTomApiKey = () => {
  return process.env.TOMTOM_API_KEY || '';
};

/**
 * Generate a TomTom Map Display Static Image URL
 * @param {Object} options
 * @param {string|number[]} options.center - Longitude,latitude (e.g. "72.5714,23.0225" or [72.5714, 23.0225] for Ahmedabad)
 * @param {number} [options.zoom=13] - Zoom level (0-22)
 * @param {number} [options.width=600] - Image width in px (max 4096)
 * @param {number} [options.height=400] - Image height in px (max 4096)
 * @param {string} [options.layer='basic'] - Layer name ('basic', 'hybrid', 'labels')
 * @param {string} [options.style='main'] - Style ('main', 'night')
 * @returns {string} Fully formed TomTom Static Map API URL
 */
export const getTomTomStaticMapUrl = ({
  center = '72.5714,23.0225',
  zoom = 13,
  width = 600,
  height = 400,
  layer = 'basic',
  style = 'main'
} = {}) => {
  const apiKey = getTomTomApiKey();
  const centerStr = Array.isArray(center) ? `${center[0]},${center[1]}` : center;
  
  return `https://api.tomtom.com/map/1/staticimage?key=${apiKey}&zoom=${zoom}&center=${centerStr}&width=${width}&height=${height}&layer=${layer}&style=${style}&format=png`;
};

/**
 * Generate a TomTom Raster Map Tile URL pattern
 * @param {number} z - Zoom level
 * @param {number} x - X coordinate
 * @param {number} y - Y coordinate
 * @returns {string} URL to the raster tile
 */
export const getTomTomTileUrl = (z, x, y) => {
  const apiKey = getTomTomApiKey();
  return `https://api.tomtom.com/map/1/tile/basic/main/${z}/${x}/${y}.png?key=${apiKey}`;
};

export default {
  getTomTomApiKey,
  getTomTomStaticMapUrl,
  getTomTomTileUrl
};

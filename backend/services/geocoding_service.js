import axios from 'axios';

const GEOCODE_URL = 'https://nominatim.openstreetmap.org/search';
const cache = new Map();

/**
 * Fetch coordinates [lat, lon] for a given city string
 */
export const getCityCoordinates = async (cityName) => {
  if (cache.has(cityName)) {
    return cache.get(cityName);
  }

  try {
    const response = await axios.get(GEOCODE_URL, {
      params: {
        q: cityName,
        format: 'json',
        limit: 1,
        addressdetails: 1
      },
      headers: {
        'User-Agent': 'Veloura-Car-Rental-App-Demo'
      }
    });

    if (response.data && response.data.length > 0) {
      const { lat, lon } = response.data[0];
      const coords = [parseFloat(lat), parseFloat(lon)];
      cache.set(cityName, coords);
      return coords;
    }
    
    return null;
  } catch (err) {
    console.error(`Geocoding failed for ${cityName}:`, err.message);
    return null;
  }
};

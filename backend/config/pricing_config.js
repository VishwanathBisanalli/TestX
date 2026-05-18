export const PRICING_CONFIG = {
  BASE_MULTIPLIER: 1.0,
  WEEKEND_MULTIPLIER: 1.2,
  HOLIDAY_MULTIPLIER: 1.3,
  RAIN_WEATHER_MULTIPLIER: 1.15,
  LOCAL_EVENT_MULTIPLIER: 1.25,
  HIGH_DEMAND_MULTIPLIER: 1.2,
  MAX_MULTIPLIER_CAP: 2.0,
  HIGH_DEMAND_THRESHOLD_PERCENT: 0.8
};

// Map predefined cities to Open-Meteo latitude/longitude for weather fetching
export const CITY_COORDINATES = {
  Bangalore: { lat: 12.9716, lng: 77.5946 },
  Mumbai: { lat: 19.0760, lng: 72.8777 },
  Delhi: { lat: 28.7041, lng: 77.1025 },
  Chennai: { lat: 13.0827, lng: 80.2707 },
  Hyderabad: { lat: 17.3850, lng: 78.4867 },
  Pune: { lat: 18.5204, lng: 73.8567 }
};

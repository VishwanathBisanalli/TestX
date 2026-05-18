import fs from 'fs';
import path from 'path';
import axios from 'axios';
import { PRICING_CONFIG, CITY_COORDINATES } from '../config/pricing_config.js';
import { FUEL_PRICES } from '../config/fuel_prices.js';
import { generatePricingPrediction } from './pricing_engine.js';
import Car from '../models/carModel.js';
import { getCityCoordinates } from './geocoding_service.js';

const TOLL_ROUTES_PATH = path.join(process.cwd(), 'config', 'toll_routes.json');
let tollRoutes = {};
try {
  const data = fs.readFileSync(TOLL_ROUTES_PATH, 'utf-8');
  tollRoutes = JSON.parse(data);
} catch (err) {
  console.warn("Failed to load toll_routes.json", err.message);
}

/** 
 * OSRM Road Distance & Geometry API
 */
const getRoadMetrics = async (fromCoords, toCoords) => {
    try {
        // OSRM expects [lon,lat]
        // overview=full gives detailed path coordinates
        const url = `https://router.project-osrm.org/route/v1/driving/${fromCoords[1]},${fromCoords[0]};${toCoords[1]},${toCoords[0]}?overview=full&geometries=geojson`;
        const res = await axios.get(url);
        if (res.data && res.data.routes && res.data.routes.length > 0) {
            const route = res.data.routes[0];
            
            // OSRM [lon, lat] -> Leaflet [lat, lon]
            const geometry = route.geometry.coordinates.map(coord => [coord[1], coord[0]]);

            return {
                distanceKm: Math.round(route.distance / 1000),
                durationHrs: Math.round(route.duration / 3600),
                geometry: geometry
            };
        }
        return null;
    } catch (err) {
        console.warn("OSRM routing failed:", err.message);
        return null;
    }
}

const getTollCost = (from, to) => {
  const key1 = `${from}-${to}`;
  const key2 = `${to}-${from}`;
  if (tollRoutes[key1]) return tollRoutes[key1];
  if (tollRoutes[key2]) return tollRoutes[key2];
  return null; 
};

/** Harvesine distance for fallback */
const calculateDistanceFallback = (lat1, lon1, lat2, lon2) => {
  const R = 6371; // km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  const distance = R * c;
  return Math.round(distance * 1.2); // Add 20% for road factor
};

export const getTripEstimate = async ({ from_city, to_city, days, car_id }) => {
  // 1. Resolve Coordinates dynamically
  let fromCoords = CITY_COORDINATES[from_city] ? [CITY_COORDINATES[from_city].lat, CITY_COORDINATES[from_city].lng] : null;
  let toCoords = CITY_COORDINATES[to_city] ? [CITY_COORDINATES[to_city].lat, CITY_COORDINATES[to_city].lng] : null;

  if (!fromCoords) fromCoords = await getCityCoordinates(from_city);
  if (!toCoords) toCoords = await getCityCoordinates(to_city);

  let distanceKm = 100;
  let durationHrs = 2;
  let routeGeometry = null;

  if (fromCoords && toCoords) {
    // 2. Try real OSRM road distance & geometry
    const roadMetrics = await getRoadMetrics(fromCoords, toCoords);
    if (roadMetrics) {
        distanceKm = roadMetrics.distanceKm;
        durationHrs = roadMetrics.durationHrs;
        routeGeometry = roadMetrics.geometry;
    } else {
        // Fallback to Harvesine
        distanceKm = calculateDistanceFallback(fromCoords[0], fromCoords[1], toCoords[0], toCoords[1]);
        durationHrs = Math.max(1, Math.round(distanceKm / 50));
    }
  }

  // Get toll
  let tollCost = getTollCost(from_city, to_city);
  if (tollCost === null) {
      tollCost = Math.round(distanceKm * 1.5); // Estimate ₹1.5/km
  }

  // Find car
  const allCars = await Car.find({ status: 'available' });
  const selectedCar = car_id ? await Car.findById(car_id) : null;
  
  // Suggest car
  const sortedCars = [...allCars].sort((a, b) => {
      if (a.fuelType === 'Electric' && b.fuelType !== 'Electric') return -1;
      if (b.fuelType === 'Electric' && a.fuelType !== 'Electric') return 1;
      return b.mileage - a.mileage;
  });
  const bestCar = sortedCars[0];

  const targetCar = selectedCar || bestCar;
  if (!targetCar) throw new Error("No cars available for estimation");

  const startDate = new Date().toISOString().split('T')[0];
  const pricing = await generatePricingPrediction(targetCar._id, targetCar.dailyRate, startDate, from_city);
  
  const dailyRate = pricing.currentPrice;
  const rentalTotal = dailyRate * days;

  // Fuel calculation
  let fuelCost = 0;
  const fuelType = targetCar.fuelType.toLowerCase();
  if (fuelType === 'electric') {
    fuelCost = distanceKm * 2;
  } else {
    const fuelPrice = (FUEL_PRICES[from_city] || FUEL_PRICES.Default)[fuelType === 'diesel' ? 'diesel' : 'petrol'];
    fuelCost = Math.round((distanceKm / targetCar.mileage) * fuelPrice);
  }

  // EV Comparison
  let evSavings = 0;
  if (fuelType !== 'electric') {
      const petrolAvg = FUEL_PRICES.Default.petrol;
      const fuelCostEstimate = (distanceKm / 15) * petrolAvg; // Avg car 15kmpl
      const evCostEstimate = distanceKm * 2;
      evSavings = Math.max(0, Math.round(fuelCostEstimate - evCostEstimate));
  }

  return {
    distance_km: distanceKm,
    duration: `${durationHrs} hrs`,
    fuel_cost: fuelCost,
    toll_cost: tollCost,
    rental_cost: rentalTotal,
    total_cost: fuelCost + tollCost + rentalTotal,
    ev_savings: evSavings,
    best_car_suggestion: bestCar ? `${bestCar.make} ${bestCar.model} (${bestCar.fuelType})` : null,
    car_id: targetCar._id,
    route: `${from_city} → ${to_city}`,
    from_coords: fromCoords,
    to_coords: toCoords,
    route_geometry: routeGeometry
  };
};

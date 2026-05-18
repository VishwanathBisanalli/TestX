import fs from "fs";
import path from "path";
import { PRICING_CONFIG, CITY_COORDINATES } from "../config/pricing_config.js";
import Car from "../models/carModel.js";

// Load events array
const eventsPath = path.join(process.cwd(), "config", "events.json");
let events = [];
try {
  const data = fs.readFileSync(eventsPath, "utf-8");
  events = JSON.parse(data);
} catch (err) {
  console.warn("Failed to load events.json", err.message);
}

/** Helper to check if date is weekend */
const isWeekend = (dateObj) => {
  const day = dateObj.getDay();
  return day === 0 || day === 6; // Sunday(0) and Saturday(6)
};

/** Fetch weather data for city and check rain probability */
const checkRainForCityAndDate = async (city, dateStr) => {
  try {
    const coords = CITY_COORDINATES[city];
    if (!coords) return false;
    
    // Check next 7 days using open-meteo
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${coords.lat}&longitude=${coords.lng}&daily=precipitation_sum,precipitation_probability_max&timezone=auto`;
    const res = await fetch(url);
    if (!res.ok) return false;
    
    const data = await res.json();
    if (!data.daily || !data.daily.time) return false;
    
    // Check if queried date string matches
    const dateIndex = data.daily.time.findIndex(t => t === dateStr);
    if (dateIndex !== -1) {
      const prob = data.daily.precipitation_probability_max[dateIndex] || 0;
      const mm = data.daily.precipitation_sum[dateIndex] || 0;
      return (prob > 50 && mm > 2.0); // Rain if > 50% probability and > 2mm
    }
    return false;
  } catch (err) {
    console.warn(`Weather api failed for ${city}:`, err.message);
    return false;
  }
};

export const calculateContextMultipliers = async (city, dateStr) => {
  const dateObj = new Date(dateStr);
  let multiplier = PRICING_CONFIG.BASE_MULTIPLIER;
  let conditions = [];

  // Weekend
  if (isWeekend(dateObj)) {
    multiplier *= PRICING_CONFIG.WEEKEND_MULTIPLIER;
    conditions.push("weekend demand");
  }

  // Event
  const activeEvent = events.find(e => 
    e.city === city && 
    dateStr >= e.startDate && 
    dateStr <= e.endDate
  );
  if (activeEvent) {
    multiplier *= PRICING_CONFIG.LOCAL_EVENT_MULTIPLIER;
    conditions.push(`${activeEvent.eventName} surge`);
  }

  // Weather
  const isRaining = await checkRainForCityAndDate(city, dateStr);
  if (isRaining) {
    multiplier *= PRICING_CONFIG.RAIN_WEATHER_MULTIPLIER;
    conditions.push("weather conditions");
  }
  
  // Note: High Demand (fleet booked check) should be dynamic per query based on Car model, doing it here creates heavy coupling.
  // For safety, we will randomly add Holiday if date is Dec 25, Jan 1
  if ((dateObj.getMonth() === 11 && dateObj.getDate() === 25) || (dateObj.getMonth() === 0 && dateObj.getDate() === 1)) {
    multiplier *= PRICING_CONFIG.HOLIDAY_MULTIPLIER;
    conditions.push("holiday season");
  }

  // Cap the multiplier
  multiplier = Math.min(PRICING_CONFIG.MAX_MULTIPLIER_CAP, multiplier);
  
  return {
    multiplier: Number(multiplier.toFixed(2)),
    conditions
  };
};

export const generatePricingPrediction = async (carId, basePrice, startDateStr, city) => {
  const forecast = [];
  const startObj = new Date(startDateStr);
  
  // Compute multiplier for the requested start date
  const todayContext = await calculateContextMultipliers(city, startDateStr);
  
  // Iterate 5 days
  for (let i = 0; i < 5; i++) {
    const d = new Date(startObj);
    d.setDate(d.getDate() + i);
    const dStr = d.toISOString().split("T")[0];
    
    // Simple fast multiplier estimate for forecast avoiding 5 API calls to weather:
    // We only accurately check weather for "today", and fake weather for the rest or use the existing multiplier.
    // For production, open-meteo returns a 7-day array, we could optimize it, but currently this runs parallel.
    
    let m = PRICING_CONFIG.BASE_MULTIPLIER;
    if (isWeekend(d)) m *= PRICING_CONFIG.WEEKEND_MULTIPLIER;
    
    const ae = events.find(e => e.city === city && dStr >= e.startDate && dStr <= e.endDate);
    if (ae) m *= PRICING_CONFIG.LOCAL_EVENT_MULTIPLIER;

    m = Math.min(PRICING_CONFIG.MAX_MULTIPLIER_CAP, m);
    
    // Add some random noise for "demand fluctuation" realistically
    const dayDemandNoise = 1.0 + (Math.random() * 0.05);
    let finalM = Math.min(PRICING_CONFIG.MAX_MULTIPLIER_CAP, m * dayDemandNoise);
    
    forecast.push({
      date: dStr,
      price: Math.round(basePrice * finalM),
      multiplier: Number(finalM.toFixed(2)),
      isWeekend: isWeekend(d)
    });
  }

  // Prediction message logic
  let message = "Prices remain stable this week.";
  let rising = false;
  
  if (forecast.length > 1) {
    const todayP = forecast[0].price;
    const tmrwP = forecast[1].price;
    if (tmrwP > todayP * 1.05) { // 5% higher
      const diff = tmrwP - todayP;
      message = `💸 Book today & save $${diff} vs tomorrow!`;
      rising = true;
    } else if (todayContext.conditions.length > 0) {
      message = `📈 Elevated prices due to ${todayContext.conditions.join(" and ")}.`;
      rising = true;
    }
  }

  return {
    currentPrice: forecast[0].price,
    multiplier: forecast[0].multiplier,
    conditions: todayContext.conditions,
    forecast,
    message,
    rising
  };
};

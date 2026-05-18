import express from 'express';
import Car from '../models/carModel.js';
import { generatePricingPrediction } from '../services/pricing_engine.js';

const router = express.Router();

router.post('/calculate', async (req, res, next) => {
  try {
    const { car_id, pickup_date, city } = req.body;
    
    if (!pickup_date || !city) {
      return res.status(400).json({ message: 'pickup_date and city are required' });
    }
    
    let basePrice = 50; 
    
    if (car_id) {
      const car = await Car.findById(car_id);
      if (car) {
        basePrice = car.dailyRate || car.price || 50;
      }
    }
    
    const prediction = await generatePricingPrediction(
      car_id || "generic",
      basePrice,
      pickup_date,
      city
    );
    
    res.json(prediction);
  } catch (err) {
    next(err);
  }
});

export default router;

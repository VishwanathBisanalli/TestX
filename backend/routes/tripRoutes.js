import express from 'express';
import { getTripEstimate } from '../services/trip_calculator.js';

const router = express.Router();

router.post('/estimate', async (req, res) => {
  try {
    const { from_city, to_city, days, car_id } = req.body;
    
    if (!from_city || !to_city || !days) {
      return res.status(400).json({ 
        success: false, 
        message: 'from_city, to_city, and days are required' 
      });
    }

    const estimate = await getTripEstimate({ from_city, to_city, days, car_id });
    
    res.status(200).json({
      success: true,
      data: estimate
    });
  } catch (error) {
    console.error("Trip estimation failed:", error);
    res.status(500).json({ 
      success: false, 
      message: error.message || 'Internal server error' 
    });
  }
});

export default router;

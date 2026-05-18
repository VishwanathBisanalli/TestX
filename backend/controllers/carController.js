import Car from '../models/carModel.js';
import path from 'path';
import fs from 'fs';
import { CITY_INTELLIGENCE } from '../config/city_intelligence.js';
import { calculateContextMultipliers } from '../services/pricing_engine.js';

export const createCar = async (req, res, next) => {
  try {
    const {
      make, model,  dailyRate,  category, description,
      year, color, seats, transmission, fuelType, mileage, status
    } = req.body;

    if (!make || !model || !dailyRate) {
      return res.status(400).json({ message: 'make, model and dailyRate are required' });
    }

    let imageFilename = req.body.image || '';
    if (req.file) {
      imageFilename = req.file.filename;
    }

    const car = new Car({
      make,
      model,
      year: year ? Number(year) : undefined,
      color: color || '',
      category: category || 'Sedan',
      seats: seats ? Number(seats) : 4,
      transmission: transmission || 'Automatic',
      fuelType: fuelType || 'Gasoline',
      mileage: mileage ? Number(mileage) : 0,
      dailyRate: Number(dailyRate),
      status: status || 'available',
      image: imageFilename || '',
      description: description || ''
    });

    const saved = await car.save();
    res.status(201).json(saved);
  } catch (err) {
    next(err);
  }
};

export const getCars = async (req, res, next) => {
  try {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 12;
    const search = req.query.search || '';
    const category = req.query.category || '';
    const status = req.query.status || '';

    const query = {};
    if (search) {
      query.$or = [
        { make: { $regex: search, $options: 'i' } },
        { model: { $regex: search, $options: 'i' } },
        { color: { $regex: search, $options: 'i' } }
      ];
    }
    if (category) query.category = category;
    if (status) query.status = status;

    const total = await Car.countDocuments(query);
    const cars = await Car.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    // Calculate dynamic pricing context for today
    const todayStr = new Date().toISOString().split("T")[0];
    const defaultCity = req.query.city || "Bangalore";
    const pricingContext = await calculateContextMultipliers(defaultCity, todayStr);
    const baseMultiplier = pricingContext.multiplier || 1.0;

    // Attach availability summary and dynamic price for each car
    const carsWithAvailability = cars.map(c => {
      const plain = c.toObject ? c.toObject() : c;
      plain.availability = c.getAvailabilitySummary();
      const basePrice = plain.dailyRate || plain.price || 50;
      plain.dynamicPrice = Math.round(basePrice * baseMultiplier);
      plain.multiplier = baseMultiplier;
      return plain;
    });

    res.json({
      page,
      pages: Math.ceil(total / limit),
      total,
      data: carsWithAvailability
    });
  } catch (err) {
    next(err);
  }
};

export const getCarById = async (req, res, next) => {
  try {
    const car = await Car.findById(req.params.id);
    if (!car) return res.status(404).json({ message: 'Car not found' });

    const plain = car.toObject();
    plain.availability = car.getAvailabilitySummary();
    res.json(plain);
  } catch (err) {
    next(err);
  }
};

export const updateCar = async (req, res, next) => {
  try {
    const car = await Car.findById(req.params.id);
    if (!car) return res.status(404).json({ message: 'Car not found' });

    // If new uploaded file present, remove old local file
    if (req.file) {
      if (car.image) {
        const oldPath = path.join(process.cwd(), "uploads", car.image);
        fs.unlink(oldPath, (err) => { if (err) console.warn('Failed to delete old image:', err); });
      }
      car.image = req.file.filename; // filename only
    } else if (req.body.image !== undefined) {
      if (!req.body.image && car.image) {
        const oldPath = path.join(process.cwd(), "uploads", car.image);
        fs.unlink(oldPath, (err) => { if (err) console.warn('Failed to delete old image:', err); });
        car.image = '';
      }
    }

    const fields = ['make','model','year','color','category','seats','transmission','fuelType','mileage','dailyRate','status','description'];
    fields.forEach(f => {
      if (req.body[f] !== undefined) {
        if (['year','seats','mileage','dailyRate'].includes(f)) car[f] = Number(req.body[f]);
        else car[f] = req.body[f];
      }
    });

    const updated = await car.save();
    res.json(updated);
  } catch (err) {
    next(err);
  }
};

export const deleteCar = async (req, res, next) => {
  try {
    const car = await Car.findByIdAndDelete(req.params.id);
    if (!car) return res.status(404).json({ message: 'Car not found' });

    if (car.image) {
      const filePath = path.join(process.cwd(), "uploads", car.image);
      fs.unlink(filePath, (err) => { if (err) console.warn('Failed to delete image file:', err); });
    }

    // Optionally, remove all bookings referencing this car (or mark them) - currently we leave bookings intact.
    res.json({ message: 'Car deleted successfully' });
  } catch (err) {
    next(err);
  }
};

export const recommendCars = async (req, res, next) => {
  try {
    const { query } = req.body;
    if (!query) return res.status(400).json({ message: 'Search query is required' });

    const groqKey = process.env.GROQ_API_KEY;
    if (!groqKey) {
      return res.status(500).json({ message: 'GROQ_API_KEY is not configured in environment variables' });
    }

    // Fetch available cars
    const cars = await Car.find({ status: 'available' });
    const carsSnapshot = cars.map(c => ({
      _id: c._id.toString(),
      make: c.make,
      model: c.model,
      category: c.category,
      seats: c.seats,
      transmission: c.transmission,
      fuelType: c.fuelType,
      mileage: c.mileage,
      dailyRate: c.dailyRate,
      cityTags: c.cityTags || [],
    }));

    const systemPrompt = `You are a Smart Car Recommendation Engine. 
You will receive a User Query, City Intelligence Context, and an Available Cars Inventory.

City Intelligence Context:
${JSON.stringify(CITY_INTELLIGENCE, null, 2)}

Instructions:
1. Extract from the user query: city, passengers, budget/day, trip type. Apply city intelligence rules for the inferred city.
2. Rank the available cars from the inventory based on: mileage score, comfort score, traffic suitability for the city, price fit.
3. Return ONLY a valid JSON object matching this exact schema for the top 4 recommended cars:
{
  "recommendations": [
    {
      "car_id": "the _id from the inventory",
      "car_name": "Make + Model",
      "rank": 1,
      "price_per_day": 1000,
      "why_recommended": "Short 1-2 sentence compelling explanation why this fits traffic/budget/needs.",
      "scores": {
        "mileage": 8,
        "comfort": 9,
        "traffic_fit": 7
      }
    }
  ]
}
Return ONLY the raw JSON object, no markdown blocks.`;

    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${groqKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        response_format: { type: "json_object" },
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `User Query: "${query}"\n\nAvailable Cars Inventory:\n${JSON.stringify(carsSnapshot, null, 2)}` }
        ]
      })
    });

    if (!response.ok) {
      const errData = await response.text();
      console.error('Groq API Error:', errData);
      return res.status(500).json({ message: 'Failed to communicate with AI provider', details: errData });
    }

    const data = await response.json();
    let resultText = data.choices?.[0]?.message?.content || '{}';
    
    // Attempt to sanitize if the model still wrapped in codeblocks
    resultText = resultText.replace(/^```json/im, '').replace(/^```/m, '').replace(/```$/m, '').trim();

    try {
      const parsedObj = JSON.parse(resultText);
      const recommendations = parsedObj.recommendations || [];
      
      // We want to return the full car images and details to the frontend
      // so let's merge the original DB objects with the recommendations
      const enhancedRecommendations = recommendations.map(rec => {
        const fullCar = cars.find(c => c._id.toString() === rec.car_id);
        const plainCar = fullCar ? fullCar.toObject() : null;
        if (plainCar && typeof fullCar.getAvailabilitySummary === 'function') {
           plainCar.availability = fullCar.getAvailabilitySummary();
        }
        return { ...rec, carDetails: plainCar };
      }).filter(r => r.carDetails); // Only return if car actually exists

      res.json(enhancedRecommendations);
    } catch (parseError) {
      console.error('Failed to parse Claude output:', parseError, 'Raw output:', resultText);
      res.status(500).json({ message: 'Invalid AI format received' });
    }
  } catch (err) {
    next(err);
  }
};
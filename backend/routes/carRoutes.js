// routes/carRoutes.js
import express from 'express';
import {
  createCar,
  getCars,
  getCarById,
  updateCar,
  deleteCar,
  recommendCars
} from '../controllers/carController.js';
import { upload } from '../middlewares/upload.js';

const carRouter = express.Router();

carRouter.get('/', getCars);
carRouter.post('/recommend', recommendCars);
carRouter.get('/:id', getCarById);
carRouter.post('/', upload.single('image'), createCar);
carRouter.put('/:id', upload.single('image'), updateCar);
carRouter.delete('/:id', deleteCar);

export default carRouter;

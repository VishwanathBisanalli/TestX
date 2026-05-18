import express from "express";
import multer from "multer";
import path from "path";
import { analyzeDamage } from "../controllers/damageController.js";

const router = express.Router();

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    // ensure uploads folder exists, it should already be created by our server
    cb(null, "uploads/");
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${file.fieldname}-${Date.now()}${ext}`);
  },
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB per image
});

// Create endpoint catching 'before_image' and 'after_image'
router.post(
  "/analyze",
  upload.fields([
    { name: "before_image", maxCount: 1 },
    { name: "after_image", maxCount: 1 },
  ]),
  analyzeDamage
);

export default router;

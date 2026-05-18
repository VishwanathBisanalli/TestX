import mongoose from "mongoose";

const damageReportSchema = new mongoose.Schema(
  {
    booking_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
      required: true,
    },
    images: {
      before: {
        type: String,
        required: true,
      },
      after: {
        type: String,
        required: true,
      },
    },
    verdict: {
      type: String,
      enum: ["no_damage", "minor", "significant"],
      default: "no_damage",
    },
    damages: [
      {
        type: { type: String, required: true },
        location: { type: String, required: true },
        severity: {
          type: String,
          enum: ["minor", "moderate", "severe"],
          required: true,
        },
        estimated_cost_inr: { type: Number, default: 0 },
      },
    ],
    total_estimated_cost: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model("DamageReport", damageReportSchema);

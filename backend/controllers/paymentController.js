// controllers/paymentController.js
import Booking from "../models/bookingModel.js";
import Stripe from "stripe";
import dotenv from "dotenv";
dotenv.config();
const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:5173";
const STRIPE_API_VERSION = "2022-11-15";

const getStripe = () => {
  const key = (process.env.STRIPE_SECRET_KEY || "").trim();
  if (!key || key === "YOUR_REAL_STRIPE_SECRET_KEY_HERE") throw new Error("Missing STRIPE_SECRET_KEY");
  return new Stripe(key, { apiVersion: STRIPE_API_VERSION });
};

export const createCheckoutSession = async (req, res) => {
  try {
    if (!req.body) return res.status(400).json({ success: false, message: "Missing request body" });

    // Expecting these fields from frontend
    const {
      userId,
      customer,
      email,
      phone,
      car,        // object or { id, name }
      pickupDate,
      returnDate,
      amount,     // number (total) - optional, server will compute
      details,    // object
      address,    // object
      carImage,   // url or path
      baseAmount: clientBaseAmount,
      rentalDays: clientRentalDays,
      paymentMethod,
    } = req.body;

    if (!email) return res.status(400).json({ success: false, message: "Email required" });
    if (!pickupDate || !returnDate) return res.status(400).json({ success: false, message: "pickupDate and returnDate required" });

    const pd = new Date(pickupDate);
    const rd = new Date(returnDate);
    if (Number.isNaN(pd.getTime()) || Number.isNaN(rd.getTime())) return res.status(400).json({ success: false, message: "Invalid dates" });
    if (rd < pd) return res.status(400).json({ success: false, message: "returnDate must be same or after pickupDate" });

    // normalize car payload (allow stringified JSON)
    let carField = car;
    if (typeof car === "string") {
      try { carField = JSON.parse(car); } catch { carField = { name: car }; }
    }

    // compute rental days and pricing server-side (prefer client-provided base if present)
    const millisecondsPerDay = 1000 * 60 * 60 * 24;
    let days = Math.ceil((rd - pd) / millisecondsPerDay);
    days = Math.max(1, Number(days));
    const baseFromClient = Number(clientBaseAmount || 0);
    let baseAmount = baseFromClient;
    if (!baseAmount) {
      const dailyRate = Number(carField?.dailyRate || 0);
      baseAmount = Number((dailyRate * days).toFixed(2));
    }
    const discountPercent = days > 3 ? 10 : 0;
    const discountAmount = Number(((baseAmount * discountPercent) / 100).toFixed(2));
    const finalTotal = Number((baseAmount - discountAmount).toFixed(2));

    // create booking and always simulate paid mock session (demo flow)
    const booking = await Booking.create({
      userId: userId ,
      customer: String(customer ?? ""),
      email: String(email ?? ""),
      phone: String(phone ?? ""),
      car: carField ?? {},
      carImage: String(carImage ?? ""),
      pickupDate: pd,
      returnDate: rd,
      rentalDays: days,
      baseAmount,
      discountPercent,
      discountAmount,
      amount: finalTotal,
      paymentStatus: "paid",
      details: typeof details === "string" ? JSON.parse(details) : (details || {}),
      address: typeof address === "string" ? JSON.parse(address) : (address || {}),
      status: "active",
      currency: "INR",
    });

    // Create a mock session and attach it to the booking (Stripe bypassed for demo)
    const mockSessionId = `mock_session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const successUrl = `${CLIENT_URL}/success?session_id=${mockSessionId}&payment_status=success`;

    booking.sessionId = mockSessionId;
    booking.stripeSession = { id: mockSessionId, url: successUrl };
    booking.paymentIntentId = `mock_payment_${Date.now()}`;
    booking.paymentDetails = { amount_total: finalTotal * 100, currency: "inr" };
    await booking.save();

    return res.json({
      success: true,
      id: mockSessionId,
      url: successUrl,
      bookingId: booking._id,
      message: "Payment simulated successfully (Stripe bypassed)"
    });
  } catch (err) {
    console.error("createCheckoutSession error:", err);
    return res.status(500).json({ success: false, message: err.message || "Server Error" });
  }
};

export const confirmPayment = async (req, res) => {
  try {
    const { session_id } = req.query;
    if (!session_id) return res.status(400).json({ success: false, message: "session_id required" });

    // Handle mock sessions (when Stripe is bypassed)
    if (session_id.startsWith('mock_session_')) {
      const booking = await Booking.findOne({ sessionId: session_id });
      if (!booking) return res.status(404).json({ success: false, message: "Booking not found for this session" });

      // Mock session is always "paid"
      return res.json({
        success: true,
        order: booking,
        message: "Mock payment confirmed successfully"
      });
    }

    // Original Stripe logic for real payments
    let stripe;
    try { stripe = getStripe(); } catch (err) {
      return res.status(500).json({ success: false, message: "Payments not configured", error: err.message });
    }

    const session = await stripe.checkout.sessions.retrieve(session_id);
    if (!session) return res.status(404).json({ success: false, message: "Session not found" });
    if (session.payment_status !== "paid") return res.status(400).json({ success: false, message: `Payment not completed. status=${session.payment_status}`, session });

    const bookingId = session.metadata?.bookingId;
    let order = null;
    if (bookingId) {
      order = await Booking.findByIdAndUpdate(bookingId, {
        paymentStatus: "paid",
        status: "active",
        paymentIntentId: session.payment_intent || "",
        paymentDetails: { amount_total: session.amount_total || null, currency: session.currency || null },
      }, { new: true });
    }

    if (!order) {
      order = await Booking.findOneAndUpdate({ sessionId: session_id }, {
        paymentStatus: "paid",
        status: "active",
        paymentIntentId: session.payment_intent || "",
        paymentDetails: { amount_total: session.amount_total || null, currency: session.currency || null },
      }, { new: true });
    }

    if (!order) return res.status(404).json({ success: false, message: "Booking not found for this session", session });

    return res.json({ success: true, order });
  } catch (err) {
    console.error("confirmPayment error:", err);
    return res.status(500).json({ success: false, message: err.message || "Server Error" });
  }
};

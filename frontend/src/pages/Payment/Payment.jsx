import React, { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

const API_BASE = "http://localhost:5000";

const Payment = () => {
  const { state } = useLocation();
  const navigate = useNavigate();
  const bookingPayload = state?.payload || null;
  const [method, setMethod] = useState("card");
  const [loading, setLoading] = useState(false);

  if (!bookingPayload) {
    return (
      <div className="min-h-screen flex items-center justify-center text-white p-4">
        <div className="text-center">
          <p className="mb-2">No booking information provided.</p>
        </div>
      </div>
    );
  }

  const handleConfirm = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const headers = { "Content-Type": "application/json" };
      if (token) headers.Authorization = `Bearer ${token}`;

      const payload = { ...bookingPayload, paymentMethod: method };

      const res = await axios.post(`${API_BASE}/api/payments/create-checkout-session`, payload, { headers, timeout: 15000 });

      // If server returned a mock session id -> go to verify flow
      if (res?.data?.id) {
        navigate(`/success?session_id=${encodeURIComponent(res.data.id)}&payment_status=success`);
        toast.success("Payment successful — booking created", { autoClose: 1500 });
        return;
      }

      // If booking created for cash (no session id), server returns bookingId
      if (res?.data?.bookingId) {
        toast.success(res.data.message || "Booking created. Pay at pickup.");
        navigate("/bookings");
        return;
      }

      // fallback: if url returned, redirect there
      if (res?.data?.url) {
        window.location.href = res.data.url;
        return;
      }

      toast.error("Payment failed or server did not respond with a session.");
    } catch (err) {
      console.error("Payment error:", err);
      const msg = err?.response?.data?.message || err.message || "Payment failed";
      toast.error(String(msg));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen p-6 text-white flex items-center justify-center">
      <ToastContainer />
      <div className="max-w-xl w-full bg-gray-800 p-6 rounded shadow">
        <h2 className="text-2xl mb-4">Select Payment Method</h2>
        <div className="space-y-3 mb-4">
          <label className="flex items-center">
            <input type="radio" name="method" value="card" checked={method==="card"} onChange={()=>setMethod("card")} />
            <span className="ml-2">Card</span>
          </label>
          <label className="flex items-center">
            <input type="radio" name="method" value="upi" checked={method==="upi"} onChange={()=>setMethod("upi")} />
            <span className="ml-2">UPI</span>
          </label>
          <label className="flex items-center">
            <input type="radio" name="method" value="qr" checked={method==="qr"} onChange={()=>setMethod("qr")} />
            <span className="ml-2">QR Payment</span>
          </label>
          <label className="flex items-center">
            <input type="radio" name="method" value="cash" checked={method==="cash"} onChange={()=>setMethod("cash")} />
            <span className="ml-2">Cash at Pickup</span>
          </label>
        </div>

        <div className="bg-gray-900 p-3 rounded mb-4">
          <p className="text-sm">Summary:</p>
          <p>Car: {bookingPayload.car?.name || "-"}</p>
          <p>Pickup: {bookingPayload.pickupDate}</p>
          <p>Return: {bookingPayload.returnDate}</p>
          <p>Days: {bookingPayload.rentalDays || 1}</p>
          <p>Base: ${bookingPayload.baseAmount ?? bookingPayload.amount}</p>
          {bookingPayload.discountAmount > 0 && <p>Discount: -${bookingPayload.discountAmount} ({bookingPayload.discountPercent}%)</p>}
          <p className="font-bold">Total: ${bookingPayload.amount}</p>
        </div>

        <div className="flex items-center space-x-3">
          <button onClick={handleConfirm} disabled={loading} className="px-4 py-2 bg-orange-600 rounded">
            {loading ? "Processing..." : method === "cash" ? "Confirm Booking (Cash)" : "Pay Now"}
          </button>
          <button onClick={()=>navigate(-1)} className="px-4 py-2 bg-gray-700 rounded">Back</button>
        </div>
      </div>
    </div>
  );
};

export default Payment;

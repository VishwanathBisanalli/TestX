import React, { useState, useCallback } from "react";
import axios from "axios";
import { motion, AnimatePresence } from "framer-motion";
import { 
  FaUpload, 
  FaCarCrash, 
  FaCheckCircle, 
  FaExclamationTriangle, 
  FaSearch,
  FaArrowRight,
  FaTools,
  FaFileInvoiceDollar
} from "react-icons/fa";
import { toast } from "react-toastify";

const API_BASE = "http://localhost:5000";

const DamageCheck = ({ booking, onClose }) => {
  const [beforeImage, setBeforeImage] = useState(null);
  const [afterImage, setAfterImage] = useState(null);
  const [beforePreview, setBeforePreview] = useState(null);
  const [afterPreview, setAfterPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const handleImageChange = (e, type) => {
    const file = e.target.files[0];
    if (file) {
      if (type === "before") {
        setBeforeImage(file);
        setBeforePreview(URL.createObjectURL(file));
      } else {
        setAfterImage(file);
        setAfterPreview(URL.createObjectURL(file));
      }
    }
  };

  const handleSubmit = async () => {
    if (!beforeImage || !afterImage) {
      toast.error("Please upload both before and after trip images.");
      return;
    }

    setLoading(true);
    const formData = new FormData();
    formData.append("before_image", beforeImage);
    formData.append("after_image", afterImage);
    formData.append("booking_id", booking.id);

    try {
      const token = localStorage.getItem("token");
      const response = await axios.post(`${API_BASE}/api/damage/analyze`, formData, {
        headers: {
          "Content-Type": "multipart/form-data",
          ...(token && { Authorization: `Bearer ${token}` }),
        },
      });

      setResult(response.data.data);
      toast.success("AI Damage Analysis Complete!");
    } catch (error) {
      console.error("Damage analysis failed:", error);
      toast.error(error.response?.data?.message || "AI Analysis failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const getSeverityBadge = (severity) => {
    switch (severity) {
      case "minor":
        return <span className="bg-yellow-500/20 text-yellow-400 px-3 py-1 rounded-full text-xs font-bold border border-yellow-500/30">🟡 Minor</span>;
      case "moderate":
        return <span className="bg-orange-500/20 text-orange-400 px-3 py-1 rounded-full text-xs font-bold border border-orange-500/30">🟠 Moderate</span>;
      case "severe":
        return <span className="bg-red-500/20 text-red-400 px-3 py-1 rounded-full text-xs font-bold border border-red-500/30">🔴 Significant</span>;
      default:
        return <span className="bg-green-500/20 text-green-400 px-3 py-1 rounded-full text-xs font-bold border border-green-500/30">🟢 None</span>;
    }
  };

  return (
    <div className="space-y-8 pb-8">
      {!result ? (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gray-800/50 p-8 rounded-3xl border border-gray-700 backdrop-blur-xl"
        >
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-gradient-to-tr from-cyan-500 to-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-cyan-500/20">
              <FaCarCrash className="text-white text-3xl" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-2">AI Damage Inspector</h2>
            <p className="text-gray-400">Upload car images from before and after the trip for instant AI assessment.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Before Upload */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-400 ml-1">Before Trip 📷</label>
              <div 
                className={`relative group h-48 border-2 border-dashed rounded-2xl transition-all flex flex-center cursor-pointer overflow-hidden ${
                  beforePreview ? "border-cyan-500/50" : "border-gray-700 hover:border-cyan-500/50 hover:bg-gray-700/30"
                }`}
              >
                <input 
                  type="file" 
                  accept="image/*"
                  onChange={(e) => handleImageChange(e, "before")}
                  className="absolute inset-0 opacity-0 z-10 cursor-pointer"
                />
                {beforePreview ? (
                  <img src={beforePreview} alt="Before" className="w-full h-full object-cover" />
                ) : (
                  <div className="flex flex-col items-center justify-center w-full space-y-2">
                    <FaUpload className="text-gray-500 group-hover:text-cyan-400 transition-colors text-2xl" />
                    <span className="text-sm text-gray-500 group-hover:text-gray-300 transition-colors">Click or drag to upload</span>
                  </div>
                )}
              </div>
            </div>

            {/* After Upload */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-400 ml-1">After Trip 📷</label>
              <div 
                className={`relative group h-48 border-2 border-dashed rounded-2xl transition-all flex flex-center cursor-pointer overflow-hidden ${
                  afterPreview ? "border-orange-500/50" : "border-gray-700 hover:border-orange-500/50 hover:bg-gray-700/30"
                }`}
              >
                <input 
                  type="file" 
                  accept="image/*"
                  onChange={(e) => handleImageChange(e, "after")}
                  className="absolute inset-0 opacity-0 z-10 cursor-pointer"
                />
                {afterPreview ? (
                  <img src={afterPreview} alt="After" className="w-full h-full object-cover" />
                ) : (
                  <div className="flex flex-col items-center justify-center w-full space-y-2">
                    <FaUpload className="text-gray-500 group-hover:text-orange-400 transition-colors text-2xl" />
                    <span className="text-sm text-gray-500 group-hover:text-gray-300 transition-colors">Click or drag to upload</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="mt-8">
            <button
              onClick={handleSubmit}
              disabled={loading || !beforeImage || !afterImage}
              className={`w-full py-4 rounded-2xl font-bold flex items-center justify-center gap-3 transition-all ${
                loading || !beforeImage || !afterImage
                  ? "bg-gray-700 text-gray-500 cursor-not-allowed"
                  : "bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-xl shadow-blue-500/20 hover:scale-[1.02] active:scale-95"
              }`}
            >
              {loading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>AI is inspecting your car...</span>
                </>
              ) : (
                <>
                  <FaSearch />
                  <span>Check for New Damage</span>
                </>
              )}
            </button>
          </div>
          
          <p className="mt-4 text-center text-xs text-gray-500 italic">
            * AI assessment is indicative. Final decision by rental staff.
          </p>
        </motion.div>
      ) : (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="space-y-6"
        >
          {/* Verdict Banner */}
          <div className={`p-4 rounded-2xl flex items-center justify-between border ${
            result.verdict === 'no_damage' 
              ? 'bg-green-500/10 border-green-500/30 text-green-400' 
              : result.verdict === 'minor'
                ? 'bg-yellow-500/10 border-yellow-500/30 text-yellow-400'
                : 'bg-red-500/10 border-red-500/30 text-red-400'
          }`}>
            <div className="flex items-center gap-3 font-semibold">
              {result.verdict === 'no_damage' ? <FaCheckCircle /> : <FaExclamationTriangle />}
              <span>
                {result.verdict === 'no_damage' 
                  ? "✅ No new damage found" 
                  : "⚠️ Damage detected – review required"}
              </span>
            </div>
            <div className="text-sm font-medium">
              AI Assessment Result
            </div>
          </div>

          {/* Side by Side Preview */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="relative group rounded-xl overflow-hidden border border-gray-700">
               <div className="absolute top-2 left-2 z-10 bg-black/60 px-2 py-1 rounded text-[10px] text-white font-bold uppercase tracking-wider backdrop-blur-md">Before Trip</div>
               <img src={result.images.before} alt="Before" className="w-full h-48 object-cover transition-transform group-hover:scale-110 duration-700" />
            </div>
            <div className="relative group rounded-xl overflow-hidden border border-gray-700">
               <div className="absolute top-2 left-2 z-10 bg-orange-600/60 px-2 py-1 rounded text-[10px] text-white font-bold uppercase tracking-wider backdrop-blur-md">After Trip</div>
               <img src={result.images.after} alt="After" className="w-full h-48 object-cover transition-transform group-hover:scale-110 duration-700" />
            </div>
          </div>

          {/* Damage List / Table */}
          <div className="bg-gray-800/40 rounded-2xl border border-gray-700 overflow-hidden">
            <div className="p-4 border-b border-gray-700 flex items-center gap-2">
              <FaTools className="text-gray-400" />
              <h3 className="font-semibold text-white">Detection Breakdown</h3>
            </div>
            {result.damages.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-gray-900/40 text-xs text-gray-500 uppercase tracking-widest">
                    <tr>
                      <th className="px-4 py-3">Type</th>
                      <th className="px-4 py-3">Location</th>
                      <th className="px-4 py-3">Severity</th>
                      <th className="px-4 py-3 text-right">Est. Cost (INR)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-700/50 text-sm">
                    {result.damages.map((dmg, idx) => (
                      <tr key={idx} className="hover:bg-white/5 transition-colors">
                        <td className="px-4 py-3 capitalize text-white font-medium">{dmg.type}</td>
                        <td className="px-4 py-3 text-gray-400">{dmg.location}</td>
                        <td className="px-4 py-3">{getSeverityBadge(dmg.severity)}</td>
                        <td className="px-4 py-3 text-right text-gray-200">
                          ₹{dmg.estimated_cost_inr?.toLocaleString() || 0}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="bg-gray-900/60 font-bold">
                    <tr>
                      <td colSpan="3" className="px-4 py-4 text-gray-400">Total Estimated Repair Cost</td>
                      <td className="px-4 py-4 text-right text-cyan-400 text-lg">
                        ₹{result.total_estimated_cost?.toLocaleString() || 0}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            ) : (
              <div className="p-8 text-center text-gray-500 flex flex-col items-center">
                <FaCheckCircle className="text-green-500/30 text-4xl mb-2" />
                <p>No new damage was detected by the AI.</p>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex gap-3">
             <button 
              onClick={() => setResult(null)} 
              className="flex-1 py-3 px-4 bg-gray-700 hover:bg-gray-600 rounded-xl text-sm transition-all"
             >
               Re-scan Images
             </button>
             <button 
              className="flex-1 py-3 px-4 bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-400 hover:to-red-500 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all shadow-lg shadow-orange-500/20"
             >
               <FaFileInvoiceDollar /> Raise Dispute
             </button>
          </div>

          <p className="text-center text-[10px] text-gray-600">
            DISCLAIMER: AI assessment results are indicative only. These results do not constitute a legal contract or final bill. Final damage assessment and billing are subject to inspection and verification by authorized rental staff.
          </p>
        </motion.div>
      )}
    </div>
  );
};

export default DamageCheck;

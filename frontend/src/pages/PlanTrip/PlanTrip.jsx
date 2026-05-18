// src/pages/PlanTrip/PlanTrip.jsx
import React, { useState, useEffect } from "react";
import axios from "axios";
import { motion, AnimatePresence } from "framer-motion";
import { 
  FaMapMarkerAlt, 
  FaCalendarDay, 
  FaCar, 
  FaRoute, 
  FaChevronRight,
  FaLightbulb
} from "react-icons/fa";
import Navbar from "../../components/Navbar/Navbar";
import Footer from "../../components/Footer/Footer";
import TripSummary from "../../components/PlanTrip/TripSummary";
import { INDIAN_CITIES } from "../../data/cities";

const API_BASE = "http://localhost:5000";

const PlanTrip = () => {
  const [fromCity, setFromCity] = useState("");
  const [toCity, setToCity] = useState("");
  const [days, setDays] = useState(1);
  const [cars, setCars] = useState([]);
  const [selectedCarId, setSelectedCarId] = useState("");
  const [loading, setLoading] = useState(false);
  const [estimate, setEstimate] = useState(null);
  const [error, setError] = useState("");

  const [fromSuggestions, setFromSuggestions] = useState([]);
  const [toSuggestions, setToSuggestions] = useState([]);

  useEffect(() => {
    const fetchCars = async () => {
      try {
        const res = await axios.get(`${API_BASE}/api/cars`);
        setCars(res.data.data.filter(c => c.status === 'available'));
      } catch (err) {
        console.error("Failed to fetch cars", err);
      }
    };
    fetchCars();
  }, []);

  const [loadingStage, setLoadingStage] = useState("");

  const handleCitySearch = (query, type) => {
    if (type === "from") {
      setFromCity(query);
      const filtered = INDIAN_CITIES.filter(c => 
        c.toLowerCase().includes(query.toLowerCase())
      ).slice(0, 5);
      setFromSuggestions(query.length > 0 ? filtered : []);
    } else {
      setToCity(query);
      const filtered = INDIAN_CITIES.filter(c => 
        c.toLowerCase().includes(query.toLowerCase())
      ).slice(0, 5);
      setToSuggestions(query.length > 0 ? filtered : []);
    }
  };

  const handleEstimate = async (e) => {
    e.preventDefault();
    if (!fromCity || !toCity) {
      setError("Please select both From and To cities.");
      return;
    }
    if (fromCity.toLowerCase() === toCity.toLowerCase()) {
      setError("Source and destination cannot be the same.");
      return;
    }

    setLoading(true);
    setError("");
    setLoadingStage("Geocoding routes...");
    
    try {
      setTimeout(() => setLoadingStage("Fetching road distance..."), 1200);
      setTimeout(() => setLoadingStage("Calculating costs & tolls..."), 2500);

      const res = await axios.post(`${API_BASE}/api/trip/estimate`, {
        from_city: fromCity,
        to_city: toCity,
        days: parseInt(days),
        car_id: selectedCarId || undefined
      });
      setEstimate(res.data.data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to calculate estimate. Check city names.");
    } finally {
      setLoading(false);
      setLoadingStage("");
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white">
      <Navbar />
      
      <div className="pt-28 pb-20 px-4 max-w-7xl mx-auto">
        <header className="text-center mb-16">
          <motion.h1 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-5xl md:text-6xl font-black bg-gradient-to-r from-orange-500 via-yellow-400 to-orange-600 bg-clip-text text-transparent mb-4"
          >
            Plan Your Journey
          </motion.h1>
          <p className="text-gray-400 text-lg max-w-2xl mx-auto">
            Intelligent trip cost estimation with fuel, toll, and EV savings comparisons.
          </p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          {/* Form Side */}
          <div className="lg:col-span-5 space-y-6">
            <motion.div 
               initial={{ opacity: 0, x: -30 }}
               animate={{ opacity: 1, x: 0 }}
               className="bg-[#111] p-8 rounded-[2.5rem] border border-white/5 shadow-2xl relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 p-6 opacity-5">
                <FaRoute size={120} />
              </div>

              <form onSubmit={handleEstimate} className="space-y-6 relative z-10">
                {/* From City */}
                <div className="relative">
                  <label className="block text-sm font-bold text-gray-500 mb-2 ml-1 uppercase tracking-widest">Starting From</label>
                  <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-orange-500">
                      <FaMapMarkerAlt />
                    </div>
                    <input 
                      type="text"
                      placeholder="e.g. Bangalore"
                      value={fromCity}
                      onChange={(e) => handleCitySearch(e.target.value, "from")}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-4 focus:outline-none focus:border-orange-500 transition-all font-medium text-lg placeholder:text-gray-600"
                    />
                    <AnimatePresence>
                      {fromSuggestions.length > 0 && (
                        <motion.ul 
                          initial={{ opacity: 0, y: -10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -10 }}
                          className="absolute z-50 w-full mt-2 bg-[#1a1a1a] border border-white/10 rounded-2xl shadow-2xl overflow-hidden"
                        >
                          {fromSuggestions.map(s => (
                            <li 
                              key={s} 
                              onClick={() => { setFromCity(s); setFromSuggestions([]); }}
                              className="px-6 py-3 hover:bg-orange-500 transition-colors cursor-pointer text-sm font-semibold"
                            >
                              {s}
                            </li>
                          ))}
                        </motion.ul>
                      )}
                    </AnimatePresence>
                  </div>
                </div>

                {/* To City */}
                <div className="relative">
                  <label className="block text-sm font-bold text-gray-500 mb-2 ml-1 uppercase tracking-widest">Destination</label>
                  <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-red-500">
                      <FaMapMarkerAlt />
                    </div>
                    <input 
                      type="text"
                      placeholder="e.g. Mysore"
                      value={toCity}
                      onChange={(e) => handleCitySearch(e.target.value, "to")}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-4 focus:outline-none focus:border-orange-500 transition-all font-medium text-lg placeholder:text-gray-600"
                    />
                    <AnimatePresence>
                      {toSuggestions.length > 0 && (
                        <motion.ul 
                          initial={{ opacity: 0, y: -10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -10 }}
                          className="absolute z-50 w-full mt-2 bg-[#1a1a1a] border border-white/10 rounded-2xl shadow-2xl overflow-hidden"
                        >
                          {toSuggestions.map(s => (
                            <li 
                              key={s} 
                              onClick={() => { setToCity(s); setToSuggestions([]); }}
                              className="px-6 py-3 hover:bg-orange-500 transition-colors cursor-pointer text-sm font-semibold"
                            >
                              {s}
                            </li>
                          ))}
                        </motion.ul>
                      )}
                    </AnimatePresence>
                  </div>
                </div>

                {/* Days */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-bold text-gray-500 mb-2 ml-1 uppercase tracking-widest">Duration (Days)</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-blue-500">
                        <FaCalendarDay />
                      </div>
                      <input 
                        type="number"
                        min="1"
                        max="30"
                        value={days}
                        onChange={(e) => setDays(e.target.value)}
                        className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-4 focus:outline-none focus:border-orange-500 transition-all font-medium text-lg"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-gray-500 mb-2 ml-1 uppercase tracking-widest">Select Car (Optional)</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-green-500">
                        <FaCar />
                      </div>
                      <select 
                        value={selectedCarId}
                        onChange={(e) => setSelectedCarId(e.target.value)}
                        className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-4 focus:outline-none focus:border-orange-500 transition-all font-medium text-lg appearance-none cursor-pointer"
                      >
                        <option value="" className="bg-[#111]">Let AI Recommend</option>
                        {cars.map(car => (
                          <option key={car._id} value={car._id} className="bg-[#111]">
                            {car.make} {car.model}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {error && <p className="text-red-500 text-sm font-semibold ml-1">{error}</p>}

                <button 
                  type="submit"
                  disabled={loading}
                  className="w-full py-5 bg-gradient-to-r from-orange-600 to-orange-700 hover:from-orange-500 hover:to-orange-600 rounded-3xl font-black text-xl shadow-2xl shadow-orange-600/20 transform transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed group flex flex-col items-center justify-center gap-1"
                >
                  {loading ? (
                    <>
                      <div className="w-6 h-6 border-4 border-white/30 border-t-white rounded-full animate-spin mb-1" />
                      <span className="text-xs font-bold uppercase tracking-widest opacity-80">{loadingStage}</span>
                    </>
                  ) : (
                    <div className="flex items-center gap-3">
                      Calculate Costs <FaChevronRight className="group-hover:translate-x-1 transition-transform" />
                    </div>
                  )}
                </button>
              </form>
            </motion.div>

            <div className="bg-blue-500/10 p-6 rounded-3xl border border-blue-500/20 flex gap-4 items-start shadow-inner">
               <FaLightbulb className="text-yellow-400 text-3xl mt-1 shrink-0" />
               <p className="text-sm text-blue-100/80 leading-relaxed">
                  <strong>Pro Tip:</strong> EVs can save up to 80% on fuel costs for inter-city travel. Our predictor factors in electricity rates vs current petrol/diesel prices.
               </p>
            </div>
          </div>

          {/* Result Side */}
          <div className="lg:col-span-7">
             <AnimatePresence mode="wait">
                {estimate ? (
                  <TripSummary estimate={estimate} carId={estimate.car_id} />
                ) : (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="h-full min-h-[400px] flex flex-col items-center justify-center text-center p-12 bg-white/[0.02] border border-dashed border-white/10 rounded-[3rem]"
                  >
                    <FaRoute size={60} className="text-white/10 mb-6" />
                    <h3 className="text-2xl font-bold text-gray-500">Your trip summary will appear here</h3>
                    <p className="text-gray-600 mt-2">Enter your route and duration to see the cost intelligence breakdown.</p>
                  </motion.div>
                )}
             </AnimatePresence>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
};

export default PlanTrip;

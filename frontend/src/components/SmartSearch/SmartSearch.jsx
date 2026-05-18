import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, MapPin, Users, Wallet, Zap, Sparkles, Building2, Map, Heart, Plane, ArrowRight, Gauge, CheckCircle, Fuel } from 'lucide-react';
import axios from 'axios';
import { toast } from 'react-toastify';
import { useNavigate } from 'react-router-dom';

const TRIP_TYPES = [
  { id: 'office', label: 'Office', icon: Building2, emoji: '🏢', queryPart: 'for daily office commute' },
  { id: 'road_trip', label: 'Road Trip', icon: Map, emoji: '🛣️', queryPart: 'for a road trip' },
  { id: 'wedding', label: 'Wedding', icon: Heart, emoji: '💒', queryPart: 'for a wedding event' },
  { id: 'airport', label: 'Airport', icon: Plane, emoji: '✈️', queryPart: 'for airport pickup/drop' },
];

export default function SmartSearch() {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [recommendations, setRecommendations] = useState([]);
  const navigate = useNavigate();

  const handleChipClick = (type) => {
    if (!query.includes(type.queryPart)) {
      setQuery((prev) => prev ? `${prev} ${type.queryPart}` : type.queryPart);
    }
  };

  const handleSearch = async (e) => {
    e?.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setRecommendations([]);

    try {
      const { data } = await axios.post('http://localhost:5000/api/cars/recommend', { query });
      setRecommendations(data);
      
      if (data.length > 0) {
        toast.success("Found the perfect cars for your trip!");
      } else {
        toast.info("No ideal matches found. Try modifying your query.");
      }
    } catch (error) {
      console.error(error);
      const msg = error.response?.data?.message || "Failed to get recommendations. Ensure API key is set.";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleBookClick = (car) => {
    navigate(`/cars/${car._id || car.id}`, { state: { car } });
  };

  return (
    <section className="py-12 bg-white/5 relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 mb-8 rounded-[2rem] overflow-hidden backdrop-blur-md border border-white/10 shadow-2xl">
      {/* Background Gradients */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden -z-10 pointer-events-none">
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-purple-500/10 rounded-full blur-[100px]" />
        <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-blue-500/10 rounded-full blur-[100px]" />
      </div>

      <div className="flex flex-col items-center justify-center space-y-8 w-full">
        {/* Header */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center space-x-2 bg-gradient-to-r from-purple-500/20 to-blue-500/20 text-purple-300 px-4 py-1.5 rounded-full border border-purple-500/30 text-sm font-medium mb-2">
            <Sparkles className="w-4 h-4" />
            <span>AI Powered Recommendations</span>
          </div>
          <h2 className="text-3xl md:text-5xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-400">
            Tell us about your trip
          </h2>
          <p className="text-gray-400 max-w-2xl mx-auto text-sm md:text-base">
            Just type naturally: "I need a car for Bangalore traffic, 5 people, good mileage, budget 2k/day"
          </p>
        </div>

        {/* Search Input Box */}
        <form onSubmit={handleSearch} className="w-full max-w-4xl relative group">
          <div className="absolute -inset-1 bg-gradient-to-r from-purple-500/50 to-blue-500/50 rounded-2xl blur opacity-25 group-hover:opacity-50 transition duration-500" />
          <div className="relative flex items-center bg-[#151520] rounded-2xl p-2 border border-white/10 shadow-inner">
            <div className="pl-4 pr-2 text-gray-500">
              <Sparkles className="w-6 h-6" />
            </div>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g. SUV for a family of 6 going to Nandi Hills from Bangalore..."
              className="flex-1 bg-transparent border-none text-white text-lg px-2 py-4 focus:ring-0 focus:outline-none placeholder-gray-600 w-full min-w-0"
            />
            <button
              type="submit"
              disabled={loading || !query.trim()}
              className="ml-2 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white px-6 py-4 rounded-xl font-semibold flex items-center space-x-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
            >
              <span>{loading ? 'Searching...' : 'Find Cars'}</span>
              {!loading && <Search className="w-5 h-5" />}
            </button>
          </div>
        </form>

        {/* Chips */}
        <div className="flex flex-wrap items-center justify-center gap-3 w-full max-w-4xl">
          <span className="text-gray-500 text-sm mr-2 hidden sm:block">Quick ideas:</span>
          {TRIP_TYPES.map((type) => (
            <button
              key={type.id}
              onClick={() => handleChipClick(type)}
              type="button"
              className="flex items-center space-x-2 bg-white/5 hover:bg-white/10 border border-white/10 px-4 py-2 rounded-full transition-all text-gray-300 hover:text-white"
            >
              <span>{type.emoji}</span>
              <span className="text-sm">{type.label}</span>
            </button>
          ))}
        </div>

        {/* Loading State */}
        {loading && (
          <div className="w-full mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="bg-white/5 border border-white/10 rounded-2xl p-4 animate-pulse h-[400px]">
                <div className="w-full h-40 bg-white/10 rounded-xl mb-4" />
                <div className="h-6 w-3/4 bg-white/10 rounded mb-2" />
                <div className="h-4 w-1/2 bg-white/10 rounded mb-6" />
                <div className="space-y-2 mb-6">
                   <div className="h-3 w-full bg-white/10 rounded" />
                   <div className="h-3 w-4/5 bg-white/10 rounded" />
                </div>
                <div className="h-10 w-full bg-white/10 rounded-xl mt-auto" />
              </div>
            ))}
          </div>
        )}

        {/* Results */}
        <AnimatePresence>
          {!loading && recommendations.length > 0 && (
             <motion.div 
               initial={{ opacity: 0, y: 20 }}
               animate={{ opacity: 1, y: 0 }}
               className="w-full mt-12"
             >
                <div className="flex items-center space-x-2 mb-8 font-semibold text-xl text-white">
                  <Sparkles className="text-purple-400 w-6 h-6" />
                  <h3>AI Top Picks for You ({recommendations.length})</h3>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-4 gap-6">
                  {recommendations.map((rec, idx) => {
                    const car = rec.carDetails || {};
                    const disabled = car.status !== 'available';
                    const fallbackImg = "http://localhost:5000/uploads/default-car.png";
                    const imgSrc = car.image ? `http://localhost:5000/uploads/${car.image}` : fallbackImg;
                    
                    return (
                      <motion.div
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.1 }}
                        key={car._id || idx}
                        className="bg-[#151520]/80 backdrop-blur-xl border border-white/10 rounded-3xl overflow-hidden hover:border-purple-500/50 transition duration-300 group flex flex-col h-full"
                      >
                         {/* Image */}
                         <div className="relative h-48 w-full bg-white/5 overflow-hidden">
                            <img 
                              src={imgSrc} 
                              alt={rec.car_name} 
                              onError={(e) => { e.target.onerror = null; e.target.src = fallbackImg; }}
                              className="w-full h-full object-cover group-hover:scale-105 transition duration-700"
                            />
                            <div className="absolute top-3 left-3 bg-black/60 backdrop-blur-md px-3 py-1 rounded-full text-xs font-bold text-white border border-white/10 flex items-center space-x-1">
                                <span className={idx === 0 ? "text-yellow-400" : "text-gray-300"}>#{rec.rank} Match</span>
                            </div>
                            <div className="absolute bottom-3 right-3 bg-purple-600 px-3 py-1.5 rounded-full text-sm font-bold text-white shadow-lg">
                                ₹{rec.price_per_day}/day
                            </div>
                         </div>
                         
                         <div className="p-5 flex flex-col flex-1">
                            {/* Title & Badge */}
                            <h3 className="text-lg font-bold text-white mb-1">{rec.car_name}</h3>
                            <div className="text-xs text-gray-400 mb-4 flex space-x-2">
                               <span>{car.category || 'Sedan'}</span>
                               <span>•</span>
                               <span>{car.transmission || 'Auto'}</span>
                            </div>

                            {/* Why this car */}
                            <div className="bg-purple-900/20 border border-purple-500/20 rounded-xl p-3 mb-4">
                               <div className="flex items-center space-x-1.5 mb-1.5">
                                  <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                                  <span className="text-xs font-semibold text-purple-300 uppercase tracking-wider">Why this car?</span>
                               </div>
                               <p className="text-sm text-gray-300 leading-snug">{rec.why_recommended}</p>
                            </div>

                            {/* Scores */}
                            <div className="grid grid-cols-3 gap-2 mb-6 mt-auto">
                               <div className="flex flex-col items-center justify-center bg-white/5 rounded-lg p-2">
                                  <Fuel className="w-4 h-4 text-green-400 mb-1" />
                                  <span className="text-xs text-gray-400">Mileage</span>
                                  <span className="font-bold text-white">{rec.scores?.mileage || 0}/10</span>
                               </div>
                               <div className="flex flex-col items-center justify-center bg-white/5 rounded-lg p-2">
                                  <Users className="w-4 h-4 text-blue-400 mb-1" />
                                  <span className="text-xs text-gray-400">Comfort</span>
                                  <span className="font-bold text-white">{rec.scores?.comfort || 0}/10</span>
                               </div>
                               <div className="flex flex-col items-center justify-center bg-white/5 rounded-lg p-2">
                                  <MapPin className="w-4 h-4 text-red-400 mb-1" />
                                  <span className="text-xs text-gray-400">Traffic Fit</span>
                                  <span className="font-bold text-white">{rec.scores?.traffic_fit || 0}/10</span>
                               </div>
                            </div>

                            {/* Action */}
                            <button
                              onClick={() => handleBookClick(car)}
                              disabled={disabled}
                              className={`w-full py-3.5 rounded-xl font-semibold flex items-center justify-center space-x-2 transition ${
                                disabled 
                                ? 'bg-white/5 text-gray-500 cursor-not-allowed' 
                                : 'bg-white text-black hover:bg-gray-200 hover:shadow-[0_0_20px_rgba(255,255,255,0.3)]'
                              }`}
                            >
                              <span>{disabled ? 'Unavailable' : 'Book Now'}</span>
                              {!disabled && <ArrowRight className="w-4 h-4" />}
                            </button>
                         </div>
                      </motion.div>
                    );
                  })}
                </div>
             </motion.div>
          )}
        </AnimatePresence>

      </div>
    </section>
  );
}

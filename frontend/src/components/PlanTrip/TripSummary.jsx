// src/components/PlanTrip/TripSummary.jsx
import React from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { 
  FaRoad, 
  FaClock, 
  FaGasPump, 
  FaTicketAlt, 
  FaHistory, 
  FaMoneyBillWave,
  FaBolt,
  FaCalendarCheck,
  FaCar
} from 'react-icons/fa';
import { 
  Chart as ChartJS, 
  ArcElement, 
  Tooltip, 
  Legend, 
  CategoryScale, 
  LinearScale 
} from 'chart.js';
import { Doughnut } from 'react-chartjs-2';
import TripMap from './TripMap';

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale);

const TripSummary = ({ estimate, carId }) => {
  const navigate = useNavigate();

  try {
    // Safety fallbacks to prevent white screen crash
    const fuelCost = estimate?.fuel_cost ?? 0;
    const tollCost = estimate?.toll_cost ?? 0;
    const rentalCost = estimate?.rental_cost ?? 0;
    const totalCost = estimate?.total_cost ?? 0;
    const evSavings = estimate?.ev_savings ?? 0;
    const distanceKm = estimate?.distance_km ?? 0;
    const duration = estimate?.duration ?? "N/A";
    const routeName = estimate?.route ?? "Unknown Route";
    const carSuggestion = estimate?.best_car_suggestion ?? "Recommended Car";

    if (!estimate) {
        return <div className="p-10 text-center text-gray-500">No estimate data received.</div>;
    }

    const chartData = {
      labels: ['Fuel/Energy', 'Tolls', 'Rental'],
      datasets: [
        {
          data: [fuelCost, tollCost, rentalCost],
          backgroundColor: [
            'rgba(249, 115, 22, 0.8)', // orange
            'rgba(59, 130, 246, 0.8)', // blue
            'rgba(34, 197, 94, 0.8)',  // green
          ],
          borderColor: [
            'rgba(249, 115, 22, 1)',
            'rgba(59, 130, 246, 1)',
            'rgba(34, 197, 94, 1)',
          ],
          borderWidth: 2,
          hoverOffset: 15,
        },
      ],
    };

    const chartOptions = {
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            color: '#888',
            font: { family: 'Inter', weight: 'bold', size: 12 },
            usePointStyle: true,
            padding: 20
          }
        },
        tooltip: {
          callbacks: {
            label: (context) => ` ₹${(context.raw ?? 0).toLocaleString()}`
          }
        }
      },
      cutout: '70%',
      maintainAspectRatio: false
    };

    const handleBook = () => {
      navigate(`/cars/${carId}`);
    };

    return (
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-gradient-to-br from-[#111] to-[#0a0a0a] rounded-[3rem] border border-white/5 p-8 shadow-2xl relative overflow-hidden"
      >
        {/* Route Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-8 pb-8 border-b border-white/5">
          <div>
             <div className="text-xs font-black text-orange-500 uppercase tracking-[0.3em] mb-2 px-1">Planned Route</div>
             <h2 className="text-4xl font-black text-white">{routeName}</h2>
          </div>
          <div className="flex gap-4">
             <div className="bg-white/5 px-6 py-3 rounded-2xl border border-white/10 flex items-center gap-3">
                <FaRoad className="text-blue-500" />
                <span className="font-bold text-lg">{distanceKm} km</span>
             </div>
             <div className="bg-white/5 px-6 py-3 rounded-2xl border border-white/10 flex items-center gap-3">
                <FaClock className="text-orange-500" />
                <span className="font-bold text-lg">{duration}</span>
             </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
          {/* Left Side: Map and Breakdown */}
          <div className="space-y-8">
            <TripMap 
              fromCoords={estimate?.from_coords} 
              toCoords={estimate?.to_coords} 
              routeGeometry={estimate?.route_geometry} 
            />

            <div className="grid grid-cols-1 gap-4">
               <div className="bg-white/[0.03] p-5 rounded-2xl border border-white/5 flex items-center justify-between group hover:bg-white/5 transition-all">
                  <div className="flex items-center gap-4">
                     <div className="w-10 h-10 bg-orange-500/20 rounded-xl flex items-center justify-center text-orange-500"><FaGasPump /></div>
                     <span className="text-gray-400 font-semibold">Fuel Cost Estimate</span>
                  </div>
                  <span className="text-xl font-black text-white px-2">₹{fuelCost.toLocaleString()}</span>
               </div>

               <div className="bg-white/[0.03] p-5 rounded-2xl border border-white/5 flex items-center justify-between group hover:bg-white/5 transition-all">
                  <div className="flex items-center gap-4">
                     <div className="w-10 h-10 bg-blue-500/20 rounded-xl flex items-center justify-center text-blue-500"><FaTicketAlt /></div>
                     <span className="text-gray-400 font-semibold">Total Toll Charges</span>
                  </div>
                  <span className="text-xl font-black text-white px-2">₹{tollCost.toLocaleString()}</span>
               </div>

               <div className="bg-white/[0.03] p-5 rounded-2xl border border-white/5 flex items-center justify-between group hover:bg-white/5 transition-all">
                  <div className="flex items-center gap-4">
                     <div className="w-10 h-10 bg-green-500/20 rounded-xl flex items-center justify-center text-green-500"><FaHistory /></div>
                     <span className="text-gray-400 font-semibold">Rental for Trip</span>
                  </div>
                  <span className="text-xl font-black text-white px-2">₹{rentalCost.toLocaleString()}</span>
               </div>
            </div>
          </div>

          {/* Right Side: Charts and Summary */}
          <div className="flex flex-col h-full">
            <div className="relative flex items-center justify-center py-6 flex-grow min-h-[250px]">
               <div className="w-64 h-64 relative z-10">
                  <Doughnut data={chartData} options={chartOptions} />
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                     <FaMoneyBillWave className="text-white/20 text-4xl mb-1" />
                     <span className="text-xs font-black text-gray-600 uppercase tracking-widest">Balance</span>
                  </div>
               </div>
            </div>

            <div className="mt-auto pt-8 border-t border-white/5 flex items-end justify-between px-2">
               <div className="text-sm font-bold text-gray-500 uppercase tracking-widest mb-1">Total Estimated</div>
               <div className="text-5xl font-black text-white">₹{totalCost.toLocaleString()}</div>
            </div>
          </div>
        </div>

        {/* Suggested Car & EV Savings */}
        <div className="mt-12 bg-gradient-to-r from-orange-600/10 to-transparent p-8 rounded-3xl border border-orange-500/10 flex flex-col md:flex-row gap-8 items-center justify-between shadow-2xl">
           <div className="flex items-center gap-6">
              <div className="w-20 s-20 bg-orange-500/20 rounded-3xl flex items-center justify-center text-orange-500 text-3xl shadow-lg border border-orange-500/20">
                 <FaCar />
              </div>
              <div>
                 <div className="text-xs font-black text-orange-500 uppercase tracking-widest mb-1">Best Choice Recommended</div>
                 <h3 className="text-2xl font-black text-white capitalize">{carSuggestion}</h3>
              </div>
           </div>

           <div className="flex flex-col items-end gap-1">
              <div className="flex items-center gap-2 bg-green-500/20 text-green-400 px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-wider border border-green-500/30">
                 <FaBolt /> Save ₹{evSavings.toLocaleString()} with EV
              </div>
              <button 
                 onClick={handleBook}
                 className="mt-4 px-10 py-4 bg-orange-600 hover:bg-orange-500 text-white rounded-2xl font-black text-lg transition-all shadow-xl shadow-orange-600/20 flex items-center gap-3 group"
              >
                 Book Now <FaCalendarCheck className="group-hover:rotate-12 transition-transform" />
              </button>
           </div>
        </div>
      </motion.div>
    );
  } catch (err) {
    console.error("TripSummary render error:", err);
    return (
      <div className="bg-[#111] p-12 rounded-[3rem] border border-red-500/20 text-center">
         <h3 className="text-2xl font-black text-red-500 mb-4">Calculation View Error</h3>
         <code className="text-gray-400 text-sm whitespace-pre-wrap">{err.stack || err.message}</code>
         <div className="mt-8">
            <button onClick={() => window.location.reload()} className="px-8 py-3 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10">Reload Dashboard</button>
         </div>
      </div>
    );
  }
};

export default TripSummary;

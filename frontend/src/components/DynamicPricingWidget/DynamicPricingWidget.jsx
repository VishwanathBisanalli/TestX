import React from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell
} from "recharts";

const DynamicPricingWidget = ({ prediction, loading }) => {
  if (loading) {
    return (
      <div className="bg-gray-800/50 rounded-xl p-6 border border-gray-700 w-full animate-pulse mt-6">
        <div className="h-6 w-1/3 bg-gray-700 rounded mb-4 focus:outline-none"></div>
        <div className="h-32 w-full bg-gray-700 rounded focus:outline-none"></div>
      </div>
    );
  }

  if (!prediction || !prediction.forecast) {
    return null;
  }

  // Format date for chart
  const chartData = prediction.forecast.map((d, index) => {
    const dObj = new Date(d.date);
    const dayStr = dObj.toLocaleDateString("en-US", { weekday: "short" });
    return {
      day: index === 0 ? "Today" : dayStr,
      price: d.price,
      isHighDemand: d.multiplier > 1.1,
      fullDate: d.date,
    };
  });

  return (
    <div className="bg-gray-800 rounded-xl p-6 border border-gray-700 w-full mt-6 shadow-lg">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6">
        <div>
          <h3 className="text-xl font-bold text-white flex items-center gap-2">
            AI Price Forecast
            {prediction.rising && <span className="text-orange-500 text-lg">🔥</span>}
          </h3>
          <p className="text-sm text-gray-400 mt-1">
            Prices adapt dynamically to {prediction.conditions?.length ? prediction.conditions.join(", ") : "city demand and weather"}.
          </p>
        </div>
        
        {prediction.message && (
          <div className="mt-4 md:mt-0 font-medium text-xs md:text-sm px-3 py-1.5 rounded-full bg-orange-500/10 text-orange-400 border border-orange-500/20">
            {prediction.message}
          </div>
        )}
      </div>

      <div className="h-44 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
            <XAxis dataKey="day" tick={{ fill: "#9ca3af", fontSize: 12 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: "#9ca3af", fontSize: 12 }} axisLine={false} tickLine={false} tickFormatter={(val) => `₹${val}`} />
            <Tooltip
              contentStyle={{ backgroundColor: "#1f2937", border: "1px solid #374151", borderRadius: "8px", color: "white" }}
              itemStyle={{ color: "#fb923c" }}
              formatter={(value) => [`₹${value}`, "Predicted Price"]}
              labelStyle={{ color: "#9ca3af", marginBottom: "4px" }}
            />
            <Bar dataKey="price" radius={[4, 4, 0, 0]} maxBarSize={50}>
              {chartData.map((entry, index) => (
                <Cell 
                  key={`cell-${index}`} 
                  fill={index === 0 ? "#f97316" : (entry.isHighDemand ? "#ef4444" : "#3b82f6")} 
                  opacity={index === 0 ? 1 : 0.7}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      
      <div className="mt-4 flex gap-4 text-xs text-gray-500 justify-center">
        <div className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-orange-500 inline-block"></span> Selected Date</div>
        <div className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-blue-500 opacity-70 inline-block"></span> Standard Rate</div>
        <div className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-red-500 opacity-70 inline-block"></span> High Demand</div>
      </div>
    </div>
  );
};

export default DynamicPricingWidget;

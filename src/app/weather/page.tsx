"use client";

import { useEffect, useState, useCallback } from "react";
import { useDb } from "@/components/DBProvider";
import { 
  CloudRain, 
  CloudSun, 
  CloudLightning, 
  Sun, 
  Wind, 
  Droplets, 
  Search, 
  Navigation,
  Loader2,
  Thermometer,
  Cloud,
  CloudFog
} from "lucide-react";
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area
} from "recharts";

// Mapping Open-Meteo WMO Codes to Icons
const getWeatherIcon = (code: number) => {
  if (code === 0) return <Sun className="text-warning" size={32} />;
  if (code <= 3) return <CloudSun className="text-primary" size={32} />;
  if (code <= 48) return <CloudFog className="text-muted" size={32} />;
  if (code <= 67) return <CloudRain className="text-info" size={32} />;
  if (code <= 77) return <CloudRain className="text-info" size={32} />; // Snow simplified
  if (code <= 82) return <CloudRain className="text-info" size={32} />;
  if (code <= 99) return <CloudLightning className="text-destructive" size={32} />;
  return <Cloud className="text-muted" size={32} />;
};

const getWeatherDesc = (code: number) => {
  if (code === 0) return "Clear sky";
  if (code <= 3) return "Partly cloudy";
  if (code <= 48) return "Foggy";
  if (code <= 67) return "Rainy";
  if (code <= 77) return "Snowy";
  if (code <= 82) return "Showers";
  if (code <= 99) return "Thunderstorm";
  return "Unknown";
};

export default function WeatherPage() {
  const db = useDb();
  const [location, setLocation] = useState<{ lat: number; lng: number; name: string } | null>(null);
  const [weatherData, setWeatherData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [searching, setSearching] = useState(false);

  // Load saved location
  useEffect(() => {
    const sub = db.settings.findOne("weather_location").$.subscribe(doc => {
      if (doc) setLocation(doc.value);
    });
    return () => sub.unsubscribe();
  }, [db]);

  const fetchWeather = useCallback(async (lat: number, lng: number) => {
    setLoading(true);
    try {
      const resp = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current_weather=true&hourly=temperature_2m,precipitation_probability,rain&daily=weathercode,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max&timezone=auto`
      );
      const data = await resp.json();
      setWeatherData(data);
    } catch (err) {
      console.error("Failed to fetch weather:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (location) {
      fetchWeather(location.lat, location.lng);
    }
  }, [location, fetchWeather]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.length < 3) return;
    setSearching(true);
    try {
      const resp = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(searchQuery)}&count=5&language=en&format=json`);
      const data = await resp.json();
      setSearchResults(data.results || []);
    } catch (err) {
      console.error("Search failed:", err);
    } finally {
      setSearching(false);
    }
  };

  const selectLocation = async (res: any) => {
    const loc = { lat: res.latitude, lng: res.longitude, name: `${res.name}, ${res.country}` };
    const existing = await db.settings.findOne("weather_location").exec();
    if (existing) {
      await existing.patch({ value: loc, timestamp: new Date().toISOString() });
    } else {
      await db.settings.insert({ id: "weather_location", value: loc, timestamp: new Date().toISOString() });
    }
    setLocation(loc);
    setSearchResults([]);
    setSearchQuery("");
  };

  const useMyLocation = () => {
    if (!navigator.geolocation) return;
    setLoading(true);
    navigator.geolocation.getCurrentPosition(async (pos) => {
      const loc = { lat: pos.coords.latitude, lng: pos.coords.longitude, name: "Current Location" };
      const existing = await db.settings.findOne("weather_location").exec();
      if (existing) {
        await existing.patch({ value: loc, timestamp: new Date().toISOString() });
      } else {
        await db.settings.insert({ id: "weather_location", value: loc, timestamp: new Date().toISOString() });
      }
      setLocation(loc);
    }, (err) => {
      console.error(err);
      setLoading(false);
    });
  };

  // Prepare chart data
  const chartData = weatherData?.hourly ? weatherData.hourly.time.slice(0, 48).map((time: string, i: number) => ({
    time: new Date(time).getHours() + ":00",
    rain: weatherData.hourly.precipitation_probability[i],
    temp: weatherData.hourly.temperature_2m[i]
  })) : [];

  return (
    <div className="page">
      <div className="page-header flex justify-between items-center flex-wrap gap-4">
        <div>
          <h1 className="page-title">Weather Forecast</h1>
          <p className="page-subtitle">Critical updates for raw brick protection.</p>
        </div>
        
        <div style={{ position: "relative", minWidth: "300px" }}>
          <form onSubmit={handleSearch} className="flex gap-2">
            <div style={{ position: "relative", flex: 1 }}>
              <input 
                className="input" 
                placeholder="Search city..." 
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                style={{ paddingLeft: "2.5rem" }}
              />
              <Search size={18} style={{ position: "absolute", left: "0.75rem", top: "50%", transform: "translateY(-50%)" }} className="text-muted" />
            </div>
            <button type="submit" className="btn btn-primary btn-sm" disabled={searching}>
              {searching ? <Loader2 className="animate-spin" size={16} /> : "Search"}
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={useMyLocation} title="Use My Location">
              <Navigation size={16} />
            </button>
          </form>

          {searchResults.length > 0 && (
            <div className="card" style={{ position: "absolute", top: "110%", left: 0, right: 0, zIndex: 100, padding: "0.5rem" }}>
              {searchResults.map(res => (
                <button 
                  key={res.id} 
                  className="nav-link" 
                  style={{ textAlign: "left", width: "100%", color: "var(--fg)" }}
                  onClick={() => selectLocation(res)}
                >
                  <div className="font-semibold">{res.name}</div>
                  <div className="text-xs text-muted">{res.admin1}, {res.country}</div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {!location ? (
        <div className="card text-center" style={{ padding: "4rem 2rem" }}>
          <CloudSun size={64} className="text-muted" style={{ margin: "0 auto 1.5rem" }} />
          <h2>No Location Selected</h2>
          <p className="text-muted mb-6">Search for your kiln location to see accurate weather forecasts and rain alerts.</p>
          <button className="btn btn-primary" onClick={useMyLocation}>
            <Navigation size={18} /> Use My Current Location
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          {location && (
            <div className="flex items-center gap-2 text-sm font-semibold text-primary">
              <Navigation size={14} /> {location.name}
            </div>
          )}

          {/* Current Weather Card */}
          {weatherData && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "1.5rem" }}>
              <div className="stat-card" style={{ display: "flex", alignItems: "center", gap: "2rem", padding: "2rem" }}>
                <div>
                  {getWeatherIcon(weatherData.current_weather.weathercode)}
                  <div className="font-bold mt-2" style={{ fontSize: "1.125rem" }}>
                    {getWeatherDesc(weatherData.current_weather.weathercode)}
                  </div>
                </div>
                <div style={{ flex: 1 }}>
                  <div className="stat-label">Current Temperature</div>
                  <div className="stat-value" style={{ fontSize: "3rem" }}>
                    {Math.round(weatherData.current_weather.temperature)}°C
                  </div>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                  <div className="flex items-center gap-2 text-muted">
                    <Wind size={16} /> {weatherData.current_weather.windspeed} km/h
                  </div>
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-label">Next 24h Rain Risk</div>
                <div className="stat-value" style={{ color: "var(--info)" }}>
                  {Math.max(...weatherData.hourly.precipitation_probability.slice(0, 24))}%
                </div>
                <div className="stat-desc">Maximum probability today</div>
                <div className="hint mt-4">
                  {Math.max(...weatherData.hourly.precipitation_probability.slice(0, 24)) > 30 
                    ? "⚠️ High risk of rain. Ensure your raw bricks are prepared for covering."
                    : "✅ Low risk of rain. Good conditions for Pathair."}
                </div>
              </div>
            </div>
          )}

          {/* Rain Probability Chart */}
          <div className="card">
            <div className="card-header">
              <span className="card-title flex items-center gap-2">
                <Droplets size={18} className="text-info" /> Rain Probability (Next 48 Hours)
              </span>
            </div>
            <div style={{ height: "300px", width: "100%", marginTop: "1rem" }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="colorRain" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--info)" stopOpacity={0.8}/>
                      <stop offset="95%" stopColor="var(--info)" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                  <XAxis 
                    dataKey="time" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fontSize: 12, fill: 'var(--fg-muted)' }}
                    interval={5}
                  />
                  <YAxis 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fontSize: 12, fill: 'var(--fg-muted)' }}
                    domain={[0, 100]}
                    unit="%"
                  />
                  <Tooltip 
                    contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '8px' }}
                    labelStyle={{ fontWeight: 'bold' }}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="rain" 
                    stroke="var(--info)" 
                    fillOpacity={1} 
                    fill="url(#colorRain)" 
                    name="Rain Probability"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Daily Forecast */}
          <div className="section-heading">7-Day Forecast</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: "1rem" }}>
            {weatherData?.daily && weatherData.daily.time.map((time: string, i: number) => (
              <div key={time} className="stat-card" style={{ textAlign: "center", padding: "1.25rem 0.75rem" }}>
                <div className="text-xs font-bold text-muted mb-2">
                  {i === 0 ? "TODAY" : new Date(time).toLocaleDateString('en-US', { weekday: 'short', day: 'numeric' })}
                </div>
                {getWeatherIcon(weatherData.daily.weathercode[i])}
                <div className="flex justify-center gap-2 font-bold mb-1 mt-2">
                  <span>{Math.round(weatherData.daily.temperature_2m_max[i])}°</span>
                  <span className="text-muted">{Math.round(weatherData.daily.temperature_2m_min[i])}°</span>
                </div>
                <div className="text-xs text-info font-semibold">
                  {weatherData.daily.precipitation_probability_max[i]}% Rain
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

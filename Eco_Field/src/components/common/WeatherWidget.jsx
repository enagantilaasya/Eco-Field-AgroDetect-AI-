import React, { useState, useEffect } from 'react';
import { Cloud, Sun, CloudRain, Wind, Droplets, Thermometer, MapPin, Loader2 } from 'lucide-react';
import { Card } from "@/components/ui/card";
import { useLanguage } from './LanguageContext';
import { base44 } from '@/api/base44Client';

export default function WeatherWidget({ onWeatherData, compact = false }) {
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);
  const [location, setLocation] = useState(null);
  const { t } = useLanguage();

  useEffect(() => {
    getLocationAndWeather();
  }, []);

  const getLocationAndWeather = async () => {
    setLoading(true);
    try {
      // Get location
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          async (position) => {
            const { latitude, longitude } = position.coords;
            setLocation({ lat: latitude, lon: longitude });
            await fetchWeather(latitude, longitude);
          },
          async () => {
            // Default to Delhi if location not available
            await fetchWeather(28.6139, 77.2090);
          }
        );
      } else {
        await fetchWeather(28.6139, 77.2090);
      }
    } catch (e) {
      console.error('Weather fetch error:', e);
      setLoading(false);
    }
  };

  const fetchWeather = async (lat, lon) => {
    try {
      const result = await base44.integrations.Core.InvokeLLM({
        prompt: `Get current weather for coordinates ${lat}, ${lon}. Return realistic weather data for this location in India.`,
        add_context_from_internet: true,
        response_json_schema: {
          type: "object",
          properties: {
            location_name: { type: "string" },
            temperature: { type: "number" },
            humidity: { type: "number" },
            condition: { type: "string" },
            wind_speed: { type: "number" },
            feels_like: { type: "number" },
            forecast: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  day: { type: "string" },
                  high: { type: "number" },
                  low: { type: "number" },
                  condition: { type: "string" }
                }
              }
            }
          }
        }
      });
      
      setWeather(result);
      if (onWeatherData) {
        onWeatherData(result);
      }
    } catch (e) {
      console.error('Weather API error:', e);
      // Fallback weather
      setWeather({
        location_name: 'Your Location',
        temperature: 28,
        humidity: 65,
        condition: 'Partly Cloudy',
        wind_speed: 12,
        feels_like: 30
      });
    }
    setLoading(false);
  };

  const getWeatherIcon = (condition) => {
    const c = condition?.toLowerCase() || '';
    if (c.includes('rain') || c.includes('shower')) return <CloudRain className="h-8 w-8 text-blue-500" />;
    if (c.includes('cloud')) return <Cloud className="h-8 w-8 text-gray-500" />;
    return <Sun className="h-8 w-8 text-yellow-500" />;
  };

  if (loading) {
    return (
      <Card className={`${compact ? 'p-3' : 'p-6'} bg-gradient-to-br from-blue-50 to-cyan-50`}>
        <div className="flex items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-blue-500" />
        </div>
      </Card>
    );
  }

  if (compact) {
    return (
      <Card className="p-3 bg-gradient-to-br from-blue-50 to-cyan-50 border-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {getWeatherIcon(weather?.condition)}
            <div>
              <p className="text-2xl font-bold text-gray-800">{weather?.temperature}°C</p>
              <p className="text-xs text-gray-600 flex items-center gap-1">
                <MapPin className="h-3 w-3" />
                {weather?.location_name}
              </p>
            </div>
          </div>
          <div className="text-right text-xs text-gray-600">
            <p className="flex items-center gap-1 justify-end">
              <Droplets className="h-3 w-3" />
              {weather?.humidity}%
            </p>
            <p className="flex items-center gap-1 justify-end">
              <Wind className="h-3 w-3" />
              {weather?.wind_speed} km/h
            </p>
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-6 bg-gradient-to-br from-blue-50 via-cyan-50 to-teal-50 border-0 shadow-lg">
      <div className="flex items-start justify-between mb-4">
        <div>
          <div className="flex items-center gap-2 text-gray-600 mb-1">
            <MapPin className="h-4 w-4" />
            <span className="text-sm font-medium">{weather?.location_name}</span>
          </div>
          <div className="flex items-center gap-3">
            {getWeatherIcon(weather?.condition)}
            <div>
              <p className="text-4xl font-bold text-gray-800">{weather?.temperature}°C</p>
              <p className="text-sm text-gray-600">{weather?.condition}</p>
            </div>
          </div>
        </div>
        <div className="text-right space-y-2">
          <div className="flex items-center gap-2 justify-end text-gray-600">
            <Thermometer className="h-4 w-4" />
            <span className="text-sm">{t('temperature')}: {weather?.feels_like}°C</span>
          </div>
          <div className="flex items-center gap-2 justify-end text-gray-600">
            <Droplets className="h-4 w-4" />
            <span className="text-sm">{t('humidity')}: {weather?.humidity}%</span>
          </div>
          <div className="flex items-center gap-2 justify-end text-gray-600">
            <Wind className="h-4 w-4" />
            <span className="text-sm">{weather?.wind_speed} km/h</span>
          </div>
        </div>
      </div>
      
      {weather?.forecast && weather.forecast.length > 0 && (
        <div className="mt-4 pt-4 border-t border-gray-200/50">
          <div className="grid grid-cols-3 gap-2">
            {weather.forecast.slice(0, 3).map((day, idx) => (
              <div key={idx} className="text-center p-2 rounded-lg bg-white/50">
                <p className="text-xs font-medium text-gray-600">{day.day}</p>
                <p className="text-sm font-bold text-gray-800">{day.high}° / {day.low}°</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}
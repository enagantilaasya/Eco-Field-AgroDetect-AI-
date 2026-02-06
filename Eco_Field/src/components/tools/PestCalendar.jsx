import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Bug, Calendar, AlertTriangle, Shield, ChevronLeft, ChevronRight, WifiOff } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { base44 } from '@/api/base44Client';
import SeverityBadge from '../common/SeverityBadge';
import { useLanguage } from '../common/LanguageContext';
import { isOnline, getCachedData, cacheForOffline } from '../common/OfflineStorage';

const crops = [
  'Rice', 'Wheat', 'Cotton', 'Sugarcane', 'Maize', 'Soybean', 'Groundnut', 
  'Mustard', 'Potato', 'Onion', 'Tomato', 'Chilli', 'Turmeric', 'Ginger'
];

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export default function PestCalendar() {
  const [selectedCrop, setSelectedCrop] = useState('');
  const [calendarData, setCalendarData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth());
  const { t, language } = useLanguage();

  const loadCalendar = async (crop) => {
    setIsLoading(true);
    
    // Check cached data first when offline
    if (!isOnline()) {
      const cached = await getCachedData('pestCalendar');
      const cropData = cached.find(c => c.crop === crop);
      if (cropData) {
        setCalendarData(cropData);
        setIsLoading(false);
        return;
      }
    }
    
    try {
      const result = await base44.integrations.Core.InvokeLLM({
        prompt: `Generate a pest attack prediction calendar for ${crop} crop in India.
For each month, list common pests, risk level, and prevention steps.
Consider seasonal patterns and regional variations.

Respond in ${language === 'en' ? 'English' : language} language.`,
        response_json_schema: {
          type: "object",
          properties: {
            crop: { type: "string" },
            monthly_predictions: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  month: { type: "string" },
                  month_number: { type: "number" },
                  pests: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        name: { type: "string" },
                        risk_level: { type: "string", enum: ["low", "medium", "high"] },
                        description: { type: "string" },
                        prevention_steps: { type: "array", items: { type: "string" } }
                      }
                    }
                  },
                  overall_risk: { type: "string", enum: ["low", "medium", "high"] },
                  weather_note: { type: "string" }
                }
              }
            }
          }
        }
      });

      setCalendarData(result);
      // Cache for offline
      const existingCache = await getCachedData('pestCalendar');
      const updatedCache = existingCache.filter(c => c.crop !== crop);
      updatedCache.push({ ...result, id: crop });
      await cacheForOffline('pestCalendar', updatedCache);
    } catch (e) {
      console.error('Calendar load error:', e);
      // Try cached on error
      const cached = await getCachedData('pestCalendar');
      const cropData = cached.find(c => c.crop === crop);
      if (cropData) {
        setCalendarData(cropData);
      }
    }
    setIsLoading(false);
  };

  const handleCropSelect = (crop) => {
    setSelectedCrop(crop);
    loadCalendar(crop);
  };

  const currentMonthData = calendarData?.monthly_predictions?.find(m => m.month_number === currentMonth + 1);

  return (
    <div className="space-y-6">
      {/* Crop Selector */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2">
            <Bug className="h-5 w-5 text-red-600" />
            {t('pestCalendar')}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Select value={selectedCrop} onValueChange={handleCropSelect}>
            <SelectTrigger>
              <SelectValue placeholder="Select your crop" />
            </SelectTrigger>
            <SelectContent>
              {crops.map(crop => (
                <SelectItem key={crop} value={crop}>{crop}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {isLoading && (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600" />
        </div>
      )}

      {calendarData && !isLoading && (
        <>
          {/* Month Navigator */}
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setCurrentMonth(m => m === 0 ? 11 : m - 1)}
                >
                  <ChevronLeft className="h-5 w-5" />
                </Button>
                <div className="text-center">
                  <h3 className="text-xl font-bold text-gray-800">{months[currentMonth]}</h3>
                  {currentMonthData && (
                    <SeverityBadge severity={currentMonthData.overall_risk} size="sm" />
                  )}
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setCurrentMonth(m => m === 11 ? 0 : m + 1)}
                >
                  <ChevronRight className="h-5 w-5" />
                </Button>
              </div>

              {/* Mini Calendar */}
              <div className="grid grid-cols-6 gap-2 mt-4">
                {calendarData.monthly_predictions?.map((month, idx) => (
                  <motion.button
                    key={idx}
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setCurrentMonth(month.month_number - 1)}
                    className={`p-2 rounded-lg text-center transition-all ${
                      currentMonth === month.month_number - 1 
                        ? 'bg-green-600 text-white' 
                        : 'bg-gray-100 hover:bg-gray-200'
                    }`}
                  >
                    <span className="text-xs font-medium">{months[month.month_number - 1]}</span>
                    <div className={`mt-1 w-2 h-2 rounded-full mx-auto ${
                      month.overall_risk === 'high' ? 'bg-red-500' :
                      month.overall_risk === 'medium' ? 'bg-yellow-500' : 'bg-green-500'
                    }`} />
                  </motion.button>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Current Month Pests */}
          {currentMonthData && (
            <motion.div
              key={currentMonth}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="space-y-4"
            >
              {currentMonthData.weather_note && (
                <Card className="bg-blue-50 border-blue-200">
                  <CardContent className="p-4 flex items-center gap-3">
                    <Calendar className="h-5 w-5 text-blue-600" />
                    <p className="text-sm text-blue-700">{currentMonthData.weather_note}</p>
                  </CardContent>
                </Card>
              )}

              {currentMonthData.pests?.map((pest, idx) => (
                <Card key={idx} className="overflow-hidden">
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg flex items-center gap-2">
                        <Bug className="h-5 w-5 text-red-600" />
                        {pest.name}
                      </CardTitle>
                      <SeverityBadge severity={pest.risk_level} size="sm" />
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-gray-600 mb-4">{pest.description}</p>
                    
                    <div className="p-4 bg-green-50 rounded-lg">
                      <div className="flex items-center gap-2 mb-2">
                        <Shield className="h-5 w-5 text-green-600" />
                        <span className="font-medium text-green-700">{t('prevention')}</span>
                      </div>
                      <ul className="space-y-1">
                        {pest.prevention_steps?.map((step, stepIdx) => (
                          <li key={stepIdx} className="text-sm text-gray-700 flex items-start gap-2">
                            <span className="text-green-500">•</span>
                            {step}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </motion.div>
          )}
        </>
      )}
    </div>
  );
}
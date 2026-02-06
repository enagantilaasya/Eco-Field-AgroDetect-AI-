import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mountain, Sprout, Droplets, ThermometerSun } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { base44 } from '@/api/base44Client';
import ImageUploader from '../common/ImageUploader';
import SeverityBadge from '../common/SeverityBadge';
import VoiceAssistant from '../common/VoiceAssistant';
import { useLanguage } from '../common/LanguageContext';
import { isOnline, addPendingScan } from '../common/OfflineStorage';

export default function SoilScanner({ onScanComplete, weatherData }) {
  const [imageUrl, setImageUrl] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState(null);
  const { t, language } = useLanguage();

  const analyzeImage = async (url) => {
    setImageUrl(url);
    setIsAnalyzing(true);
    
    if (!isOnline()) {
      await addPendingScan({
        scan_type: 'soil',
        image_url: url,
        weather_data: weatherData,
        language: language
      });
      setResult({
        soil_type: t('offline'),
        soil_health_score: 0,
        risk_level: 'low',
        summary: t('offline') + ' - ' + t('pendingSync'),
        offline: true
      });
      setIsAnalyzing(false);
      return;
    }
    
    try {
      const analysisResult = await base44.integrations.Core.InvokeLLM({
        prompt: `Analyze this soil image and provide detailed soil analysis. Identify:
1. Soil type (clay, sandy, loamy, silt, etc.)
2. Soil health score (0-100)
3. Risk level for farming (low, medium, high)
4. Recommended crops for this soil type and current season
5. Soil characteristics (drainage, fertility, pH estimate)

Consider current weather: Temperature ${weatherData?.temperature || 28}°C, Humidity ${weatherData?.humidity || 65}%

Respond in ${language === 'en' ? 'English' : language} language for all text fields.`,
        file_urls: [url],
        response_json_schema: {
          type: "object",
          properties: {
            soil_type: { type: "string" },
            soil_health_score: { type: "number" },
            risk_level: { type: "string", enum: ["low", "medium", "high"] },
            recommended_crops: {
              type: "array",
              items: { type: "string" }
            },
            characteristics: {
              type: "object",
              properties: {
                drainage: { type: "string" },
                fertility: { type: "string" },
                ph_level: { type: "string" },
                organic_matter: { type: "string" },
                moisture_retention: { type: "string" }
              }
            },
            improvement_tips: {
              type: "array",
              items: { type: "string" }
            },
            best_season_crops: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  crop: { type: "string" },
                  season: { type: "string" },
                  success_rate: { type: "number" }
                }
              }
            },
            summary: { type: "string" }
          }
        }
      });

      setResult(analysisResult);

      // Save scan to database
      const scanData = {
        scan_type: 'soil',
        image_url: url,
        soil_type: analysisResult.soil_type,
        soil_health_score: analysisResult.soil_health_score,
        severity: analysisResult.risk_level,
        recommended_crops: analysisResult.recommended_crops,
        recommendations: analysisResult.improvement_tips,
        weather_data: weatherData,
        language: language
      };

      const savedScan = await base44.entities.Scan.create(scanData);
      
      if (onScanComplete) {
        onScanComplete({ ...scanData, id: savedScan.id, ...analysisResult });
      }
    } catch (e) {
      console.error('Analysis error:', e);
    }
    setIsAnalyzing(false);
  };

  const resetScan = () => {
    setImageUrl(null);
    setResult(null);
  };

  const getHealthColor = (score) => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-yellow-600';
    if (score >= 40) return 'text-orange-600';
    return 'text-red-600';
  };

  const getHealthBg = (score) => {
    if (score >= 80) return 'bg-green-500';
    if (score >= 60) return 'bg-yellow-500';
    if (score >= 40) return 'bg-orange-500';
    return 'bg-red-500';
  };

  return (
    <div className="space-y-6">
      {!result ? (
        <ImageUploader
          onImageUpload={analyzeImage}
          uploadText={t('uploadSoil')}
          isProcessing={isAnalyzing}
        />
      ) : (
        <AnimatePresence>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-4"
          >
            {/* Result Header */}
            <Card className="overflow-hidden">
              <div className="relative h-48">
                <img src={imageUrl} alt="Soil" className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between">
                  <div className="text-white">
                    <p className="text-sm opacity-80">{t('soilType')}</p>
                    <h3 className="text-xl font-bold">{result.soil_type}</h3>
                  </div>
                  <SeverityBadge severity={result.risk_level} />
                </div>
              </div>

              <CardContent className="p-4">
                {/* Health Score */}
                <div className="mb-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-gray-700">{t('soilHealth')}</span>
                    <span className={`text-2xl font-bold ${getHealthColor(result.soil_health_score)}`}>
                      {result.soil_health_score}/100
                    </span>
                  </div>
                  <Progress value={result.soil_health_score} className={`h-3 ${getHealthBg(result.soil_health_score)}`} />
                </div>

                {/* Voice Summary */}
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-700 flex-1">{result.summary}</p>
                  <VoiceAssistant text={result.summary} autoSpeak={true} />
                </div>
              </CardContent>
            </Card>

            {/* Soil Characteristics */}
            {result.characteristics && (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Mountain className="h-5 w-5 text-amber-600" />
                    Soil Characteristics
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-3">
                    {Object.entries(result.characteristics).map(([key, value]) => (
                      <div key={key} className="p-3 bg-gray-50 rounded-lg">
                        <p className="text-xs text-gray-500 capitalize">{key.replace('_', ' ')}</p>
                        <p className="font-medium text-gray-800">{value}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Recommended Crops */}
            {result.best_season_crops && result.best_season_crops.length > 0 && (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Sprout className="h-5 w-5 text-green-600" />
                    {t('recommendedCrops')}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {result.best_season_crops.map((crop, idx) => (
                      <motion.div
                        key={idx}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: idx * 0.1 }}
                        className="flex items-center justify-between p-3 bg-green-50 rounded-lg"
                      >
                        <div>
                          <p className="font-medium text-gray-800">{crop.crop}</p>
                          <p className="text-xs text-gray-500">{crop.season}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-lg font-bold text-green-600">{crop.success_rate}%</p>
                          <p className="text-xs text-gray-500">Success Rate</p>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Improvement Tips */}
            {result.improvement_tips && result.improvement_tips.length > 0 && (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <ThermometerSun className="h-5 w-5 text-blue-600" />
                    Improvement Tips
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    {result.improvement_tips.map((tip, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-sm text-gray-700">
                        <span className="flex-shrink-0 w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-xs font-medium">
                          {idx + 1}
                        </span>
                        {tip}
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}

            <Button onClick={resetScan} variant="outline" className="w-full">
              Scan Another Soil Sample
            </Button>
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  );
}
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Leaf, AlertTriangle, CheckCircle, Calendar, Pill, MapPin, WifiOff } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { base44 } from '@/api/base44Client';
import ImageUploader from '../common/ImageUploader';
import ConfidenceScore from '../common/ConfidenceScore';
import SeverityBadge from '../common/SeverityBadge';
import VoiceAssistant from '../common/VoiceAssistant';
import { useLanguage } from '../common/LanguageContext';
import { isOnline, addPendingScan } from '../common/OfflineStorage';

export default function DiseaseScanner({ onScanComplete, weatherData }) {
  const [imageUrl, setImageUrl] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState(null);
  const { t, language } = useLanguage();

  const analyzeImage = async (url) => {
    setImageUrl(url);
    setIsAnalyzing(true);
    
    // Check if offline
    if (!isOnline()) {
      // Save for later sync
      await addPendingScan({
        scan_type: 'disease',
        image_url: url,
        weather_data: weatherData,
        language: language
      });
      setResult({
        plant_type: t('offline'),
        is_diseased: false,
        disease_name: '',
        severity: 'low',
        confidence_score: 0,
        needs_specialist: false,
        recommendations: [],
        summary: t('offline') + ' - ' + t('pendingSync'),
        offline: true
      });
      setIsAnalyzing(false);
      return;
    }
    
    try {
      const analysisResult = await base44.integrations.Core.InvokeLLM({
        prompt: `Analyze this plant/leaf image for disease detection. Identify:
1. The type of plant (be specific - e.g., tomato, rice, wheat, cotton, etc.)
2. Any diseases present (if any)
3. Severity level (low, medium, high, critical)
4. Confidence score (0-100)
5. Detailed recommendations for treatment

If you cannot identify with high confidence (below 70%), indicate that specialist consultation is recommended.
Current weather: Temperature ${weatherData?.temperature || 28}°C, Humidity ${weatherData?.humidity || 65}%

Respond in ${language === 'en' ? 'English' : language} language for all text fields.`,
        file_urls: [url],
        response_json_schema: {
          type: "object",
          properties: {
            plant_type: { type: "string" },
            is_diseased: { type: "boolean" },
            disease_name: { type: "string" },
            severity: { type: "string", enum: ["low", "medium", "high", "critical"] },
            confidence_score: { type: "number" },
            needs_specialist: { type: "boolean" },
            affected_area_percent: { type: "number" },
            recommendations: {
              type: "array",
              items: { type: "string" }
            },
            treatment_steps: {
              type: "array",
              items: { type: "string" }
            },
            prevention_tips: {
              type: "array",
              items: { type: "string" }
            },
            spread_risk: { type: "string" },
            summary: { type: "string" }
          }
        }
      });

      setResult(analysisResult);

      // Save scan to database
      const scanData = {
        scan_type: 'disease',
        image_url: url,
        plant_type: analysisResult.plant_type,
        disease_name: analysisResult.disease_name || 'Healthy',
        severity: analysisResult.severity || 'low',
        confidence_score: analysisResult.confidence_score,
        recommendations: analysisResult.recommendations,
        needs_specialist: analysisResult.needs_specialist,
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

  return (
    <div className="space-y-6">
      {!result ? (
        <ImageUploader
          onImageUpload={analyzeImage}
          uploadText={t('uploadLeaf')}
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
                <img src={imageUrl} alt="Scanned" className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between">
                  <div className="text-white">
                    <p className="text-sm opacity-80">{t('plantType')}</p>
                    <h3 className="text-xl font-bold">{result.plant_type}</h3>
                  </div>
                  <ConfidenceScore score={result.confidence_score} size="sm" />
                </div>
              </div>

              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    {result.is_diseased ? (
                      <div className="flex items-center gap-2">
                        <AlertTriangle className="h-5 w-5 text-red-500" />
                        <span className="font-medium text-red-700">{result.disease_name}</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <CheckCircle className="h-5 w-5 text-green-500" />
                        <span className="font-medium text-green-700">Healthy Plant</span>
                      </div>
                    )}
                  </div>
                  <SeverityBadge severity={result.severity} />
                </div>

                {/* Voice Summary */}
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg mb-4">
                  <p className="text-sm text-gray-700 flex-1">{result.summary}</p>
                  <VoiceAssistant text={result.summary} autoSpeak={true} />
                </div>

                {result.needs_specialist && (
                  <motion.div
                    initial={{ scale: 0.9 }}
                    animate={{ scale: 1 }}
                    className="p-4 bg-orange-50 border border-orange-200 rounded-lg mb-4"
                  >
                    <div className="flex items-center gap-2 text-orange-700 mb-2">
                      <AlertTriangle className="h-5 w-5" />
                      <span className="font-medium">{t('aiUncertain')}</span>
                    </div>
                    <Button 
                      className="w-full bg-orange-500 hover:bg-orange-600"
                      onClick={() => window.location.href = '/Consultation'}
                    >
                      {t('consultSpecialist')}
                    </Button>
                  </motion.div>
                )}
              </CardContent>
            </Card>

            {/* Recommendations */}
            {result.recommendations && result.recommendations.length > 0 && (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Pill className="h-5 w-5 text-green-600" />
                    {t('recommendations')}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    {result.recommendations.map((rec, idx) => (
                      <motion.li
                        key={idx}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: idx * 0.1 }}
                        className="flex items-start gap-2 text-sm text-gray-700"
                      >
                        <span className="flex-shrink-0 w-6 h-6 rounded-full bg-green-100 text-green-600 flex items-center justify-center text-xs font-medium">
                          {idx + 1}
                        </span>
                        {rec}
                      </motion.li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}

            {/* Treatment Steps */}
            {result.treatment_steps && result.treatment_steps.length > 0 && (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Calendar className="h-5 w-5 text-blue-600" />
                    Treatment Steps
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {result.treatment_steps.map((step, idx) => (
                      <div key={idx} className="flex gap-3">
                        <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold">
                          {idx + 1}
                        </div>
                        <p className="text-sm text-gray-700 pt-1">{step}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            <Button onClick={resetScan} variant="outline" className="w-full">
              Scan Another Image
            </Button>
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  );
}
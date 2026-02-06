import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Wheat, CheckCircle, XCircle, AlertTriangle, ShoppingCart } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { base44 } from '@/api/base44Client';
import ImageUploader from '../common/ImageUploader';
import VoiceAssistant from '../common/VoiceAssistant';
import { useLanguage } from '../common/LanguageContext';
import { isOnline, addPendingScan } from '../common/OfflineStorage';

export default function SeedScanner({ onScanComplete }) {
  const [imageUrl, setImageUrl] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState(null);
  const { t, language } = useLanguage();

  const analyzeImage = async (url) => {
    setImageUrl(url);
    setIsAnalyzing(true);
    
    if (!isOnline()) {
      await addPendingScan({
        scan_type: 'seed',
        image_url: url,
        language: language
      });
      setResult({
        seed_type: t('offline'),
        quality_score: 0,
        should_sow: false,
        summary: t('offline') + ' - ' + t('pendingSync'),
        offline: true
      });
      setIsAnalyzing(false);
      return;
    }
    
    try {
      const analysisResult = await base44.integrations.Core.InvokeLLM({
        prompt: `Analyze this seed image for quality assessment. Evaluate:
1. Seed type identification
2. Color consistency (0-100)
3. Shrivel percentage (0-100)
4. Surface damage assessment (0-100)
5. Moisture level estimation
6. Overall seed quality score (0-100)
7. Recommendation: Should the farmer sow these seeds or buy new ones?

Respond in ${language === 'en' ? 'English' : language} language for all text fields.`,
        file_urls: [url],
        response_json_schema: {
          type: "object",
          properties: {
            seed_type: { type: "string" },
            quality_score: { type: "number" },
            color_consistency: { type: "number" },
            shrivel_percentage: { type: "number" },
            surface_damage: { type: "number" },
            moisture_level: { type: "string" },
            should_sow: { type: "boolean" },
            recommendation: { type: "string" },
            quality_factors: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  factor: { type: "string" },
                  score: { type: "number" },
                  status: { type: "string" }
                }
              }
            },
            storage_tips: {
              type: "array",
              items: { type: "string" }
            },
            summary: { type: "string" }
          }
        }
      });

      setResult(analysisResult);

      // Save scan to database
      const scanData = {
        scan_type: 'seed',
        image_url: url,
        seed_quality_score: analysisResult.quality_score,
        recommendations: analysisResult.storage_tips,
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

  const getQualityColor = (score) => {
    if (score >= 80) return { text: 'text-green-600', bg: 'bg-green-500', label: 'Excellent' };
    if (score >= 60) return { text: 'text-yellow-600', bg: 'bg-yellow-500', label: 'Good' };
    if (score >= 40) return { text: 'text-orange-600', bg: 'bg-orange-500', label: 'Fair' };
    return { text: 'text-red-600', bg: 'bg-red-500', label: 'Poor' };
  };

  return (
    <div className="space-y-6">
      {!result ? (
        <ImageUploader
          onImageUpload={analyzeImage}
          uploadText={t('uploadSeed')}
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
                <img src={imageUrl} alt="Seeds" className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between">
                  <div className="text-white">
                    <p className="text-sm opacity-80">Seed Type</p>
                    <h3 className="text-xl font-bold">{result.seed_type}</h3>
                  </div>
                </div>
              </div>

              <CardContent className="p-4">
                {/* Quality Score Circle */}
                <div className="flex items-center justify-center mb-4">
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="relative"
                  >
                    <svg className="w-32 h-32">
                      <circle
                        cx="64"
                        cy="64"
                        r="56"
                        fill="none"
                        stroke="#e5e7eb"
                        strokeWidth="8"
                      />
                      <motion.circle
                        cx="64"
                        cy="64"
                        r="56"
                        fill="none"
                        stroke={getQualityColor(result.quality_score).bg.replace('bg-', '#').replace('-500', '')}
                        strokeWidth="8"
                        strokeLinecap="round"
                        strokeDasharray={352}
                        initial={{ strokeDashoffset: 352 }}
                        animate={{ strokeDashoffset: 352 - (352 * result.quality_score / 100) }}
                        transition={{ duration: 1.5, ease: "easeOut" }}
                        transform="rotate(-90 64 64)"
                        className={getQualityColor(result.quality_score).bg}
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className={`text-3xl font-bold ${getQualityColor(result.quality_score).text}`}>
                        {result.quality_score}
                      </span>
                      <span className="text-xs text-gray-500">{t('seedScore')}</span>
                    </div>
                  </motion.div>
                </div>

                {/* Should Sow Recommendation */}
                <motion.div
                  initial={{ scale: 0.9 }}
                  animate={{ scale: 1 }}
                  className={`p-4 rounded-lg mb-4 ${
                    result.should_sow ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    {result.should_sow ? (
                      <CheckCircle className="h-8 w-8 text-green-600" />
                    ) : (
                      <XCircle className="h-8 w-8 text-red-600" />
                    )}
                    <div>
                      <p className={`font-bold ${result.should_sow ? 'text-green-700' : 'text-red-700'}`}>
                        {result.should_sow ? 'Ready to Sow!' : 'Buy New Seeds'}
                      </p>
                      <p className="text-sm text-gray-600">{result.recommendation}</p>
                    </div>
                  </div>
                </motion.div>

                {/* Voice Summary */}
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-700 flex-1">{result.summary}</p>
                  <VoiceAssistant text={result.summary} autoSpeak={true} />
                </div>
              </CardContent>
            </Card>

            {/* Quality Factors */}
            {result.quality_factors && (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Wheat className="h-5 w-5 text-amber-600" />
                    Quality Analysis
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {result.quality_factors.map((factor, idx) => (
                    <div key={idx}>
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-sm font-medium text-gray-700">{factor.factor}</span>
                        <span className={`text-sm font-bold ${
                          factor.score >= 70 ? 'text-green-600' : factor.score >= 40 ? 'text-yellow-600' : 'text-red-600'
                        }`}>
                          {factor.score}%
                        </span>
                      </div>
                      <Progress 
                        value={factor.score} 
                        className={`h-2 ${
                          factor.score >= 70 ? 'bg-green-100' : factor.score >= 40 ? 'bg-yellow-100' : 'bg-red-100'
                        }`}
                      />
                    </div>
                  ))}

                  <div className="mt-4 p-3 bg-amber-50 rounded-lg">
                    <div className="flex items-center gap-2 mb-1">
                      <AlertTriangle className="h-4 w-4 text-amber-600" />
                      <span className="text-sm font-medium text-amber-700">Moisture Level</span>
                    </div>
                    <p className="text-gray-700">{result.moisture_level}</p>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Storage Tips */}
            {result.storage_tips && result.storage_tips.length > 0 && (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg">Storage Tips</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    {result.storage_tips.map((tip, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-sm text-gray-700">
                        <span className="flex-shrink-0 w-6 h-6 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center text-xs font-medium">
                          {idx + 1}
                        </span>
                        {tip}
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}

            {!result.should_sow && (
              <Button className="w-full bg-green-600 hover:bg-green-700">
                <ShoppingCart className="h-4 w-4 mr-2" />
                Find Seed Suppliers Near You
              </Button>
            )}

            <Button onClick={resetScan} variant="outline" className="w-full">
              Scan Another Sample
            </Button>
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  );
}
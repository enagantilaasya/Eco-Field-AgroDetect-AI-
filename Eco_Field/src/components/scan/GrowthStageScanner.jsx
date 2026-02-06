import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sprout, Droplets, FlaskConical, Bug, ArrowRight } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { base44 } from '@/api/base44Client';
import ImageUploader from '../common/ImageUploader';
import VoiceAssistant from '../common/VoiceAssistant';
import { useLanguage } from '../common/LanguageContext';
import { isOnline, addPendingScan } from '../common/OfflineStorage';

export default function GrowthStageScanner({ onScanComplete }) {
  const [imageUrl, setImageUrl] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState(null);
  const { t, language } = useLanguage();

  const stageConfig = {
    germination: { icon: '🌱', color: 'bg-lime-500', progress: 20 },
    vegetative: { icon: '🌿', color: 'bg-green-500', progress: 40 },
    flowering: { icon: '🌸', color: 'bg-pink-500', progress: 60 },
    fruiting: { icon: '🍅', color: 'bg-orange-500', progress: 80 },
    harvest: { icon: '🌾', color: 'bg-amber-500', progress: 100 }
  };

  const analyzeImage = async (url) => {
    setImageUrl(url);
    setIsAnalyzing(true);
    
    if (!isOnline()) {
      await addPendingScan({
        scan_type: 'growth',
        image_url: url,
        language: language
      });
      setResult({
        plant_type: t('offline'),
        growth_stage: 'germination',
        summary: t('offline') + ' - ' + t('pendingSync'),
        offline: true
      });
      setIsAnalyzing(false);
      return;
    }
    
    try {
      const analysisResult = await base44.integrations.Core.InvokeLLM({
        prompt: `Analyze this plant image and determine its growth stage. Provide:
1. Plant type identification
2. Current growth stage (germination, vegetative, flowering, fruiting, or harvest)
3. Stage-specific care instructions for irrigation, fertilizers, and pest prevention
4. Days estimate to next stage
5. Overall plant health assessment

Respond in ${language === 'en' ? 'English' : language} language for all text fields.`,
        file_urls: [url],
        response_json_schema: {
          type: "object",
          properties: {
            plant_type: { type: "string" },
            growth_stage: { type: "string", enum: ["germination", "vegetative", "flowering", "fruiting", "harvest"] },
            stage_description: { type: "string" },
            days_to_next_stage: { type: "number" },
            health_score: { type: "number" },
            stage_actions: {
              type: "object",
              properties: {
                irrigation: {
                  type: "object",
                  properties: {
                    frequency: { type: "string" },
                    amount: { type: "string" },
                    tips: { type: "array", items: { type: "string" } }
                  }
                },
                fertilizers: {
                  type: "object",
                  properties: {
                    type: { type: "string" },
                    frequency: { type: "string" },
                    tips: { type: "array", items: { type: "string" } }
                  }
                },
                pest_prevention: {
                  type: "object",
                  properties: {
                    common_pests: { type: "array", items: { type: "string" } },
                    prevention_steps: { type: "array", items: { type: "string" } }
                  }
                }
              }
            },
            next_stage_requirements: {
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
        scan_type: 'growth',
        image_url: url,
        plant_type: analysisResult.plant_type,
        growth_stage: analysisResult.growth_stage,
        recommendations: analysisResult.next_stage_requirements,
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

  const stages = ['germination', 'vegetative', 'flowering', 'fruiting', 'harvest'];

  return (
    <div className="space-y-6">
      {!result ? (
        <ImageUploader
          onImageUpload={analyzeImage}
          uploadText={t('uploadPlant')}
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
                <img src={imageUrl} alt="Plant" className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                <div className="absolute bottom-4 left-4 right-4">
                  <p className="text-sm text-white/80">{result.plant_type}</p>
                  <div className="flex items-center gap-2">
                    <span className="text-3xl">{stageConfig[result.growth_stage]?.icon}</span>
                    <h3 className="text-xl font-bold text-white capitalize">{t(result.growth_stage)}</h3>
                  </div>
                </div>
              </div>

              {/* Growth Timeline */}
              <CardContent className="p-4">
                <div className="mb-4">
                  <div className="flex justify-between items-center mb-2">
                    {stages.map((stage, idx) => {
                      const isActive = stage === result.growth_stage;
                      const isPast = stages.indexOf(stage) < stages.indexOf(result.growth_stage);
                      return (
                        <div key={stage} className="flex flex-col items-center">
                          <motion.div
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            transition={{ delay: idx * 0.1 }}
                            className={`w-10 h-10 rounded-full flex items-center justify-center text-lg ${
                              isActive ? stageConfig[stage].color + ' text-white shadow-lg' :
                              isPast ? 'bg-green-200' : 'bg-gray-200'
                            }`}
                          >
                            {stageConfig[stage].icon}
                          </motion.div>
                          <p className={`text-xs mt-1 ${isActive ? 'font-bold text-gray-800' : 'text-gray-500'}`}>
                            {t(stage)}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                  <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${stageConfig[result.growth_stage].progress}%` }}
                      transition={{ duration: 1, ease: "easeOut" }}
                      className={`h-full ${stageConfig[result.growth_stage].color}`}
                    />
                  </div>
                </div>

                {/* Days to next stage */}
                {result.days_to_next_stage && result.growth_stage !== 'harvest' && (
                  <div className="p-3 bg-blue-50 rounded-lg flex items-center justify-between">
                    <span className="text-sm text-blue-700">Next Stage In</span>
                    <span className="text-xl font-bold text-blue-800">{result.days_to_next_stage} days</span>
                  </div>
                )}

                {/* Voice Summary */}
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg mt-4">
                  <p className="text-sm text-gray-700 flex-1">{result.summary}</p>
                  <VoiceAssistant text={result.summary} autoSpeak={true} />
                </div>
              </CardContent>
            </Card>

            {/* Stage Actions */}
            {result.stage_actions && (
              <>
                {/* Irrigation */}
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Droplets className="h-5 w-5 text-blue-600" />
                      {t('irrigation')}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 gap-3 mb-3">
                      <div className="p-3 bg-blue-50 rounded-lg">
                        <p className="text-xs text-blue-600">{t('frequency')}</p>
                        <p className="font-medium">{result.stage_actions.irrigation?.frequency}</p>
                      </div>
                      <div className="p-3 bg-blue-50 rounded-lg">
                        <p className="text-xs text-blue-600">Amount</p>
                        <p className="font-medium">{result.stage_actions.irrigation?.amount}</p>
                      </div>
                    </div>
                    {result.stage_actions.irrigation?.tips && (
                      <ul className="space-y-1">
                        {result.stage_actions.irrigation.tips.map((tip, idx) => (
                          <li key={idx} className="text-sm text-gray-600 flex items-start gap-2">
                            <ArrowRight className="h-4 w-4 text-blue-500 flex-shrink-0 mt-0.5" />
                            {tip}
                          </li>
                        ))}
                      </ul>
                    )}
                  </CardContent>
                </Card>

                {/* Fertilizers */}
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <FlaskConical className="h-5 w-5 text-green-600" />
                      {t('fertilizers')}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 gap-3 mb-3">
                      <div className="p-3 bg-green-50 rounded-lg">
                        <p className="text-xs text-green-600">Type</p>
                        <p className="font-medium">{result.stage_actions.fertilizers?.type}</p>
                      </div>
                      <div className="p-3 bg-green-50 rounded-lg">
                        <p className="text-xs text-green-600">{t('frequency')}</p>
                        <p className="font-medium">{result.stage_actions.fertilizers?.frequency}</p>
                      </div>
                    </div>
                    {result.stage_actions.fertilizers?.tips && (
                      <ul className="space-y-1">
                        {result.stage_actions.fertilizers.tips.map((tip, idx) => (
                          <li key={idx} className="text-sm text-gray-600 flex items-start gap-2">
                            <ArrowRight className="h-4 w-4 text-green-500 flex-shrink-0 mt-0.5" />
                            {tip}
                          </li>
                        ))}
                      </ul>
                    )}
                  </CardContent>
                </Card>

                {/* Pest Prevention */}
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Bug className="h-5 w-5 text-red-600" />
                      Pest Prevention
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {result.stage_actions.pest_prevention?.common_pests && (
                      <div className="mb-3">
                        <p className="text-xs text-gray-500 mb-2">Common Pests</p>
                        <div className="flex flex-wrap gap-2">
                          {result.stage_actions.pest_prevention.common_pests.map((pest, idx) => (
                            <span key={idx} className="px-3 py-1 bg-red-50 text-red-700 rounded-full text-sm">
                              {pest}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    {result.stage_actions.pest_prevention?.prevention_steps && (
                      <ul className="space-y-1">
                        {result.stage_actions.pest_prevention.prevention_steps.map((step, idx) => (
                          <li key={idx} className="text-sm text-gray-600 flex items-start gap-2">
                            <ArrowRight className="h-4 w-4 text-red-500 flex-shrink-0 mt-0.5" />
                            {step}
                          </li>
                        ))}
                      </ul>
                    )}
                  </CardContent>
                </Card>
              </>
            )}

            <Button onClick={resetScan} variant="outline" className="w-full">
              Scan Another Plant
            </Button>
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  );
}
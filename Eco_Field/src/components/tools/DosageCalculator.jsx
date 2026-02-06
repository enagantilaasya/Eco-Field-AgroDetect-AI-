import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { FlaskConical, Droplets, Timer, AlertTriangle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { base44 } from '@/api/base44Client';
import VoiceAssistant from '../common/VoiceAssistant';
import { useLanguage } from '../common/LanguageContext';

const pesticides = [
  'Imidacloprid', 'Chlorpyrifos', 'Cypermethrin', 'Mancozeb', 'Carbendazim',
  'Thiamethoxam', 'Lambda-cyhalothrin', 'Fipronil', 'Triazophos', 'Monocrotophos'
];

const fertilizers = [
  'Urea', 'DAP', 'MOP', 'NPK 10-26-26', 'NPK 12-32-16', 'SSP', 
  'Zinc Sulphate', 'Calcium Nitrate', 'Ammonium Sulphate'
];

export default function DosageCalculator() {
  const [formData, setFormData] = useState({
    type: 'pesticide',
    product: '',
    acres: '',
    crop: ''
  });
  const [result, setResult] = useState(null);
  const [isCalculating, setIsCalculating] = useState(false);
  const { t, language } = useLanguage();

  const calculate = async () => {
    setIsCalculating(true);
    
    try {
      const analysisResult = await base44.integrations.Core.InvokeLLM({
        prompt: `Calculate exact dosage for:
Product: ${formData.product}
Type: ${formData.type}
Area: ${formData.acres} acres
Crop: ${formData.crop}

Provide:
1. Exact dosage amount (ml or grams)
2. Water required for mixing
3. Mixing ratio
4. Application frequency
5. Safety precautions
6. Best time to apply

Respond in ${language === 'en' ? 'English' : language} language.`,
        response_json_schema: {
          type: "object",
          properties: {
            dosage_per_acre: { type: "string" },
            total_dosage: { type: "string" },
            water_per_acre: { type: "string" },
            total_water: { type: "string" },
            mixing_ratio: { type: "string" },
            frequency: { type: "string" },
            best_time: { type: "string" },
            application_method: { type: "string" },
            safety_precautions: {
              type: "array",
              items: { type: "string" }
            },
            waiting_period: { type: "string" },
            summary: { type: "string" }
          }
        }
      });

      setResult(analysisResult);
    } catch (e) {
      console.error('Calculation error:', e);
    }
    setIsCalculating(false);
  };

  return (
    <div className="space-y-6">
      {!result ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FlaskConical className="h-5 w-5 text-purple-600" />
              {t('dosageCalculator')}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Product Type</Label>
              <Select value={formData.type} onValueChange={(v) => setFormData({...formData, type: v, product: ''})}>
                <SelectTrigger>
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pesticide">{t('pesticide')}</SelectItem>
                  <SelectItem value="fertilizer">{t('fertilizers')}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Product Name</Label>
              <Select value={formData.product} onValueChange={(v) => setFormData({...formData, product: v})}>
                <SelectTrigger>
                  <SelectValue placeholder="Select product" />
                </SelectTrigger>
                <SelectContent>
                  {(formData.type === 'pesticide' ? pesticides : fertilizers).map(item => (
                    <SelectItem key={item} value={item}>{item}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>{t('crop')}</Label>
              <Input
                value={formData.crop}
                onChange={(e) => setFormData({...formData, crop: e.target.value})}
                placeholder="e.g., Rice, Cotton"
              />
            </div>

            <div className="space-y-2">
              <Label>{t('acres')}</Label>
              <Input
                type="number"
                value={formData.acres}
                onChange={(e) => setFormData({...formData, acres: e.target.value})}
                placeholder="e.g., 5"
              />
            </div>

            <Button 
              onClick={calculate} 
              disabled={!formData.product || !formData.acres || !formData.crop || isCalculating}
              className="w-full bg-purple-600 hover:bg-purple-700"
            >
              {isCalculating ? 'Calculating...' : t('calculate')}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-4"
        >
          {/* Main Dosage Result */}
          <Card className="overflow-hidden border-purple-200">
            <div className="p-6 bg-gradient-to-br from-purple-50 to-indigo-50">
              <h3 className="text-lg font-bold text-purple-800 mb-4">{formData.product} - {formData.acres} {t('acres')}</h3>
              
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div className="p-4 bg-white rounded-lg shadow-sm">
                  <div className="flex items-center gap-2 mb-2">
                    <FlaskConical className="h-5 w-5 text-purple-600" />
                    <span className="text-sm text-gray-600">{t('dosage')}</span>
                  </div>
                  <p className="text-xl font-bold text-purple-800">{result.total_dosage}</p>
                  <p className="text-xs text-gray-500">{result.dosage_per_acre}/acre</p>
                </div>
                
                <div className="p-4 bg-white rounded-lg shadow-sm">
                  <div className="flex items-center gap-2 mb-2">
                    <Droplets className="h-5 w-5 text-blue-600" />
                    <span className="text-sm text-gray-600">{t('waterRequired')}</span>
                  </div>
                  <p className="text-xl font-bold text-blue-800">{result.total_water}</p>
                  <p className="text-xs text-gray-500">{result.water_per_acre}/acre</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 bg-white/70 rounded-lg">
                  <p className="text-xs text-gray-500">{t('mixingRatio')}</p>
                  <p className="font-bold text-gray-800">{result.mixing_ratio}</p>
                </div>
                <div className="p-3 bg-white/70 rounded-lg">
                  <p className="text-xs text-gray-500">{t('frequency')}</p>
                  <p className="font-bold text-gray-800">{result.frequency}</p>
                </div>
              </div>
            </div>

            <CardContent className="p-4">
              <div className="grid grid-cols-2 gap-3 mb-4">
                <div className="p-3 bg-green-50 rounded-lg">
                  <div className="flex items-center gap-2">
                    <Timer className="h-4 w-4 text-green-600" />
                    <span className="text-xs text-green-600">Best Time</span>
                  </div>
                  <p className="font-medium text-gray-800 mt-1">{result.best_time}</p>
                </div>
                <div className="p-3 bg-amber-50 rounded-lg">
                  <div className="flex items-center gap-2">
                    <Timer className="h-4 w-4 text-amber-600" />
                    <span className="text-xs text-amber-600">Waiting Period</span>
                  </div>
                  <p className="font-medium text-gray-800 mt-1">{result.waiting_period}</p>
                </div>
              </div>

              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <p className="text-sm text-gray-700 flex-1">{result.summary}</p>
                <VoiceAssistant text={result.summary} autoSpeak={true} />
              </div>
            </CardContent>
          </Card>

          {/* Safety Precautions */}
          {result.safety_precautions && result.safety_precautions.length > 0 && (
            <Card className="border-red-200">
              <CardHeader className="pb-2">
                <CardTitle className="text-lg flex items-center gap-2 text-red-700">
                  <AlertTriangle className="h-5 w-5" />
                  Safety Precautions
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {result.safety_precautions.map((precaution, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-sm text-gray-700">
                      <span className="flex-shrink-0 w-6 h-6 rounded-full bg-red-100 text-red-600 flex items-center justify-center text-xs font-medium">
                        !
                      </span>
                      {precaution}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          <Button onClick={() => setResult(null)} variant="outline" className="w-full">
            Calculate Another Dosage
          </Button>
        </motion.div>
      )}
    </div>
  );
}
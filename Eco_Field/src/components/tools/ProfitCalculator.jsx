import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Calculator, TrendingUp, TrendingDown, Target, ArrowRight, CheckCircle, XCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { base44 } from '@/api/base44Client';
import VoiceAssistant from '../common/VoiceAssistant';
import { useLanguage } from '../common/LanguageContext';

const crops = [
  'Rice', 'Wheat', 'Cotton', 'Sugarcane', 'Maize', 'Soybean', 'Groundnut', 
  'Mustard', 'Potato', 'Onion', 'Tomato', 'Chilli', 'Turmeric', 'Ginger','sunflower','marigold','coriander','jowar','bajra'
];

export default function ProfitCalculator() {
  const [formData, setFormData] = useState({
    crop: '',
    acres: '',
    inputCost: '',
    marketPrice: ''
  });
  const [result, setResult] = useState(null);
  const [isCalculating, setIsCalculating] = useState(false);
  const { t, language } = useLanguage();

  const calculate = async () => {
    setIsCalculating(true);
    
    try {
      const analysisResult = await base44.integrations.Core.InvokeLLM({
        prompt: `Calculate profit/loss for farming:
Crop: ${formData.crop}
Land: ${formData.acres} acres
Input Cost: ₹${formData.inputCost}
Expected Market Price: ₹${formData.marketPrice}/quintal

Provide detailed analysis including:
1. Expected yield based on average for this crop
2. Total expected revenue
3. Net profit or loss
4. Break-even point (yield needed to cover costs)
5. Comparison: profit if farmer follows best practices vs ignores recommendations
6. Risk assessment

Respond in ${language === 'en' ? 'English' : language} language.`,
        response_json_schema: {
          type: "object",
          properties: {
            expected_yield_quintals: { type: "number" },
            total_revenue: { type: "number" },
            net_profit: { type: "number" },
            is_profitable: { type: "boolean" },
            break_even_yield: { type: "number" },
            profit_margin_percent: { type: "number" },
            with_best_practices: {
              type: "object",
              properties: {
                yield: { type: "number" },
                revenue: { type: "number" },
                profit: { type: "number" }
              }
            },
            without_best_practices: {
              type: "object",
              properties: {
                yield: { type: "number" },
                revenue: { type: "number" },
                profit: { type: "number" }
              }
            },
            risk_level: { type: "string", enum: ["low", "medium", "high"] },
            recommendations: {
              type: "array",
              items: { type: "string" }
            },
            summary: { type: "string" }
          }
        }
      });

      setResult(analysisResult);

      // Save calculation
      await base44.entities.ProfitCalculation.create({
        crop_name: formData.crop,
        acres: parseFloat(formData.acres),
        input_cost: parseFloat(formData.inputCost),
        market_price: parseFloat(formData.marketPrice),
        expected_yield: analysisResult.expected_yield_quintals,
        expected_profit: analysisResult.net_profit,
        break_even_point: analysisResult.break_even_yield,
        with_action_profit: analysisResult.with_best_practices?.profit,
        without_action_profit: analysisResult.without_best_practices?.profit,
        risk_level: analysisResult.risk_level
      });
    } catch (e) {
      console.error('Calculation error:', e);
    }
    setIsCalculating(false);
  };

  const formatCurrency = (num) => {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(num);
  };

  return (
    <div className="space-y-6">
      {!result ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calculator className="h-5 w-5 text-green-600" />
              {t('profitCalculator')}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>{t('crop')}</Label>
              <Select value={formData.crop} onValueChange={(v) => setFormData({...formData, crop: v})}>
                <SelectTrigger>
                  <SelectValue placeholder="Select crop" />
                </SelectTrigger>
                <SelectContent>
                  {crops.map(crop => (
                    <SelectItem key={crop} value={crop}>{crop}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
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

            <div className="space-y-2">
              <Label>{t('inputCost')} (₹)</Label>
              <Input
                type="number"
                value={formData.inputCost}
                onChange={(e) => setFormData({...formData, inputCost: e.target.value})}
                placeholder="e.g., 50000"
              />
            </div>

            <div className="space-y-2">
              <Label>{t('marketPrice')} (₹/quintal)</Label>
              <Input
                type="number"
                value={formData.marketPrice}
                onChange={(e) => setFormData({...formData, marketPrice: e.target.value})}
                placeholder="e.g., 2000"
              />
            </div>

            <Button 
              onClick={calculate} 
              disabled={!formData.crop || !formData.acres || !formData.inputCost || !formData.marketPrice || isCalculating}
              className="w-full bg-green-600 hover:bg-green-700"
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
          {/* Main Result */}
          <Card className={`overflow-hidden ${result.is_profitable ? 'border-green-300' : 'border-red-300'}`}>
            <div className={`p-6 ${result.is_profitable ? 'bg-gradient-to-br from-green-50 to-emerald-50' : 'bg-gradient-to-br from-red-50 to-orange-50'}`}>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="text-sm text-gray-600">{t('expectedProfit')}</p>
                  <h2 className={`text-3xl font-bold ${result.is_profitable ? 'text-green-700' : 'text-red-700'}`}>
                    {formatCurrency(Math.abs(result.net_profit))}
                  </h2>
                  <p className={`text-sm ${result.is_profitable ? 'text-green-600' : 'text-red-600'}`}>
                    {result.is_profitable ? 'Profit' : 'Loss'}
                  </p>
                </div>
                <div className={`p-4 rounded-full ${result.is_profitable ? 'bg-green-100' : 'bg-red-100'}`}>
                  {result.is_profitable ? (
                    <TrendingUp className="h-8 w-8 text-green-600" />
                  ) : (
                    <TrendingDown className="h-8 w-8 text-red-600" />
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 bg-white/50 rounded-lg">
                  <p className="text-xs text-gray-500">{t('expectedYield')}</p>
                  <p className="text-lg font-bold text-gray-800">{result.expected_yield_quintals} qtl</p>
                </div>
                <div className="p-3 bg-white/50 rounded-lg">
                  <p className="text-xs text-gray-500">{t('breakEven')}</p>
                  <p className="text-lg font-bold text-gray-800">{result.break_even_yield} qtl</p>
                </div>
              </div>
            </div>

            <CardContent className="p-4">
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <p className="text-sm text-gray-700 flex-1">{result.summary}</p>
                <VoiceAssistant text={result.summary} autoSpeak={true} />
              </div>
            </CardContent>
          </Card>

          {/* Action vs No Action Comparison */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">Action vs No-Action Comparison</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4">
                {/* With Best Practices */}
                <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                  <div className="flex items-center gap-2 mb-3">
                    <CheckCircle className="h-5 w-5 text-green-600" />
                    <span className="font-medium text-green-700">{t('withAction')}</span>
                  </div>
                  <div className="space-y-2">
                    <div>
                      <p className="text-xs text-green-600">Yield</p>
                      <p className="font-bold text-green-800">{result.with_best_practices?.yield} qtl</p>
                    </div>
                    <div>
                      <p className="text-xs text-green-600">Profit</p>
                      <p className="font-bold text-green-800">{formatCurrency(result.with_best_practices?.profit || 0)}</p>
                    </div>
                  </div>
                </div>

                {/* Without Best Practices */}
                <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                  <div className="flex items-center gap-2 mb-3">
                    <XCircle className="h-5 w-5 text-red-600" />
                    <span className="font-medium text-red-700">{t('withoutAction')}</span>
                  </div>
                  <div className="space-y-2">
                    <div>
                      <p className="text-xs text-red-600">Yield</p>
                      <p className="font-bold text-red-800">{result.without_best_practices?.yield} qtl</p>
                    </div>
                    <div>
                      <p className="text-xs text-red-600">Profit</p>
                      <p className="font-bold text-red-800">{formatCurrency(result.without_best_practices?.profit || 0)}</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <div className="flex items-center gap-2">
                  <Target className="h-5 w-5 text-blue-600" />
                  <span className="font-medium text-blue-700">Potential Gain</span>
                </div>
                <p className="text-2xl font-bold text-blue-800 mt-1">
                  {formatCurrency((result.with_best_practices?.profit || 0) - (result.without_best_practices?.profit || 0))}
                </p>
                <p className="text-sm text-blue-600">Extra profit by following recommendations</p>
              </div>
            </CardContent>
          </Card>

          {/* Recommendations */}
          {result.recommendations && result.recommendations.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-lg">{t('recommendations')}</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {result.recommendations.map((rec, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-sm text-gray-700">
                      <ArrowRight className="h-4 w-4 text-green-500 flex-shrink-0 mt-0.5" />
                      {rec}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          <Button onClick={() => setResult(null)} variant="outline" className="w-full">
            Calculate Again
          </Button>
        </motion.div>
      )}
    </div>
  );
}
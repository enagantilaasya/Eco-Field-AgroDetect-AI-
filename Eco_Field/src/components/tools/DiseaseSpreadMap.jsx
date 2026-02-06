import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MapPin, AlertTriangle, Shield, TrendingUp } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useLanguage } from '../common/LanguageContext';

export default function DiseaseSpreadMap({ diseaseName, severity, location }) {
  const [spreadPhase, setSpreadPhase] = useState(0);
  const { t } = useLanguage();

  useEffect(() => {
    const interval = setInterval(() => {
      setSpreadPhase(p => (p + 1) % 4);
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  const zones = [
    { label: 'Infected', color: 'bg-red-500', opacity: 'opacity-80' },
    { label: 'High Risk', color: 'bg-orange-400', opacity: 'opacity-60' },
    { label: 'Medium Risk', color: 'bg-yellow-400', opacity: 'opacity-40' },
    { label: 'Safe Zone', color: 'bg-green-400', opacity: 'opacity-30' }
  ];

  const containmentSteps = [
    'Isolate infected plants immediately',
    'Apply recommended fungicide/pesticide',
    'Remove and destroy severely infected parts',
    'Improve air circulation between plants',
    'Avoid overhead irrigation',
    'Monitor neighboring plants daily'
  ];

  return (
    <Card className="overflow-hidden">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2">
          <MapPin className="h-5 w-5 text-red-600" />
          {t('spreadMap')}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {/* Animated Map */}
        <div className="relative w-full h-64 bg-gradient-to-br from-green-100 to-green-200 rounded-xl overflow-hidden mb-4">
          {/* Grid pattern */}
          <div className="absolute inset-0" style={{
            backgroundImage: 'radial-gradient(circle, #9ca3af 1px, transparent 1px)',
            backgroundSize: '20px 20px'
          }} />

          {/* Spread animation circles */}
          <AnimatePresence>
            {[...Array(4)].map((_, idx) => (
              <motion.div
                key={idx}
                className="absolute left-1/2 top-1/2 rounded-full"
                initial={{ scale: 0, opacity: 0 }}
                animate={{
                  scale: spreadPhase >= idx ? [0, 1 + idx * 0.5] : 0,
                  opacity: spreadPhase >= idx ? [0.8, 0.3] : 0
                }}
                transition={{
                  duration: 1.5,
                  ease: "easeOut",
                  repeat: Infinity,
                  repeatDelay: 1
                }}
                style={{
                  width: `${60 + idx * 40}px`,
                  height: `${60 + idx * 40}px`,
                  marginLeft: `-${30 + idx * 20}px`,
                  marginTop: `-${30 + idx * 20}px`,
                  backgroundColor: zones[idx].color.replace('bg-', '').includes('red') ? '#ef4444' :
                                   zones[idx].color.replace('bg-', '').includes('orange') ? '#fb923c' :
                                   zones[idx].color.replace('bg-', '').includes('yellow') ? '#facc15' : '#4ade80'
                }}
              />
            ))}
          </AnimatePresence>

          {/* Center point - infection source */}
          <motion.div
            className="absolute left-1/2 top-1/2 w-8 h-8 bg-red-600 rounded-full shadow-lg transform -translate-x-1/2 -translate-y-1/2 flex items-center justify-center"
            animate={{ scale: [1, 1.2, 1] }}
            transition={{ duration: 1, repeat: Infinity }}
          >
            <AlertTriangle className="h-4 w-4 text-white" />
          </motion.div>

          {/* Location label */}
          <div className="absolute bottom-4 left-4 bg-white/90 px-3 py-1.5 rounded-lg shadow-sm">
            <div className="flex items-center gap-1 text-sm">
              <MapPin className="h-4 w-4 text-gray-600" />
              <span className="font-medium">{location || 'Your Farm'}</span>
            </div>
          </div>
        </div>

        {/* Legend */}
        <div className="grid grid-cols-4 gap-2 mb-4">
          {zones.map((zone, idx) => (
            <div key={idx} className="flex items-center gap-1.5">
              <div className={`w-4 h-4 rounded-full ${zone.color}`} />
              <span className="text-xs text-gray-600">{zone.label}</span>
            </div>
          ))}
        </div>

        {/* Disease Info */}
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg mb-4">
          <div className="flex items-center gap-2 mb-2">
            <AlertTriangle className="h-5 w-5 text-red-600" />
            <span className="font-bold text-red-700">{diseaseName || 'Disease Detected'}</span>
          </div>
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-red-500" />
            <span className="text-sm text-red-600">Spreading {severity === 'high' ? 'rapidly' : severity === 'medium' ? 'moderately' : 'slowly'}</span>
          </div>
        </div>

        {/* Containment Steps */}
        <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
          <div className="flex items-center gap-2 mb-3">
            <Shield className="h-5 w-5 text-green-600" />
            <span className="font-bold text-green-700">{t('containment')}</span>
          </div>
          <ul className="space-y-2">
            {containmentSteps.map((step, idx) => (
              <motion.li
                key={idx}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.1 }}
                className="flex items-start gap-2 text-sm text-gray-700"
              >
                <span className="flex-shrink-0 w-5 h-5 rounded-full bg-green-100 text-green-600 flex items-center justify-center text-xs font-bold">
                  {idx + 1}
                </span>
                {step}
              </motion.li>
            ))}
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}
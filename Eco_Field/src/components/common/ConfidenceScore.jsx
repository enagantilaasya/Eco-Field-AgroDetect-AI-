import React from 'react';
import { motion } from 'framer-motion';
import { useLanguage } from './LanguageContext';

export default function ConfidenceScore({ score, size = 'md' }) {
  const { t } = useLanguage();
  
  const getColor = () => {
    if (score >= 90) return { stroke: '#22c55e', bg: 'bg-green-50', text: 'text-green-600' };
    if (score >= 70) return { stroke: '#eab308', bg: 'bg-yellow-50', text: 'text-yellow-600' };
    if (score >= 50) return { stroke: '#f97316', bg: 'bg-orange-50', text: 'text-orange-600' };
    return { stroke: '#ef4444', bg: 'bg-red-50', text: 'text-red-600' };
  };

  const colors = getColor();
  
  const sizes = {
    sm: { width: 60, stroke: 4, text: 'text-sm' },
    md: { width: 80, stroke: 5, text: 'text-lg' },
    lg: { width: 120, stroke: 6, text: 'text-2xl' }
  };

  const { width, stroke, text } = sizes[size];
  const radius = (width - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = ((100 - score) / 100) * circumference;

  return (
    <div className={`relative inline-flex flex-col items-center p-3 rounded-xl ${colors.bg}`}>
      <svg width={width} height={width} className="transform -rotate-90">
        <circle
          cx={width / 2}
          cy={width / 2}
          r={radius}
          fill="none"
          stroke="#e5e7eb"
          strokeWidth={stroke}
        />
        <motion.circle
          cx={width / 2}
          cy={width / 2}
          r={radius}
          fill="none"
          stroke={colors.stroke}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: progress }}
          transition={{ duration: 1.5, ease: "easeOut" }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className={`font-bold ${text} ${colors.text}`}>{score}%</span>
      </div>
      <p className={`mt-2 text-xs font-medium ${colors.text}`}>{t('confidence')}</p>
    </div>
  );
}
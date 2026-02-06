import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import { 
  ArrowLeft, Bell, AlertTriangle, Bug, Cloud, TrendingUp, 
  MapPin, Shield, ChevronRight, RefreshCw, WifiOff 
} from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { base44 } from '@/api/base44Client';
import { createPageUrl } from '@/utils';
import SeverityBadge from '../components/common/SeverityBadge';
import VoiceAssistant from '../components/common/VoiceAssistant';
import { useLanguage } from '../components/common/LanguageContext';
import { format } from 'date-fns';
import { isOnline, getCachedData, cacheForOffline } from '../components/common/OfflineStorage';

export default function Alerts() {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedAlert, setSelectedAlert] = useState(null);
  const { t, language } = useLanguage();

  useEffect(() => {
    loadAlerts();
  }, []);

  const loadAlerts = async () => {
    setLoading(true);
    
    // If offline, try cached data
    if (!isOnline()) {
      const cached = await getCachedData('alerts');
      if (cached.length > 0) {
        setAlerts(cached);
        setLoading(false);
        return;
      }
    }
    
    try {
      // Try to load from database first
      let data = await base44.entities.CommunityAlert.list('-created_date', 20);
      
      // If no alerts, generate some based on location
      if (data.length === 0 && isOnline()) {
        const generated = await generateLocalAlerts();
        data = generated;
      }
      
      // Cache for offline
      await cacheForOffline('alerts', data);
      setAlerts(data);
    } catch (e) {
      console.error('Load error:', e);
      // Try cached on error
      const cached = await getCachedData('alerts');
      setAlerts(cached);
    }
    setLoading(false);
  };

  const generateLocalAlerts = async () => {
    try {
      const result = await base44.integrations.Core.InvokeLLM({
        prompt: `Generate 3-5 realistic agricultural alerts for farmers in India. Include:
- Disease outbreaks
- Pest warnings
- Weather alerts
- Market updates

Make them relevant to current season and common crops.
Respond in ${language === 'en' ? 'English' : language} language.`,
        response_json_schema: {
          type: "object",
          properties: {
            alerts: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  alert_type: { type: "string", enum: ["disease_outbreak", "pest_warning", "weather_alert", "market_update"] },
                  title: { type: "string" },
                  description: { type: "string" },
                  severity: { type: "string", enum: ["info", "warning", "critical"] },
                  affected_area: { type: "string" },
                  affected_crops: { type: "array", items: { type: "string" } },
                  prevention_steps: { type: "array", items: { type: "string" } }
                }
              }
            }
          }
        }
      });

      // Save generated alerts
      const savedAlerts = [];
      for (const alert of result.alerts || []) {
        const saved = await base44.entities.CommunityAlert.create({
          ...alert,
          is_active: true
        });
        savedAlerts.push(saved);
      }
      return savedAlerts;
    } catch (e) {
      console.error('Generate alerts error:', e);
      return [];
    }
  };

  const getAlertIcon = (type) => {
    switch (type) {
      case 'disease_outbreak': return <AlertTriangle className="h-5 w-5 text-red-500" />;
      case 'pest_warning': return <Bug className="h-5 w-5 text-orange-500" />;
      case 'weather_alert': return <Cloud className="h-5 w-5 text-blue-500" />;
      case 'market_update': return <TrendingUp className="h-5 w-5 text-green-500" />;
      default: return <Bell className="h-5 w-5 text-gray-500" />;
    }
  };

  const getAlertColor = (severity) => {
    switch (severity) {
      case 'critical': return 'border-l-red-500 bg-red-50';
      case 'warning': return 'border-l-orange-500 bg-orange-50';
      default: return 'border-l-blue-500 bg-blue-50';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-emerald-50 to-teal-50">
      <div className="p-4 md:p-6 max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between"
        >
          <div className="flex items-center gap-4">
            <Link to={createPageUrl('Home')}>
              <Button variant="ghost" size="icon">
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </Link>
            <h1 className="text-2xl font-bold text-gray-800">{t('communityAlerts')}</h1>
          </div>
          <Button variant="outline" size="icon" onClick={loadAlerts}>
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </Button>
        </motion.div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600" />
          </div>
        ) : (
          <AnimatePresence mode="wait">
            {selectedAlert ? (
              <motion.div
                key="detail"
                initial={{ opacity: 0, x: 50 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -50 }}
                className="space-y-4"
              >
                <Button variant="ghost" onClick={() => setSelectedAlert(null)}>
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back to Alerts
                </Button>

                <Card className={`border-l-4 ${getAlertColor(selectedAlert.severity)}`}>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        {getAlertIcon(selectedAlert.alert_type)}
                        <div>
                          <CardTitle className="text-lg">{selectedAlert.title}</CardTitle>
                          <div className="flex items-center gap-2 mt-1">
                            <MapPin className="h-3 w-3 text-gray-500" />
                            <span className="text-sm text-gray-500">{selectedAlert.affected_area}</span>
                          </div>
                        </div>
                      </div>
                      <SeverityBadge severity={selectedAlert.severity === 'critical' ? 'critical' : selectedAlert.severity === 'warning' ? 'high' : 'low'} />
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between p-3 bg-white/50 rounded-lg">
                      <p className="text-gray-700">{selectedAlert.description}</p>
                      <VoiceAssistant text={selectedAlert.description} autoSpeak={true} />
                    </div>

                    {selectedAlert.affected_crops && selectedAlert.affected_crops.length > 0 && (
                      <div>
                        <p className="text-sm font-medium text-gray-700 mb-2">Affected Crops</p>
                        <div className="flex flex-wrap gap-2">
                          {selectedAlert.affected_crops.map((crop, idx) => (
                            <span key={idx} className="px-3 py-1 bg-white rounded-full text-sm text-gray-700">
                              {crop}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {selectedAlert.prevention_steps && selectedAlert.prevention_steps.length > 0 && (
                      <Card className="border-green-200 bg-green-50">
                        <CardHeader className="pb-2">
                          <CardTitle className="text-base flex items-center gap-2 text-green-700">
                            <Shield className="h-5 w-5" />
                            {t('prevention')}
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <ul className="space-y-2">
                            {selectedAlert.prevention_steps.map((step, idx) => (
                              <li key={idx} className="flex items-start gap-2 text-sm text-gray-700">
                                <span className="flex-shrink-0 w-5 h-5 rounded-full bg-green-100 text-green-600 flex items-center justify-center text-xs font-bold">
                                  {idx + 1}
                                </span>
                                {step}
                              </li>
                            ))}
                          </ul>
                        </CardContent>
                      </Card>
                    )}
                  </CardContent>
                </Card>
              </motion.div>
            ) : (
              <motion.div
                key="list"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-3"
              >
                {alerts.length === 0 ? (
                  <div className="text-center py-12">
                    <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Bell className="h-8 w-8 text-green-600" />
                    </div>
                    <p className="text-gray-500">No active alerts in your area</p>
                    <p className="text-sm text-gray-400 mt-1">Check back later for updates</p>
                  </div>
                ) : (
                  alerts.map((alert, idx) => (
                    <motion.div
                      key={alert.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.05 }}
                    >
                      <Card 
                        className={`border-l-4 ${getAlertColor(alert.severity)} cursor-pointer hover:shadow-md transition-shadow`}
                        onClick={() => setSelectedAlert(alert)}
                      >
                        <CardContent className="p-4">
                          <div className="flex items-center gap-4">
                            <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                              alert.severity === 'critical' ? 'bg-red-100' :
                              alert.severity === 'warning' ? 'bg-orange-100' : 'bg-blue-100'
                            }`}>
                              {getAlertIcon(alert.alert_type)}
                            </div>
                            <div className="flex-1">
                              <div className="flex items-center justify-between">
                                <h3 className="font-medium text-gray-800">{alert.title}</h3>
                                <ChevronRight className="h-4 w-4 text-gray-400" />
                              </div>
                              <div className="flex items-center gap-2 mt-1">
                                <MapPin className="h-3 w-3 text-gray-400" />
                                <span className="text-sm text-gray-500">{alert.affected_area}</span>
                              </div>
                              {alert.report_count && (
                                <span className="text-xs text-red-500 mt-1 block">
                                  {alert.report_count} reports in your area
                                </span>
                              )}
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  ))
                )}
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}
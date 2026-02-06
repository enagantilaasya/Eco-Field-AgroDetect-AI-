import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import { 
  ArrowLeft, Leaf, Mountain, Wheat, Sprout, Calendar, 
  Trash2, Eye, Filter, Search 
} from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { base44 } from '@/api/base44Client';
import { createPageUrl } from '@/utils';
import SeverityBadge from '../components/common/SeverityBadge';
import { useLanguage } from '../components/common/LanguageContext';
import { format } from 'date-fns';
import { isOnline, getCachedData, cacheForOffline } from '../components/common/OfflineStorage';

export default function History() {
  const [scans, setScans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const { t } = useLanguage();

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    // If offline, use cached data
    if (!isOnline()) {
      const cached = await getCachedData('scansHistory');
      setScans(cached);
      setLoading(false);
      return;
    }
    
    try {
      const data = await base44.entities.Scan.list('-created_date', 50);
      setScans(data);
      // Cache for offline
      await cacheForOffline('scansHistory', data);
    } catch (e) {
      console.error('Load error:', e);
      // Try cached on error
      const cached = await getCachedData('scansHistory');
      setScans(cached);
    }
    setLoading(false);
  };

  const deleteScan = async (id) => {
    try {
      await base44.entities.Scan.delete(id);
      setScans(scans.filter(s => s.id !== id));
    } catch (e) {
      console.error('Delete error:', e);
    }
  };

  const getScanIcon = (type) => {
    switch (type) {
      case 'disease': return <Leaf className="h-5 w-5 text-red-500" />;
      case 'soil': return <Mountain className="h-5 w-5 text-amber-500" />;
      case 'seed': return <Wheat className="h-5 w-5 text-yellow-500" />;
      case 'growth': return <Sprout className="h-5 w-5 text-green-500" />;
      default: return <Leaf className="h-5 w-5 text-gray-500" />;
    }
  };

  const filteredScans = scans.filter(scan => {
    if (filter !== 'all' && scan.scan_type !== filter) return false;
    if (searchTerm) {
      const search = searchTerm.toLowerCase();
      return (
        scan.plant_type?.toLowerCase().includes(search) ||
        scan.disease_name?.toLowerCase().includes(search) ||
        scan.soil_type?.toLowerCase().includes(search)
      );
    }
    return true;
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-emerald-50 to-teal-50">
      <div className="p-4 md:p-6 max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-4"
        >
          <Link to={createPageUrl('Home')}>
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <h1 className="text-2xl font-bold text-gray-800">{t('history')}</h1>
        </motion.div>

        {/* Filters */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col sm:flex-row gap-3"
        >
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search scans..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 bg-white/80"
            />
          </div>
          <Select value={filter} onValueChange={setFilter}>
            <SelectTrigger className="w-full sm:w-40 bg-white/80">
              <Filter className="h-4 w-4 mr-2" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Scans</SelectItem>
              <SelectItem value="disease">{t('diseaseDetection')}</SelectItem>
              <SelectItem value="soil">{t('soilAnalysis')}</SelectItem>
              <SelectItem value="seed">{t('seedQuality')}</SelectItem>
              <SelectItem value="growth">{t('growthStage')}</SelectItem>
            </SelectContent>
          </Select>
        </motion.div>

        {/* Scans List */}
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600" />
          </div>
        ) : filteredScans.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-12"
          >
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Calendar className="h-8 w-8 text-gray-400" />
            </div>
            <p className="text-gray-500">{t('noData')}</p>
            <Link to={createPageUrl('Scan')}>
              <Button className="mt-4 bg-green-600 hover:bg-green-700">
                Start Scanning
              </Button>
            </Link>
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-3"
          >
            <AnimatePresence>
              {filteredScans.map((scan, idx) => (
                <motion.div
                  key={scan.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -100 }}
                  transition={{ delay: idx * 0.05 }}
                >
                  <Card className="bg-white/80 backdrop-blur-sm overflow-hidden">
                    <CardContent className="p-0">
                      <div className="flex">
                        {scan.image_url && (
                          <img 
                            src={scan.image_url} 
                            alt="" 
                            className="w-24 h-24 object-cover"
                          />
                        )}
                        <div className="flex-1 p-4">
                          <div className="flex items-start justify-between">
                            <div className="flex items-center gap-2">
                              {getScanIcon(scan.scan_type)}
                              <span className="font-medium text-gray-800 capitalize">{scan.scan_type} Scan</span>
                            </div>
                            {scan.severity && <SeverityBadge severity={scan.severity} size="sm" />}
                          </div>
                          
                          <p className="text-sm text-gray-600 mt-1">
                            {scan.plant_type || scan.soil_type || scan.disease_name || 'Analysis Complete'}
                          </p>
                          
                          <div className="flex items-center justify-between mt-2">
                            <span className="text-xs text-gray-400">
                              {scan.created_date ? format(new Date(scan.created_date), 'MMM d, yyyy h:mm a') : ''}
                            </span>
                            <div className="flex gap-2">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-red-500 hover:text-red-700 hover:bg-red-50"
                                onClick={() => deleteScan(scan.id)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>

                          {scan.confidence_score && (
                            <div className="mt-2 flex items-center gap-2">
                              <span className="text-xs text-gray-500">{t('confidence')}:</span>
                              <span className={`text-xs font-bold ${
                                scan.confidence_score >= 80 ? 'text-green-600' : 
                                scan.confidence_score >= 60 ? 'text-yellow-600' : 'text-red-600'
                              }`}>
                                {scan.confidence_score}%
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </div>
    </div>
  );
}
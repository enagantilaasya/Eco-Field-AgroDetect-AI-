import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { 
  ArrowLeft, User, Calendar, Clock, Phone, MessageSquare,
  CheckCircle, MapPin, FileText, Send
} from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { base44 } from '@/api/base44Client';
import { createPageUrl } from '@/utils';
import { useLanguage } from '../components/common/LanguageContext';

const specialists = [
  { type: 'agronomist', name: 'Dr. Rajesh Kumar', expertise: 'Crop Management', rating: 4.8, image: 'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=100&h=100&fit=crop' },
  { type: 'plant_pathologist', name: 'Dr. Priya Sharma', expertise: 'Plant Diseases', rating: 4.9, image: 'https://images.unsplash.com/photo-1594824476967-48c8b964273f?w=100&h=100&fit=crop' },
  { type: 'soil_expert', name: 'Dr. Amit Patel', expertise: 'Soil Health', rating: 4.7, image: 'https://images.unsplash.com/photo-1537368910025-700350fe46c7?w=100&h=100&fit=crop' },
  { type: 'pest_specialist', name: 'Dr. Sunita Reddy', expertise: 'Pest Control', rating: 4.8, image: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=100&h=100&fit=crop' },
];

export default function Consultation() {
  const [step, setStep] = useState(1);
  const [selectedSpecialist, setSelectedSpecialist] = useState(null);
  const [formData, setFormData] = useState({
    issue: '',
    location: '',
    preferred_date: '',
    preferred_time: ''
  });
  const [consultations, setConsultations] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { t } = useLanguage();

  useEffect(() => {
    loadConsultations();
  }, []);

  const loadConsultations = async () => {
    try {
      const data = await base44.entities.Consultation.list('-created_date', 10);
      setConsultations(data);
    } catch (e) {
      console.error('Load error:', e);
    }
  };

  const submitConsultation = async () => {
    setIsSubmitting(true);
    try {
      await base44.entities.Consultation.create({
        specialist_name: selectedSpecialist.name,
        specialist_type: selectedSpecialist.type,
        status: 'pending',
        farmer_issue: formData.issue,
        location: formData.location,
        scheduled_date: formData.preferred_date ? `${formData.preferred_date}T${formData.preferred_time || '10:00'}:00` : null
      });
      setStep(4);
      loadConsultations();
    } catch (e) {
      console.error('Submit error:', e);
    }
    setIsSubmitting(false);
  };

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
          <h1 className="text-2xl font-bold text-gray-800">{t('specialistConsultation')}</h1>
        </motion.div>

        {/* Progress Steps */}
        <div className="flex items-center justify-center gap-2">
          {[1, 2, 3].map((s) => (
            <React.Fragment key={s}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                step >= s ? 'bg-green-600 text-white' : 'bg-gray-200 text-gray-500'
              }`}>
                {step > s ? <CheckCircle className="h-5 w-5" /> : s}
              </div>
              {s < 3 && <div className={`w-12 h-1 ${step > s ? 'bg-green-600' : 'bg-gray-200'}`} />}
            </React.Fragment>
          ))}
        </div>

        {/* Step Content */}
        <motion.div
          key={step}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
        >
          {step === 1 && (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold text-gray-800">Select a Specialist</h2>
              <div className="grid gap-4">
                {specialists.map((specialist) => (
                  <Card 
                    key={specialist.type}
                    className={`cursor-pointer transition-all ${
                      selectedSpecialist?.type === specialist.type 
                        ? 'ring-2 ring-green-500 bg-green-50' 
                        : 'hover:shadow-md'
                    }`}
                    onClick={() => setSelectedSpecialist(specialist)}
                  >
                    <CardContent className="p-4 flex items-center gap-4">
                      <img 
                        src={specialist.image} 
                        alt={specialist.name}
                        className="w-16 h-16 rounded-full object-cover"
                      />
                      <div className="flex-1">
                        <h3 className="font-medium text-gray-800">{specialist.name}</h3>
                        <p className="text-sm text-gray-500">{specialist.expertise}</p>
                        <div className="flex items-center gap-1 mt-1">
                          <span className="text-yellow-500">★</span>
                          <span className="text-sm font-medium">{specialist.rating}</span>
                        </div>
                      </div>
                      {selectedSpecialist?.type === specialist.type && (
                        <CheckCircle className="h-6 w-6 text-green-600" />
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
              <Button 
                className="w-full bg-green-600 hover:bg-green-700"
                disabled={!selectedSpecialist}
                onClick={() => setStep(2)}
              >
                Continue
              </Button>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold text-gray-800">Describe Your Issue</h2>
              <Card>
                <CardContent className="p-4 space-y-4">
                  <div className="space-y-2">
                    <Label>What issue are you facing?</Label>
                    <Textarea
                      placeholder="Describe your farming issue in detail..."
                      value={formData.issue}
                      onChange={(e) => setFormData({...formData, issue: e.target.value})}
                      className="h-32"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Farm Location</Label>
                    <div className="relative">
                      <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                      <Input
                        placeholder="Village, District, State"
                        value={formData.location}
                        onChange={(e) => setFormData({...formData, location: e.target.value})}
                        className="pl-10"
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
              <div className="flex gap-3">
                <Button variant="outline" onClick={() => setStep(1)} className="flex-1">
                  Back
                </Button>
                <Button 
                  className="flex-1 bg-green-600 hover:bg-green-700"
                  disabled={!formData.issue}
                  onClick={() => setStep(3)}
                >
                  Continue
                </Button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold text-gray-800">Schedule Consultation</h2>
              <Card>
                <CardContent className="p-4 space-y-4">
                  <div className="flex items-center gap-4 p-3 bg-gray-50 rounded-lg">
                    <img 
                      src={selectedSpecialist?.image} 
                      alt=""
                      className="w-12 h-12 rounded-full object-cover"
                    />
                    <div>
                      <p className="font-medium">{selectedSpecialist?.name}</p>
                      <p className="text-sm text-gray-500">{selectedSpecialist?.expertise}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Preferred Date</Label>
                      <div className="relative">
                        <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <Input
                          type="date"
                          value={formData.preferred_date}
                          onChange={(e) => setFormData({...formData, preferred_date: e.target.value})}
                          className="pl-10"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label>Preferred Time</Label>
                      <div className="relative">
                        <Clock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <Input
                          type="time"
                          value={formData.preferred_time}
                          onChange={(e) => setFormData({...formData, preferred_time: e.target.value})}
                          className="pl-10"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="p-3 bg-blue-50 rounded-lg text-sm text-blue-700">
                    <p>The specialist will contact you via phone or video call at your preferred time.</p>
                  </div>
                </CardContent>
              </Card>
              <div className="flex gap-3">
                <Button variant="outline" onClick={() => setStep(2)} className="flex-1">
                  Back
                </Button>
                <Button 
                  className="flex-1 bg-green-600 hover:bg-green-700"
                  onClick={submitConsultation}
                  disabled={isSubmitting}
                >
                  {isSubmitting ? 'Submitting...' : 'Book Consultation'}
                </Button>
              </div>
            </div>
          )}

          {step === 4 && (
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="text-center py-8"
            >
              <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <CheckCircle className="h-10 w-10 text-green-600" />
              </div>
              <h2 className="text-2xl font-bold text-gray-800 mb-2">Consultation Booked!</h2>
              <p className="text-gray-600 mb-6">
                {selectedSpecialist?.name} will contact you at your preferred time.
              </p>
              <Button onClick={() => { setStep(1); setSelectedSpecialist(null); setFormData({ issue: '', location: '', preferred_date: '', preferred_time: '' }); }}>
                Book Another Consultation
              </Button>
            </motion.div>
          )}
        </motion.div>

        {/* Previous Consultations */}
        {consultations.length > 0 && step !== 4 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <h2 className="text-lg font-semibold text-gray-800 mb-3">Previous Consultations</h2>
            <div className="space-y-3">
              {consultations.slice(0, 3).map((consultation) => (
                <Card key={consultation.id}>
                  <CardContent className="p-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                        consultation.status === 'completed' ? 'bg-green-100' :
                        consultation.status === 'scheduled' ? 'bg-blue-100' : 'bg-yellow-100'
                      }`}>
                        <User className={`h-5 w-5 ${
                          consultation.status === 'completed' ? 'text-green-600' :
                          consultation.status === 'scheduled' ? 'text-blue-600' : 'text-yellow-600'
                        }`} />
                      </div>
                      <div>
                        <p className="font-medium text-gray-800">{consultation.specialist_name}</p>
                        <p className="text-xs text-gray-500 capitalize">{consultation.specialist_type?.replace('_', ' ')}</p>
                      </div>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                      consultation.status === 'completed' ? 'bg-green-100 text-green-700' :
                      consultation.status === 'scheduled' ? 'bg-blue-100 text-blue-700' :
                      'bg-yellow-100 text-yellow-700'
                    }`}>
                      {t(consultation.status)}
                    </span>
                  </CardContent>
                </Card>
              ))}
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
import React, { useState, useEffect, useCallback } from 'react';
import { Volume2, VolumeX, Mic, MicOff } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { useLanguage } from './LanguageContext';

export default function VoiceAssistant({ text, autoSpeak = false, onVoiceInput }) {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const { language } = useLanguage();

  const langVoiceMap = {
    en: 'en-US',
    hi: 'hi-IN',
    ta: 'ta-IN',
    te: 'te-IN',
    kn: 'kn-IN',
    mr: 'mr-IN',
    bn: 'bn-IN',
    gu: 'gu-IN',
    pa: 'pa-IN'
  };

  const speak = useCallback((textToSpeak) => {
    if (!voiceEnabled || !textToSpeak || !('speechSynthesis' in window)) return;

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(textToSpeak);
    utterance.lang = langVoiceMap[language] || 'en-US';
    utterance.rate = 0.9;
    utterance.pitch = 1;
    
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    window.speechSynthesis.speak(utterance);
  }, [language, voiceEnabled]);

  useEffect(() => {
    if (autoSpeak && text && voiceEnabled) {
      speak(text);
    }
    return () => {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [text, autoSpeak, speak, voiceEnabled]);

  const stopSpeaking = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  };

  const startListening = () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      console.log('Speech recognition not supported');
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    
    recognition.lang = langVoiceMap[language] || 'en-US';
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onerror = () => setIsListening(false);
    
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      if (onVoiceInput) {
        onVoiceInput(transcript);
      }
    };

    recognition.start();
  };

  return (
    <div className="flex items-center gap-2">
      <Button
        variant="ghost"
        size="icon"
        onClick={() => {
          if (isSpeaking) {
            stopSpeaking();
          } else if (text) {
            speak(text);
          }
        }}
        className={`transition-all duration-300 ${isSpeaking ? 'text-green-500 animate-pulse' : 'text-gray-500'}`}
      >
        {isSpeaking ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
      </Button>
      
      {onVoiceInput && (
        <Button
          variant="ghost"
          size="icon"
          onClick={startListening}
          className={`transition-all duration-300 ${isListening ? 'text-red-500 animate-pulse' : 'text-gray-500'}`}
        >
          {isListening ? <Mic className="h-5 w-5" /> : <MicOff className="h-5 w-5" />}
        </Button>
      )}
      
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setVoiceEnabled(!voiceEnabled)}
        className="text-xs"
      >
        {voiceEnabled ? 'Voice On' : 'Voice Off'}
      </Button>
    </div>
  );
}
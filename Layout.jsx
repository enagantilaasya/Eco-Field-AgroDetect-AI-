import React from 'react';
import { LanguageProvider } from './components/common/LanguageContext';

export default function Layout({ children, currentPageName }) {
  return (
    <LanguageProvider>
      <div className="min-h-screen bg-gray-50">
        {children}
      </div>
    </LanguageProvider>
  );
}
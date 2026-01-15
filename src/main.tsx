import * as React from 'react';
import { createRoot } from 'react-dom/client'
import App from './App'
import './index.css'
import { registerSW } from 'virtual:pwa-register';
import { initUTMTracking, trackPageView } from './utils/analytics';

console.log('🚀 App starting...');

// Инициализация аналитики
initUTMTracking();
trackPageView();

// Register Service Worker for PWA
if ('serviceWorker' in navigator) {
  const updateSW = registerSW({
    onNeedRefresh() {
      if (confirm('Доступно обновление! Обновить сейчас?')) {
        updateSW(true);
      }
    },
    onOfflineReady() {
      console.log('✅ PWA ready to work offline');
    },
  });
}

try {
  const rootElement = document.getElementById("root");
  if (!rootElement) {
    throw new Error('Root element not found');
  }
  console.log('✅ Root element found');
  createRoot(rootElement).render(<App />);
  console.log('✅ App rendered');
} catch (error) {
  console.error('❌ App failed to start:', error);
  document.body.innerHTML = `
    <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 100vh; padding: 20px; background-color: #f5f5f5;">
      <h1 style="color: #e53e3e; margin-bottom: 16px;">Ошибка загрузки</h1>
      <p style="margin-bottom: 16px; text-align: center; max-width: 600px;">${error instanceof Error ? error.message : 'Неизвестная ошибка'}</p>
      <button onclick="localStorage.clear(); window.location.reload();" style="padding: 12px 24px; background-color: #3b82f6; color: white; border: none; border-radius: 8px; cursor: pointer; font-size: 16px;">
        Очистить кеш и перезагрузить
      </button>
    </div>
  `;
}
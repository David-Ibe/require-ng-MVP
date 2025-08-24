import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'

// Initialize React App First
const rootElement = document.getElementById("root");
if (!rootElement) {
  throw new Error("Failed to find the root element");
}

createRoot(rootElement).render(<App />);

// PWA Service Worker Registration (after React initialization)
if ('serviceWorker' in navigator) {
  window.addEventListener('load', async () => {
    try {
      const registration = await navigator.serviceWorker.register('/sw.js');
      console.log('Require.ng SW registered successfully:', registration.scope);
      
      // Check for updates
      registration.addEventListener('updatefound', () => {
        const newWorker = registration.installing;
        if (newWorker) {
          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              // New update available
              if (confirm('A new version of Require.ng is available. Update now?')) {
                window.location.reload();
              }
            }
          });
        }
      });

      // Enable background sync for offline transactions
      if ('sync' in window.ServiceWorkerRegistration.prototype) {
        (registration as ServiceWorkerRegistration & { sync: { register: (name: string) => Promise<void> } }).sync.register('sync-transactions');
      }

      // Enable periodic background sync for exchange rates
      if ('periodicSync' in window.ServiceWorkerRegistration.prototype) {
        const status = await navigator.permissions.query({ name: 'periodic-background-sync' as PermissionName });
        if (status.state === 'granted') {
          await (registration as ServiceWorkerRegistration & { periodicSync: { register: (name: string, options: { minInterval: number }) => Promise<void> } }).periodicSync.register('sync-exchange-rates', {
            minInterval: 60 * 60 * 1000, // 1 hour
          });
        }
      }

    } catch (error) {
      console.log('Require.ng SW registration failed:', error);
    }
  });
}

// Install prompt for PWA (after React initialization)
let deferredPrompt: any;
window.addEventListener('beforeinstallprompt', (e: any) => {
  console.log('PWA download prompt available');
  e.preventDefault();
  deferredPrompt = e;
  
  // Show custom install button or banner (only after DOM is ready)
  setTimeout(() => {
    const installBanner = document.createElement('div');
    installBanner.innerHTML = `
      <div style="
        position: fixed;
        bottom: 20px;
        left: 20px;
        right: 20px;
        background: linear-gradient(135deg, #003366, #2D8B7A);
        color: white;
        padding: 16px;
        border-radius: 12px;
        box-shadow: 0 4px 20px rgba(0,0,0,0.3);
        z-index: 1000;
        display: flex;
        align-items: center;
        justify-content: space-between;
        font-family: 'Inter', sans-serif;
      ">
        <div>
          <strong>📱 Download Require.ng App</strong><br>
          <small>Get faster access and offline features</small>
        </div>
        <button id="download-btn" style="
          background: #FF6B35;
          color: white;
          border: none;
          padding: 8px 16px;
          border-radius: 6px;
          font-weight: 600;
          cursor: pointer;
        ">Download</button>
        <button id="dismiss-btn" style="
          background: transparent;
          color: white;
          border: 1px solid rgba(255,255,255,0.3);
          padding: 8px 12px;
          border-radius: 6px;
          margin-left: 8px;
          cursor: pointer;
        ">×</button>
      </div>
    `;
    
    document.body.appendChild(installBanner);
    
    document.getElementById('download-btn')?.addEventListener('click', async () => {
      if (deferredPrompt) {
        deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        console.log(`PWA download prompt outcome: ${outcome}`);
        deferredPrompt = null;
        installBanner.remove();
      }
    });
    
    document.getElementById('dismiss-btn')?.addEventListener('click', () => {
      installBanner.remove();
    });
  }, 1000); // Delay to ensure React has mounted
});

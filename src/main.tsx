import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'

// Initialize React App First
const rootElement = document.getElementById("root");
if (!rootElement) {
  throw new Error("Failed to find the root element");
}

createRoot(rootElement).render(<App />);

// Development: Unregister any existing Service Workers to prevent conflicts with Vite
if (import.meta.env.DEV && 'serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations().then((registrations) => {
    for (const registration of registrations) {
      registration.unregister();
      console.log('Service Worker unregistered for development');
    }
  });
}

// PWA Service Worker Registration (only in production)
if ('serviceWorker' in navigator && import.meta.env.PROD) {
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

// Install prompt for PWA (only in production)
if (import.meta.env.PROD) {
  let deferredPrompt: any;
  window.addEventListener('beforeinstallprompt', (e: any) => {
    console.log('PWA download prompt available');
    e.preventDefault();
    deferredPrompt = e;
    
    // Show modern floating action button (only after DOM is ready)
    setTimeout(() => {
      const installButton = document.createElement('div');
      installButton.innerHTML = `
        <div id="pwa-install-button" style="
          position: fixed;
          bottom: 24px;
          right: 24px;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          width: 60px;
          height: 60px;
          border-radius: 50%;
          box-shadow: 0 8px 32px rgba(102, 126, 234, 0.4);
          z-index: 1000;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
          font-family: 'Inter', sans-serif;
          border: 2px solid rgba(255, 255, 255, 0.2);
          backdrop-filter: blur(10px);
        " title="Download Require.ng App">
          <div style="
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            text-align: center;
            font-size: 12px;
            font-weight: 600;
            line-height: 1.2;
          ">
            <div style="font-size: 16px; margin-bottom: 2px;">📱</div>
            <div style="font-size: 8px;">APP</div>
          </div>
        </div>
        
        <!-- Tooltip -->
        <div id="pwa-tooltip" style="
          position: fixed;
          bottom: 90px;
          right: 24px;
          background: rgba(0, 0, 0, 0.9);
          color: white;
          padding: 12px 16px;
          border-radius: 8px;
          font-size: 14px;
          font-weight: 500;
          z-index: 999;
          opacity: 0;
          transform: translateY(10px);
          transition: all 0.3s ease;
          pointer-events: none;
          white-space: nowrap;
          backdrop-filter: blur(10px);
          border: 1px solid rgba(255, 255, 255, 0.1);
        ">
          Download Require.ng App
          <div style="
            position: absolute;
            top: 100%;
            right: 20px;
            width: 0;
            height: 0;
            border-left: 6px solid transparent;
            border-right: 6px solid transparent;
            border-top: 6px solid rgba(0, 0, 0, 0.9);
          "></div>
        </div>
      `;
      
      document.body.appendChild(installButton);
      
      const button = document.getElementById('pwa-install-button');
      const tooltip = document.getElementById('pwa-tooltip');
      
      // Hover effects
      button?.addEventListener('mouseenter', () => {
        if (button && tooltip) {
          button.style.transform = 'scale(1.1)';
          button.style.boxShadow = '0 12px 40px rgba(102, 126, 234, 0.6)';
          tooltip.style.opacity = '1';
          tooltip.style.transform = 'translateY(0)';
        }
      });
      
      button?.addEventListener('mouseleave', () => {
        if (button && tooltip) {
          button.style.transform = 'scale(1)';
          button.style.boxShadow = '0 8px 32px rgba(102, 126, 234, 0.4)';
          tooltip.style.opacity = '0';
          tooltip.style.transform = 'translateY(10px)';
        }
      });
      
      // Click handler
      button?.addEventListener('click', async () => {
        if (deferredPrompt) {
          deferredPrompt.prompt();
          const { outcome } = await deferredPrompt.userChoice;
          console.log(`PWA download prompt outcome: ${outcome}`);
          deferredPrompt = null;
          installButton.remove();
        }
      });
      
      // Auto-hide after 10 seconds if not clicked
      setTimeout(() => {
        if (installButton && installButton.parentNode) {
          installButton.style.opacity = '0';
          installButton.style.transform = 'scale(0.8)';
          setTimeout(() => {
            installButton.remove();
          }, 300);
        }
      }, 10000);
    }, 2000); // Delay to ensure React has mounted
  });
}

import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import App from './App';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { TenantProvider } from './context/TenantContext';
import { FiscalYearProvider } from './context/FiscalYearContext';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { installTenantFetchInterceptor } from './api/client';
import './styles/tokens.css';
import './styles/app.css';
import './gov-design-system.css';
import './styles/tailwind-compat.css';

installTenantFetchInterceptor();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

const rootElement = document.getElementById('root');

if (rootElement) {
  ReactDOM.createRoot(rootElement).render(
    <React.StrictMode>
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <BrowserRouter>
            <AuthProvider>
              <TenantProvider>
                <FiscalYearProvider>
                  <Toaster position="top-right" toastOptions={{ duration: 4000 }} />
                  <App />
                </FiscalYearProvider>
              </TenantProvider>
            </AuthProvider>
          </BrowserRouter>
        </QueryClientProvider>
      </ErrorBoundary>
    </React.StrictMode>
  );
} else {
  console.error('Root element #root not found!');
}

// PWA Service Worker Registration (production builds only)
if (typeof window !== 'undefined' && 'serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((err) => {
      console.log('SW registration note:', err);
    });
  });
}

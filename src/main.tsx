import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'react-hot-toast'
import App from './App'
import './index.css'
import './i18n' // initialize i18next before App renders

// Apply saved language on startup
const savedLang = localStorage.getItem('dm_lang')
if (savedLang && savedLang !== 'en') {
  import('./i18n').then(({ setLanguage }) => setLanguage(savedLang as 'en' | 'am'))
}

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 60000, retry: 1 } },
})

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <App />
        <Toaster
          position="top-center"
          toastOptions={{
            duration: 5000,
            style: {
              borderRadius: '12px',
              fontSize: '14px',
              fontWeight: '500',
              padding: '12px 16px',
              maxWidth: '420px',
              boxShadow: '0 4px 24px rgba(0,0,0,0.12)',
            },
            success: {
              duration: 4000,
              iconTheme: { primary: '#16a34a', secondary: '#fff' },
              style: { background: '#f0fdf4', color: '#15803d', border: '1px solid #bbf7d0' },
            },
            error: {
              duration: 6000,
              iconTheme: { primary: '#dc2626', secondary: '#fff' },
              style: { background: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca' },
            },
          }}
        />
      </BrowserRouter>
    </QueryClientProvider>
  </React.StrictMode>,
)

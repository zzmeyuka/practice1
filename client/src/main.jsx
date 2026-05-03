import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import App from './App.jsx'
import { AuthProvider } from './auth/AuthContext.jsx'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
        <Toaster
          position="top-right"
          toastOptions={{
            className:
              '!bg-white !text-slate-900 !text-sm !font-medium !border !border-border !shadow-float !rounded-lg',
            duration: 3800,
          }}
        />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>,
)

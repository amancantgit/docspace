import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import ConfigError from './components/ConfigError.jsx';
import { API_CONFIG_ERROR } from './api/client.js';
import './index.css';

createRoot(document.getElementById('root')).render(
  API_CONFIG_ERROR ? <ConfigError message={API_CONFIG_ERROR} /> :
  <React.StrictMode>
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <App />
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  </React.StrictMode>
);

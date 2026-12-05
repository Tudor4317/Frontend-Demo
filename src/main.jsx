import React from 'react';
import ReactDOM from 'react-dom/client';
import { AuthProvider } from './auth/AuthContext';
import App from './App.jsx';
import { ToastProvider } from './components/ToastProvider.jsx';
import './styles/globals.css';
import { installDemo } from './demo/installDemo.js';

installDemo();

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AuthProvider>
      <ToastProvider>
        <App />
      </ToastProvider>
    </AuthProvider>
  </React.StrictMode>,
);

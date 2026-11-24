import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { scheduleWakeBackend } from './lib/wakeBackend.js';
import './styles/fonts.css';
import './styles/site.css';

if (!window.location.pathname.startsWith('/admin')) scheduleWakeBackend();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);

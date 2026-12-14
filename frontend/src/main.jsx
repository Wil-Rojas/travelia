import React from 'react';
import {createRoot} from 'react-dom/client';
import {BrowserRouter} from 'react-router-dom';
import {AuthProvider} from './context/AuthContext';
import {AdminAuthProvider} from './context/AdminAuthContext';
import App from './App';
import './styles.css';
import './tourism.css';
import './travelia.css';

// Solo en build publicado/local HTTPS o localhost. El SW no intercepta /api.
if(import.meta.env.PROD&&'serviceWorker' in navigator){
  window.addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}));
}
createRoot(document.getElementById('root')).render(<React.StrictMode><BrowserRouter><AuthProvider><AdminAuthProvider><App/></AdminAuthProvider></AuthProvider></BrowserRouter></React.StrictMode>);

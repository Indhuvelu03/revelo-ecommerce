import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import EcommerceAdmin from './EcommerceAdmin.jsx';
import './styles.css';
import './admin.css';
import './unified-market.css';

const isAdmin = window.location.pathname.replace(/\/$/, '') === '/admin';
createRoot(document.getElementById('root')).render(<StrictMode>{isAdmin ? <EcommerceAdmin /> : <App />}</StrictMode>);

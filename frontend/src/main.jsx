import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// Additional console filter layer
const suppressTerms = ['Floto', 'FloatingWidget', 'pendingDiffSession', 'Content Script Loaded', 'Design QA'];
['log', 'info', 'warn', 'error', 'debug'].forEach(method => {
  const orig = console[method];
  console[method] = (...args) => {
    const text = args.map(a => typeof a === 'string' ? a : JSON.stringify(a) || '').join(' ');
    if (suppressTerms.some(term => text.includes(term))) return;
    orig.apply(console, args);
  };
});

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)


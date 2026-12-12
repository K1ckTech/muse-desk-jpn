import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { QuickAskWindow } from './components/QuickAskWindow';
import { SnipOverlay } from './components/SnipOverlay';
import './index.css';

const hash = window.location.hash;
const RootView =
  hash === '#quick-ask'
    ? QuickAskWindow
    : hash === '#snip-overlay'
      ? SnipOverlay
      : App;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RootView />
  </StrictMode>
);

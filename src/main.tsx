import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { ErrorBoundary } from './components/ErrorBoundary';
import { MotionSettings } from './components/MotionSettings';
import { startRecorder } from './store/recorder';
import './index.css';

const root = document.getElementById('root');
if (!root) throw new Error('Missing #root element');

startRecorder();

createRoot(root).render(
  <StrictMode>
    <MotionSettings>
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    </MotionSettings>
  </StrictMode>,
);

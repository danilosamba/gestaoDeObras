import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import './lib/interceptors';
import App from './App.tsx';
import './index.css';
import { ErrorBoundary } from 'react-error-boundary';

function Fallback({ error, resetErrorBoundary }: { error: Error; resetErrorBoundary: () => void }) {
  return (
    <div role="alert" style={{ padding: 20, background: '#fee', color: '#c00', fontFamily: 'monospace' }}>
      <h2>Something went wrong:</h2>
      <pre style={{ whiteSpace: 'pre-wrap' }}>{error.message}</pre>
      <pre style={{ whiteSpace: 'pre-wrap' }}>{error.stack}</pre>
      <button onClick={resetErrorBoundary} style={{ marginTop: 10, padding: '5px 10px' }}>Try again</button>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary FallbackComponent={Fallback}>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);

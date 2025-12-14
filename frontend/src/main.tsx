import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from "react-redux";
import { BrowserRouter } from "react-router-dom";
import App from './App.tsx';
import { store } from "./app/store.ts";
import './index.css';

// Load test utilities and attach to window
import { simulateTokenExpiration, testTokenExpiration } from './utils/testTokenExpiration';

// Attach to window for console access
if (typeof window !== 'undefined') {
  (window as any).testTokenExpiration = testTokenExpiration;
  (window as any).simulateTokenExpiration = simulateTokenExpiration;
}

const queryClient = new QueryClient();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </QueryClientProvider>
    </Provider>
  </StrictMode>,
)

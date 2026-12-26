import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { ThemeProvider } from './context/ThemeContext.jsx';
import { SiteDataProvider } from './context/SiteDataContext.jsx';
import ScrollToTop from './components/ui/ScrollToTop.jsx';
import './styles.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <ThemeProvider>
        <SiteDataProvider>
          <ScrollToTop />
          <App />
        </SiteDataProvider>
      </ThemeProvider>
    </BrowserRouter>
  </React.StrictMode>,
);

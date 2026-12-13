import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./index.css";
import { BookingProvider } from './context/BookingContext';
import { CatalogProvider } from './context/CatalogContext';

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <CatalogProvider>
      <BookingProvider>
        <App />
      </BookingProvider>
    </CatalogProvider>
  </StrictMode>
);

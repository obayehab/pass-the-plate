import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "@fontsource/anton";                       // headline font (self-hosted, works offline)
import "@fontsource/hanken-grotesk/400.css";      // body font
import "@fontsource/hanken-grotesk/700.css";
import "@fontsource/cairo/arabic-400.css";      // Arabic font
import "@fontsource/cairo/arabic-700.css";
import "./styles.css";
import App from "./App.jsx";

createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>
);

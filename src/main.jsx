import React from "react";
import { createRoot } from "react-dom/client";
import EmiCalculator from "./EmiCalculator.jsx";
import "./styles.css";

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <EmiCalculator />
  </React.StrictMode>
);
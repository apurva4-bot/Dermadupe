import React from "react";
import ReactDOM from "react-dom/client";
import { wakeSearchServer } from "./api.js";
import App from "./App.jsx";
import "./index.css";

wakeSearchServer();

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

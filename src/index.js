import React, { Suspense } from "react";
import { Spinner } from "react-bootstrap";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap-icons/font/bootstrap-icons.css";
import "./index.css";
import "./styles/shared.css";
import App from "./App";
import reportWebVitals from "./reportWebVitals";

createRoot(document.getElementById("root")).render(
    <BrowserRouter>
        <Suspense
            fallback={
                <Spinner
                    animation="border"
                    variant="primary"
                    style={{
                        width: "4rem",
                        height: "4rem",
                        position: "absolute",
                        left: "50%",
                        top: "50%",
                    }}
                />
            }
        >
            <App />
        </Suspense>
    </BrowserRouter>
);

reportWebVitals();

// Service worker disabled to avoid caching issues. Kept for possible future use.
/*
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
            .then((registration) => {
                registration.addEventListener('updatefound', () => {
                    const newWorker = registration.installing;

                    newWorker.addEventListener('statechange', () => {
                        if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                            // A new version is ready; reload to apply it.
                            if (window.confirm('Nueva versión disponible. ¿Recargar la página?')) {
                                newWorker.postMessage({ type: 'SKIP_WAITING' });
                                window.location.reload();
                            }
                        }
                    });
                });
            })
            .catch(() => {});
    });

    navigator.serviceWorker.addEventListener('controllerchange', () => {});
}
*/

// Unregister any service worker left over from older builds.
if ('serviceWorker' in navigator) {
    navigator.serviceWorker.getRegistrations().then(function(registrations) {
        for(let registration of registrations) {
            registration.unregister();
        }
    });
}
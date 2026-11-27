import path from "node:path";
import type { NextConfig } from "next";

// Cabeceras de seguridad aplicadas a todas las rutas.
// La CSP completa (con nonces) se define en src/proxy.ts.
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
];

const nextConfig: NextConfig = {
  // RUNN es mayoritariamente autenticada y dinámica: se prioriza simplicidad
  // en la lectura de sesión frente al prerender parcial.
  cacheComponents: false,
  poweredByHeader: false,
  images: {
    remotePatterns: [{ protocol: "https", hostname: "images.unsplash.com" }],
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  turbopack: {
    // Fija la raíz al proyecto: evita que un package-lock.json en una carpeta superior la confunda.
    root: path.join(__dirname),
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
};

export default nextConfig;

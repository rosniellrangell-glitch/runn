import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  // Excluye todo lo interno de Next.js (estáticos, imágenes, canal de recarga en desarrollo),
  // archivos estáticos y el webhook de Stripe, que no necesita sesión.
  matcher: ["/((?!_next/|favicon.ico|icon.svg|api/stripe/webhook|.*\\.(?:svg|png|jpg|jpeg|webp)$).*)"],
};

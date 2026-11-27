"use client";
import { createBrowserClient } from "@supabase/ssr";

/** Cliente de navegador: solo clave publicable; todo acceso pasa por RLS y políticas de Storage. */
export function createClient() {
  return createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
}

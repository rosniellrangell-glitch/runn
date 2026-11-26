import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const PUBLIC_PATHS = ["/", "/login", "/registro", "/recuperar", "/auth", "/legal", "/configuracion-pendiente"];
const isPublic = (path: string) => PUBLIC_PATHS.some((p) => path === p || (p !== "/" && path.startsWith(p + "/")) || path.startsWith(p + "?"));

/**
 * Refresca la sesión de Supabase en cada petición y aplica redirecciones optimistas.
 * La autorización real se verifica de nuevo en el servidor (DAL) y en la base de datos (RLS).
 */
export async function updateSession(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const path = request.nextUrl.pathname;

  if (!url || !key) {
    if (isPublic(path) || path.startsWith("/api")) return NextResponse.next();
    return NextResponse.redirect(new URL("/configuracion-pendiente", request.url));
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (toSet) => {
        toSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        toSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  // getClaims valida la firma del JWT; no confiar en getSession() en servidor.
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims?.sub);

  if (!signedIn && !isPublic(path) && !path.startsWith("/api")) {
    const to = new URL("/login", request.url);
    to.searchParams.set("next", path);
    return NextResponse.redirect(to);
  }
  if (signedIn && (path === "/login" || path === "/registro")) {
    return NextResponse.redirect(new URL("/hoy", request.url));
  }
  return response;
}

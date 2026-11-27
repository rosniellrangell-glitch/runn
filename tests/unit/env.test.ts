import { afterEach, describe, expect, it, vi } from "vitest";
import { publicEnv } from "@/lib/env";

afterEach(() => vi.unstubAllEnvs());

describe("variables de entorno", () => {
  it("tolera comillas y espacios pegados a mano", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", ' "http://127.0.0.1:54321" ');
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "'" + "k".repeat(40) + "'");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "http://localhost:3000");
    expect(publicEnv().NEXT_PUBLIC_SUPABASE_URL).toBe("http://127.0.0.1:54321");
  });
  it("nombra la variable que falta sin mostrar valores", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54321");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "");
    expect(() => publicEnv()).toThrow(/NEXT_PUBLIC_SUPABASE_ANON_KEY.*setup:env/);
  });
});

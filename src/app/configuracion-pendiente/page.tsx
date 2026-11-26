import { AuthShell } from "@/components/auth-shell";

export default function SetupPending() {
  return (
    <AuthShell title="Falta conectar la base de datos" lead="Esta instalación de RUNN aún no tiene Supabase configurado.">
      <ol className="list-decimal space-y-2 pl-5 text-sm text-mute">
        <li>Copia <code className="text-chalk">.env.example</code> como <code className="text-chalk">.env.local</code>.</li>
        <li>Completa la URL y la clave publicable de tu proyecto de Supabase.</li>
        <li>Aplica las migraciones y la semilla del catálogo (ver README).</li>
        <li>Reinicia el servidor.</li>
      </ol>
    </AuthShell>
  );
}

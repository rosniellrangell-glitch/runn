import { LegalPage } from "@/components/legal";
export const metadata = { title: "Términos" };
export default function Terms() {
  return (
    <LegalPage title="Términos de servicio">
      <h2>Uso</h2>
      <p>RUNN está disponible a partir de los 16 años. Para menores de 18, RUNN no propone déficit calórico.</p>
      <h2>No es consejo médico</h2>
      <p>RUNN ofrece orientación general de entrenamiento y alimentación basada en estimaciones. No sustituye a un médico, nutricionista o entrenador presencial. Detén cualquier ejercicio que te cause dolor y consulta a un profesional.</p>
      <h2>Suscripción</h2>
      <p>RUNN Premium cuesta US$5 al mes. Las cuentas nuevas elegibles disponen de un primer mes gratuito. Antes de confirmar verás el precio, la fecha del primer cobro y las condiciones. La renovación es automática hasta que canceles; al cancelar mantienes el acceso hasta el final del periodo pagado.</p>
    </LegalPage>
  );
}

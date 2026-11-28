import { LegalPage } from "@/components/legal";
export const metadata = { title: "Privacidad" };
export default function Privacy() {
  return (
    <LegalPage title="Política de privacidad">
      <h2>Qué datos tratamos</h2>
      <ul>
        <li>Cuenta: nombre o apodo, correo y fecha de nacimiento.</li>
        <li>Perfil físico: peso, altura, objetivo y, solo si decides indicarlo, tu sexo para calcular mejor las calorías.</li>
        <li>Datos de salud (alergias, condiciones, embarazo, lesiones): solo con tu consentimiento explícito y únicamente para adaptar tu plan.</li>
        <li>Registros: comidas, entrenamientos, pesos y medidas que introduces.</li>
        <li>Fotografías de progreso (cuando estén disponibles): privadas, en almacenamiento sin acceso público.</li>
      </ul>
      <h2>Para qué</h2>
      <p>Para calcular estimaciones, generar tu plan, mostrarte tu progreso y gestionar tu suscripción. No vendemos tus datos ni usamos tus fotografías para entrenar modelos.</p>
      <h2>Tus derechos</h2>
      <p>Puedes consultar, corregir, exportar y eliminar tus datos, y retirar tus consentimientos en cualquier momento.</p>
      <h2>Seguridad</h2>
      <p>Cifrado en tránsito (HTTPS/TLS), control de acceso por usuario en la base de datos y claves privadas solo en el servidor. Ningún sistema es infalible: documentamos los controles y los riesgos conocidos.</p>
    </LegalPage>
  );
}

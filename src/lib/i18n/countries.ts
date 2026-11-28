/** Países para el selector del perfil (ISO 3166-1 alfa-2). Ampliable. */
export const COUNTRIES: { code: string; name: string }[] = [
  ["AR", "Argentina"], ["BO", "Bolivia"], ["BR", "Brasil"], ["CA", "Canadá"], ["CL", "Chile"], ["CO", "Colombia"],
  ["CR", "Costa Rica"], ["CU", "Cuba"], ["EC", "Ecuador"], ["SV", "El Salvador"], ["ES", "España"], ["US", "Estados Unidos"],
  ["FR", "Francia"], ["GT", "Guatemala"], ["HN", "Honduras"], ["IT", "Italia"], ["MX", "México"], ["NI", "Nicaragua"],
  ["PA", "Panamá"], ["PY", "Paraguay"], ["PE", "Perú"], ["PT", "Portugal"], ["PR", "Puerto Rico"], ["GB", "Reino Unido"],
  ["DO", "República Dominicana"], ["UY", "Uruguay"], ["VE", "Venezuela"], ["DE", "Alemania"],
].map(([code, name]) => ({ code, name })).sort((a, b) => a.name.localeCompare(b.name, "es"));

/**
 * Catálogo de ejercicios. `media_url` queda vacío hasta contar con vídeos con licencia
 * verificada (ver docs/CONTENIDO.md): la app muestra indicaciones escritas mientras tanto.
 */
import type { Limitation } from "../types";

export type Equipment = "barbell" | "dumbbell" | "machine" | "cable" | "bench" | "pullup_bar" | "bands" | "kettlebell" | "bodyweight";
export type Pattern =
  | "squat" | "hinge" | "lunge" | "glute" | "knee_flexion" | "calves"
  | "horizontal_push" | "vertical_push" | "horizontal_pull" | "vertical_pull"
  | "biceps" | "triceps" | "lateral_raise" | "rear_delt" | "core" | "conditioning";

export interface Exercise {
  slug: string;
  name_es: string;
  primary_muscles: string[];
  secondary_muscles: string[];
  /** Todo lo indicado es necesario. */
  equipment: Equipment[];
  pattern: Pattern;
  difficulty: 1 | 2 | 3;
  stresses: Limitation[];
  timed?: boolean;
  cues: string[];
  common_errors: string[];
  alternatives: string[];
  media_url?: string;
}

const e = (x: Exercise) => x;

export const EXERCISES: Exercise[] = [
  // Piernas
  e({ slug: "back_squat", name_es: "Sentadilla con barra", primary_muscles: ["cuádriceps", "glúteos"], secondary_muscles: ["aductores", "core"], equipment: ["barbell"], pattern: "squat", difficulty: 2, stresses: ["knee", "lower_back"],
    cues: ["Pies a la anchura de hombros, puntas ligeramente hacia fuera.", "Inspira, tensa el abdomen y baja llevando la cadera atrás y abajo.", "Rodillas en la dirección de los pies.", "Sube empujando el suelo con todo el pie."],
    common_errors: ["Levantar los talones.", "Rodillas que se van hacia dentro.", "Redondear la espalda en la parte baja."], alternatives: ["goblet_squat", "leg_press"] }),
  e({ slug: "goblet_squat", name_es: "Sentadilla goblet", primary_muscles: ["cuádriceps", "glúteos"], secondary_muscles: ["core"], equipment: ["dumbbell"], pattern: "squat", difficulty: 1, stresses: ["knee"],
    cues: ["Sujeta la mancuerna pegada al pecho.", "Baja entre las piernas con el torso erguido.", "Mantén el peso repartido en todo el pie."],
    common_errors: ["Inclinar demasiado el torso.", "Bajar sin control."], alternatives: ["bodyweight_squat", "leg_press"] }),
  e({ slug: "leg_press", name_es: "Prensa de piernas", primary_muscles: ["cuádriceps", "glúteos"], secondary_muscles: [], equipment: ["machine"], pattern: "squat", difficulty: 1, stresses: ["knee"],
    cues: ["Espalda y cadera apoyadas en todo momento.", "Baja hasta donde mantengas la zona lumbar pegada al respaldo.", "No bloquees las rodillas arriba."],
    common_errors: ["Despegar la cadera del asiento.", "Bloquear las rodillas."], alternatives: ["goblet_squat"] }),
  e({ slug: "bodyweight_squat", name_es: "Sentadilla con peso corporal", primary_muscles: ["cuádriceps", "glúteos"], secondary_muscles: [], equipment: ["bodyweight"], pattern: "squat", difficulty: 1, stresses: ["knee"],
    cues: ["Brazos al frente para equilibrarte.", "Baja controlando 2–3 segundos.", "Sube de forma explosiva."],
    common_errors: ["Rodillas hacia dentro.", "Recorrido muy corto."], alternatives: ["goblet_squat"] }),
  e({ slug: "bulgarian_split_squat", name_es: "Sentadilla búlgara con mancuernas", primary_muscles: ["cuádriceps", "glúteos"], secondary_muscles: ["aductores"], equipment: ["dumbbell", "bench"], pattern: "lunge", difficulty: 2, stresses: ["knee"],
    cues: ["Empeine trasero apoyado en el banco.", "Baja en vertical hasta que el muslo delantero quede casi paralelo.", "Empuja con el talón delantero."],
    common_errors: ["Pie delantero demasiado cerca del banco.", "Perder el equilibrio por ir rápido."], alternatives: ["reverse_lunge"] }),
  e({ slug: "reverse_lunge", name_es: "Zancada hacia atrás", primary_muscles: ["cuádriceps", "glúteos"], secondary_muscles: [], equipment: ["bodyweight"], pattern: "lunge", difficulty: 1, stresses: ["knee"],
    cues: ["Da un paso largo hacia atrás.", "Baja la rodilla trasera cerca del suelo.", "Vuelve empujando con la pierna delantera."],
    common_errors: ["Paso demasiado corto.", "Torso que cae hacia delante."], alternatives: ["bulgarian_split_squat", "glute_bridge"] }),
  e({ slug: "romanian_deadlift", name_es: "Peso muerto rumano con barra", primary_muscles: ["isquiotibiales", "glúteos"], secondary_muscles: ["espalda baja"], equipment: ["barbell"], pattern: "hinge", difficulty: 2, stresses: ["lower_back"],
    cues: ["Rodillas ligeramente flexionadas y fijas.", "Lleva la cadera atrás con la espalda neutra.", "La barra baja rozando los muslos.", "Sube apretando glúteos."],
    common_errors: ["Redondear la espalda.", "Convertirlo en una sentadilla.", "Alejar la barra del cuerpo."], alternatives: ["db_romanian_deadlift", "hip_thrust"] }),
  e({ slug: "db_romanian_deadlift", name_es: "Peso muerto rumano con mancuernas", primary_muscles: ["isquiotibiales", "glúteos"], secondary_muscles: ["espalda baja"], equipment: ["dumbbell"], pattern: "hinge", difficulty: 1, stresses: ["lower_back"],
    cues: ["Mancuernas pegadas a los muslos.", "Cadera atrás, espalda neutra.", "Para cuando notes tensión en los isquiotibiales."],
    common_errors: ["Redondear la espalda.", "Doblar demasiado las rodillas."], alternatives: ["glute_bridge", "leg_curl"] }),
  e({ slug: "kb_swing", name_es: "Swing con kettlebell", primary_muscles: ["glúteos", "isquiotibiales"], secondary_muscles: ["core"], equipment: ["kettlebell"], pattern: "hinge", difficulty: 2, stresses: ["lower_back"],
    cues: ["Movimiento de bisagra, no sentadilla.", "La fuerza sale de la cadera, no de los brazos.", "Bloquea con glúteos arriba."],
    common_errors: ["Levantar con los brazos.", "Hiperextender la espalda arriba."], alternatives: ["db_romanian_deadlift"] }),
  e({ slug: "hip_thrust", name_es: "Hip thrust con barra", primary_muscles: ["glúteos"], secondary_muscles: ["isquiotibiales"], equipment: ["barbell", "bench"], pattern: "glute", difficulty: 1, stresses: [],
    cues: ["Escápulas apoyadas en el banco.", "Barra sobre la cadera con protección.", "Sube hasta alinear tronco y muslos, mentón recogido."],
    common_errors: ["Arquear la zona lumbar arriba.", "Pies demasiado lejos."], alternatives: ["glute_bridge"] }),
  e({ slug: "glute_bridge", name_es: "Puente de glúteo", primary_muscles: ["glúteos"], secondary_muscles: ["isquiotibiales"], equipment: ["bodyweight"], pattern: "glute", difficulty: 1, stresses: [],
    cues: ["Tumbado boca arriba, pies apoyados.", "Eleva la cadera apretando glúteos.", "Pausa 1 segundo arriba."],
    common_errors: ["Empujar con la zona lumbar."], alternatives: ["hip_thrust"] }),
  e({ slug: "leg_curl", name_es: "Curl femoral en máquina", primary_muscles: ["isquiotibiales"], secondary_muscles: [], equipment: ["machine"], pattern: "knee_flexion", difficulty: 1, stresses: [],
    cues: ["Ajusta el rodillo sobre el tobillo.", "Flexiona controlando y vuelve despacio."], common_errors: ["Levantar la cadera.", "Usar impulso."], alternatives: ["db_romanian_deadlift"] }),
  e({ slug: "slider_leg_curl", name_es: "Curl femoral deslizante en el suelo", primary_muscles: ["isquiotibiales"], secondary_muscles: ["glúteos"], equipment: ["bodyweight"], pattern: "knee_flexion", difficulty: 2, stresses: [],
    cues: ["En puente de glúteo, talones sobre una toalla.", "Desliza los pies lejos y recógelos sin bajar la cadera."], common_errors: ["Dejar caer la cadera."], alternatives: ["glute_bridge"] }),
  e({ slug: "calf_raise", name_es: "Elevación de talones de pie", primary_muscles: ["gemelos"], secondary_muscles: [], equipment: ["bodyweight"], pattern: "calves", difficulty: 1, stresses: [],
    cues: ["Sube hasta la punta de los pies.", "Pausa arriba y baja lento."], common_errors: ["Rebotar."], alternatives: [] }),

  // Empuje
  e({ slug: "bench_press", name_es: "Press de banca", primary_muscles: ["pectoral"], secondary_muscles: ["tríceps", "deltoides anterior"], equipment: ["barbell", "bench"], pattern: "horizontal_push", difficulty: 2, stresses: ["shoulder", "wrist"],
    cues: ["Escápulas juntas y hacia abajo.", "Pies firmes en el suelo.", "Baja la barra a la parte baja del pecho con los codos a unos 45°.", "Usa siempre seguros o un compañero."],
    common_errors: ["Rebotar la barra en el pecho.", "Codos abiertos a 90°.", "Despegar la cadera."], alternatives: ["db_bench_press", "push_up"] }),
  e({ slug: "db_bench_press", name_es: "Press de banca con mancuernas", primary_muscles: ["pectoral"], secondary_muscles: ["tríceps", "deltoides anterior"], equipment: ["dumbbell", "bench"], pattern: "horizontal_push", difficulty: 1, stresses: ["shoulder"],
    cues: ["Mancuernas a la altura del pecho, codos a 45°.", "Empuja hacia arriba juntándolas ligeramente."], common_errors: ["Bajar sin control.", "Arquear en exceso."], alternatives: ["push_up", "machine_chest_press"] }),
  e({ slug: "machine_chest_press", name_es: "Press de pecho en máquina", primary_muscles: ["pectoral"], secondary_muscles: ["tríceps"], equipment: ["machine"], pattern: "horizontal_push", difficulty: 1, stresses: ["shoulder"],
    cues: ["Asiento con las asas a la altura del pecho.", "Empuja sin bloquear codos."], common_errors: ["Hombros adelantados."], alternatives: ["db_bench_press"] }),
  e({ slug: "push_up", name_es: "Flexiones", primary_muscles: ["pectoral"], secondary_muscles: ["tríceps", "core"], equipment: ["bodyweight"], pattern: "horizontal_push", difficulty: 1, stresses: ["wrist", "shoulder"],
    cues: ["Cuerpo en línea recta de cabeza a talones.", "Manos algo más anchas que los hombros.", "Si cuesta, apoya las manos en una superficie elevada."],
    common_errors: ["Cadera caída.", "Recorrido incompleto."], alternatives: ["db_bench_press"] }),
  e({ slug: "overhead_press", name_es: "Press militar con barra", primary_muscles: ["deltoides"], secondary_muscles: ["tríceps", "core"], equipment: ["barbell"], pattern: "vertical_push", difficulty: 2, stresses: ["shoulder", "lower_back"],
    cues: ["Glúteos y abdomen tensos.", "Empuja la barra en línea recta, la cabeza se aparta y vuelve."], common_errors: ["Arquear la zona lumbar.", "Empujar la barra hacia delante."], alternatives: ["db_shoulder_press"] }),
  e({ slug: "db_shoulder_press", name_es: "Press de hombros con mancuernas", primary_muscles: ["deltoides"], secondary_muscles: ["tríceps"], equipment: ["dumbbell"], pattern: "vertical_push", difficulty: 1, stresses: ["shoulder"],
    cues: ["Sentado o de pie con el abdomen firme.", "Empuja hasta casi extender los codos."], common_errors: ["Arquear la espalda.", "Bajar demasiado rápido."], alternatives: ["band_shoulder_press"] }),
  e({ slug: "band_shoulder_press", name_es: "Press de hombros con banda", primary_muscles: ["deltoides"], secondary_muscles: ["tríceps"], equipment: ["bands"], pattern: "vertical_push", difficulty: 1, stresses: ["shoulder"],
    cues: ["Pisa la banda y empuja hacia arriba.", "Controla la vuelta."], common_errors: ["Encoger los hombros."], alternatives: ["pike_push_up"] }),
  e({ slug: "pike_push_up", name_es: "Flexiones en pica", primary_muscles: ["deltoides"], secondary_muscles: ["tríceps"], equipment: ["bodyweight"], pattern: "vertical_push", difficulty: 2, stresses: ["shoulder", "wrist"],
    cues: ["Cadera alta, forma una V invertida.", "Baja la cabeza entre las manos."], common_errors: ["Convertirlo en una flexión normal."], alternatives: ["band_shoulder_press"] }),

  // Tirón
  e({ slug: "seated_cable_row", name_es: "Remo sentado en polea", primary_muscles: ["dorsal", "romboides"], secondary_muscles: ["bíceps"], equipment: ["cable"], pattern: "horizontal_pull", difficulty: 1, stresses: [],
    cues: ["Pecho alto, tira llevando los codos atrás.", "Junta las escápulas al final."], common_errors: ["Balancear el torso.", "Encoger los hombros."], alternatives: ["db_row", "band_row"] }),
  e({ slug: "db_row", name_es: "Remo con mancuerna a una mano", primary_muscles: ["dorsal"], secondary_muscles: ["bíceps", "romboides"], equipment: ["dumbbell", "bench"], pattern: "horizontal_pull", difficulty: 1, stresses: [],
    cues: ["Mano y rodilla apoyadas en el banco.", "Tira de la mancuerna hacia la cadera."], common_errors: ["Girar el torso.", "Tirar solo con el brazo."], alternatives: ["seated_cable_row", "band_row"] }),
  e({ slug: "barbell_row", name_es: "Remo con barra", primary_muscles: ["dorsal", "romboides"], secondary_muscles: ["bíceps", "espalda baja"], equipment: ["barbell"], pattern: "horizontal_pull", difficulty: 2, stresses: ["lower_back"],
    cues: ["Torso inclinado unos 45° con espalda neutra.", "Lleva la barra al ombligo."], common_errors: ["Erguirse durante la serie.", "Redondear la espalda."], alternatives: ["db_row"] }),
  e({ slug: "band_row", name_es: "Remo con banda elástica", primary_muscles: ["dorsal", "romboides"], secondary_muscles: ["bíceps"], equipment: ["bands"], pattern: "horizontal_pull", difficulty: 1, stresses: [],
    cues: ["Ancla la banda a la altura del pecho.", "Tira llevando los codos pegados al cuerpo."], common_errors: ["Soltar la tensión de golpe."], alternatives: ["db_row"] }),
  e({ slug: "inverted_row", name_es: "Remo invertido en barra", primary_muscles: ["dorsal", "romboides"], secondary_muscles: ["bíceps", "core"], equipment: ["pullup_bar"], pattern: "horizontal_pull", difficulty: 2, stresses: [],
    cues: ["Barra a la altura de la cadera.", "Cuerpo recto, lleva el pecho a la barra."], common_errors: ["Cadera caída."], alternatives: ["band_row"] }),
  e({ slug: "lat_pulldown", name_es: "Jalón al pecho", primary_muscles: ["dorsal"], secondary_muscles: ["bíceps"], equipment: ["cable"], pattern: "vertical_pull", difficulty: 1, stresses: ["shoulder"],
    cues: ["Agarre algo más ancho que los hombros.", "Tira la barra hacia la parte alta del pecho bajando los codos."], common_errors: ["Tirar detrás de la nuca.", "Balancearse."], alternatives: ["band_pulldown", "pull_up"] }),
  e({ slug: "pull_up", name_es: "Dominadas", primary_muscles: ["dorsal"], secondary_muscles: ["bíceps", "core"], equipment: ["pullup_bar"], pattern: "vertical_pull", difficulty: 3, stresses: ["shoulder"],
    cues: ["Empieza colgado con los brazos extendidos.", "Sube hasta pasar la barbilla por encima de la barra."], common_errors: ["Medias repeticiones.", "Balanceo excesivo."], alternatives: ["lat_pulldown", "inverted_row"] }),
  e({ slug: "band_pulldown", name_es: "Jalón con banda elástica", primary_muscles: ["dorsal"], secondary_muscles: ["bíceps"], equipment: ["bands"], pattern: "vertical_pull", difficulty: 1, stresses: [],
    cues: ["Ancla la banda arriba.", "Tira hacia abajo bajando los codos a los costados."], common_errors: ["Encoger los hombros."], alternatives: ["lat_pulldown"] }),

  // Brazos y hombros
  e({ slug: "db_curl", name_es: "Curl de bíceps con mancuernas", primary_muscles: ["bíceps"], secondary_muscles: ["antebrazo"], equipment: ["dumbbell"], pattern: "biceps", difficulty: 1, stresses: [],
    cues: ["Codos pegados al cuerpo.", "Sube y baja controlando."], common_errors: ["Balancear el cuerpo."], alternatives: ["band_curl"] }),
  e({ slug: "band_curl", name_es: "Curl de bíceps con banda", primary_muscles: ["bíceps"], secondary_muscles: [], equipment: ["bands"], pattern: "biceps", difficulty: 1, stresses: [],
    cues: ["Pisa la banda y flexiona los codos."], common_errors: ["Adelantar los codos."], alternatives: ["db_curl"] }),
  e({ slug: "cable_pushdown", name_es: "Extensión de tríceps en polea", primary_muscles: ["tríceps"], secondary_muscles: [], equipment: ["cable"], pattern: "triceps", difficulty: 1, stresses: [],
    cues: ["Codos fijos a los costados.", "Extiende por completo abajo."], common_errors: ["Mover los codos.", "Inclinar el torso sobre la polea."], alternatives: ["db_overhead_triceps"] }),
  e({ slug: "db_overhead_triceps", name_es: "Extensión de tríceps sobre la cabeza", primary_muscles: ["tríceps"], secondary_muscles: [], equipment: ["dumbbell"], pattern: "triceps", difficulty: 1, stresses: ["shoulder"],
    cues: ["Sujeta una mancuerna con ambas manos detrás de la cabeza.", "Extiende los codos apuntando al techo."], common_errors: ["Abrir los codos."], alternatives: ["cable_pushdown", "close_push_up"] }),
  e({ slug: "close_push_up", name_es: "Flexiones cerradas", primary_muscles: ["tríceps"], secondary_muscles: ["pectoral"], equipment: ["bodyweight"], pattern: "triceps", difficulty: 1, stresses: ["wrist"],
    cues: ["Manos bajo los hombros, codos pegados.", "Puedes apoyar las rodillas."], common_errors: ["Abrir los codos."], alternatives: ["db_overhead_triceps"] }),
  e({ slug: "db_lateral_raise", name_es: "Elevaciones laterales", primary_muscles: ["deltoides lateral"], secondary_muscles: [], equipment: ["dumbbell"], pattern: "lateral_raise", difficulty: 1, stresses: ["shoulder"],
    cues: ["Codos ligeramente flexionados.", "Sube hasta la altura de los hombros."], common_errors: ["Usar impulso.", "Subir por encima de los hombros."], alternatives: ["band_lateral_raise"] }),
  e({ slug: "band_lateral_raise", name_es: "Elevaciones laterales con banda", primary_muscles: ["deltoides lateral"], secondary_muscles: [], equipment: ["bands"], pattern: "lateral_raise", difficulty: 1, stresses: ["shoulder"],
    cues: ["Pisa la banda y eleva los brazos a los lados."], common_errors: ["Encoger los hombros."], alternatives: ["db_lateral_raise"] }),
  e({ slug: "face_pull", name_es: "Face pull en polea", primary_muscles: ["deltoides posterior"], secondary_muscles: ["romboides"], equipment: ["cable"], pattern: "rear_delt", difficulty: 1, stresses: [],
    cues: ["Polea a la altura de la cara.", "Tira separando las manos hacia las orejas."], common_errors: ["Tirar con la espalda baja."], alternatives: ["band_pull_apart"] }),
  e({ slug: "band_pull_apart", name_es: "Aperturas con banda", primary_muscles: ["deltoides posterior"], secondary_muscles: ["romboides"], equipment: ["bands"], pattern: "rear_delt", difficulty: 1, stresses: [],
    cues: ["Brazos extendidos al frente.", "Separa la banda hasta tocar el pecho."], common_errors: ["Arquear la espalda."], alternatives: ["face_pull"] }),

  // Core y acondicionamiento
  e({ slug: "plank", name_es: "Plancha", primary_muscles: ["core"], secondary_muscles: [], equipment: ["bodyweight"], pattern: "core", difficulty: 1, stresses: [], timed: true,
    cues: ["Antebrazos bajo los hombros.", "Glúteos y abdomen apretados, cuerpo recto."], common_errors: ["Cadera caída o demasiado alta."], alternatives: ["dead_bug"] }),
  e({ slug: "dead_bug", name_es: "Dead bug", primary_muscles: ["core"], secondary_muscles: [], equipment: ["bodyweight"], pattern: "core", difficulty: 1, stresses: [],
    cues: ["Zona lumbar pegada al suelo.", "Extiende brazo y pierna contrarios despacio."], common_errors: ["Separar la espalda del suelo."], alternatives: ["plank"] }),
  e({ slug: "zone2_cardio", name_es: "Cardio continuo suave (zona 2)", primary_muscles: ["sistema cardiovascular"], secondary_muscles: [], equipment: ["bodyweight"], pattern: "conditioning", difficulty: 1, stresses: [], timed: true,
    cues: ["Ritmo que te permita hablar en frases completas.", "Caminar rápido, bici, elíptica o trote suave."], common_errors: ["Ir demasiado rápido."], alternatives: [] }),
];

export const EXERCISES_BY_SLUG: ReadonlyMap<string, Exercise> = new Map(EXERCISES.map((x) => [x.slug, x]));

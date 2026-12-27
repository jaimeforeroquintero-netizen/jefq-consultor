const BASE = "https://jefq-consultor.pages.dev";

const ENTRIES = [
  {
    title: "JEFQ Consultor — Inicio y servicios",
    url: BASE + "/",
    text: "JEFQ Consultor es una consultoría de ciberseguridad para PYMES en Colombia, liderada por Jaime Forero. Servicios: diagnóstico de seguridad, pruebas autorizadas, hardening, informes técnicos y ejecutivos, simulacros de seguridad, acompañamiento de remediación y seguridad para inteligencia artificial. Atiende en Bogotá y toda Colombia, con atención remota. Todas las pruebas se realizan únicamente con autorización escrita.",
  },
  {
    title: "Planes, precios y promoción de lanzamiento",
    url: BASE + "/#planes",
    text: "Precios en pesos colombianos (COP): Diagnóstico Esencial desde $400.425 COP; Evaluación PYME $912.475 COP; Seguridad Integral $1.833.975 COP; consultoría remota $123.975 COP por hora; Hardening $297.825 COP; Seguridad para IA desde $400.425 COP; Blindaje de cuentas $279.000 COP; Unipersonal+IA $549.000 COP; la promoción de planes PYME no aplica a estos paquetes unipersonales. Promoción de lanzamiento: el Diagnóstico Esencial pagado se abona por $400.425 COP a Evaluación PYME o Seguridad Integral si se contrata dentro de los 60 días siguientes a la entrega del informe. Aplica a los primeros 3 clientes, vigente hasta el 2 de marzo de 2027, un abono por cliente, no transferible ni acumulable.",
  },
  {
    title: "Valoración en línea",
    url: BASE + "/valoracion/",
    text: "La valoración en línea de JEFQ Consultor es orientativa y sin compromiso: ayuda a saber qué servicio se ajusta a la organización antes de contratar. Primero se hace la valoración, luego una propuesta con alcance documentado. Nada inicia sin autorización.",
  },
  {
    title: "Diagnóstico de seguridad",
    url: BASE + "/servicios/diagnostico-seguridad/",
    text: "El diagnóstico de seguridad de JEFQ Consultor revisa la exposición de una PYME en Bogotá y Colombia, prioriza hallazgos y entrega informe ejecutivo, informe técnico y plan de mejora. El Diagnóstico Esencial parte desde $400.425 COP.",
  },
  {
    title: "Herramientas probadas — Trivy, Strix y garak",
    url: BASE + "/herramientas-probadas/",
    text: "JEFQ Consultor prueba herramientas de ciberseguridad e inteligencia artificial y publica su veredicto en lenguaje claro. Trivy es un escáner gratuito y de código abierto que revisa programas, servidores, contenedores, archivos, repositorios y configuraciones buscando fallas conocidas y claves expuestas; no descubre errores nuevos ni corrige solo, y debe instalarse desde su fuente oficial. También hay veredictos de Strix y garak.",
  },
  {
    title: "Quién soy — Jaime Forero",
    url: BASE + "/quien-soy/",
    text: "Jaime Forero es el responsable de JEFQ Consultor, consultoría de ciberseguridad para PYMES en Colombia. Trabaja con autorización previa, alcance controlado e informes accionables para decidir.",
  },
  {
    title: "Preguntas frecuentes y contacto",
    url: BASE + "/preguntas-frecuentes/",
    text: "Contacto de JEFQ Consultor: correo jefqconsultor@gmail.com y WhatsApp @JaimeByte (https://wa.me/JaimeByte). Cobertura: Bogotá y toda Colombia, atención remota. No se hacen pruebas sin autorización escrita. El cliente recibe alcance documentado, hallazgos priorizados, informe ejecutivo, informe técnico, recomendaciones y ruta de mejora.",
  },
  {
    title: "Unipersonales — Blindaje de cuentas y Unipersonal+IA",
    url: BASE + "/unipersonales/",
    text: "Para profesionales unipersonales: Blindaje de cuentas $279.000 COP y Unipersonal+IA $549.000 COP. La promoción de planes PYME no aplica a estos paquetes. Solicita valoración en /valoracion/.",
  },
];

function normalize(value) {
  return String(value || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9$.\s]/g, " ");
}

function score(entry, query) {
  const q = normalize(query);
  const tokens = q.split(/\s+/).filter((t) => t.length > 2);
  const haystack = normalize(entry.title + " " + entry.text);
  let points = 0;
  for (const token of tokens) {
    if (haystack.includes(token)) points += token.length > 5 ? 3 : 2;
  }
  const boosts = [
    ["precio", "precios", "cuesta", "costo", "valor", "promocion", "abono"],
    ["trivy", "herramienta", "escaner", "vulnerabilidad"],
    ["valoracion", "contratar", "empezar"],
    ["contacto", "whatsapp", "correo", "telefono"],
    ["servicio", "diagnostico", "hardening", "pruebas"],
  ];
  for (const group of boosts) {
    if (group.some((w) => q.includes(w)) && group.some((w) => haystack.includes(w))) points += 4;
  }
  return points;
}

async function readQuery(request) {
  const url = new URL(request.url);
  const fromUrl = url.searchParams.get("q") || url.searchParams.get("query");
  if (fromUrl) return fromUrl;
  if (request.method === "QUERY" || request.method === "POST") {
    const body = await request.text();
    if (!body) return "";
    try {
      const parsed = JSON.parse(body);
      return parsed.q || parsed.query || parsed.search || "";
    } catch {
      return body;
    }
  }
  return "";
}

export async function onRequest(context) {
  const query = (await readQuery(context.request)).trim();
  if (!query) {
    return new Response("Missing query parameter: ?q=", {
      status: 400,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }

  const results = ENTRIES.map((entry) => ({ ...entry, score: score(entry, query) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);

  const chosen = results.length ? results : ENTRIES.slice(0, 3).map((entry) => ({ ...entry, score: 0 }));
  const markdown = [
    "# Resultados de búsqueda de JEFQ Consultor",
    "",
    `Consulta: ${query}`,
    "",
    ...chosen.flatMap((entry) => [
      `## ${entry.title}`,
      "",
      entry.text,
      "",
      `Fuente: ${entry.url}`,
      `Relevancia: ${entry.score}`,
      "",
    ]),
  ].join("\n");

  return new Response(markdown, {
    headers: {
      "content-type": "text/markdown; charset=utf-8",
      "cache-control": "public, max-age=3600",
    },
  });
}

export interface HerramientaProbada {
  slug: string;
  nombre: string;
  fecha: string;
  categoria: string;
  queEs: string;
  paraQuien: string[];
  loBueno: string[];
  limitaciones: string[];
  veredicto: string;
  fuente: { texto: string; url: string };
}

export const herramientasProbadas: HerramientaProbada[] = [
  {
    slug: "strix",
    nombre: "Strix",
    fecha: "Octubre 2026",
    categoria: "Pruebas de penetración con inteligencia artificial",
    queEs:
      "Strix es una herramienta gratuita y de código abierto que pone a un equipo de agentes de inteligencia artificial a intentar hackear su propia aplicación, antes de que lo haga un delincuente. Cada hueco que encuentra lo demuestra con una prueba funcional, no con teoría. Funciona por línea de comandos, se ejecuta en un entorno aislado (Docker) y necesita una clave de un modelo de IA para operar. También existe una versión en la nube con panel para equipos.",
    paraQuien: [
      "Empresas de software que quieren revisar su aplicación antes de lanzarla",
      "Equipos de TI que necesitan una primera capa de revisión automática y repetible",
      "Dueños de PYME: no es para operarla usted mismo, es para exigirle a su proveedor de TI que use este tipo de herramientas",
    ],
    loBueno: [
      "Valida cada hallazgo con una prueba real de explotación, no solo reporta sospechas",
      "Automatiza lo que antes exigía horas de un especialista, y se puede repetir en cada despliegue",
      "Código abierto (licencia Apache 2.0): se puede auditar lo que hace por dentro",
      "Genera reportes en formatos estándar (Markdown, JSON, SARIF) listos para un plan de remediación",
    ],
    limitaciones: [
      "No reemplaza una prueba de penetración profesional en sistemas críticos: el juicio humano sigue mandando",
      "La opera un técnico; no es una herramienta para el dueño de negocio sin equipo de TI",
      "Cada análisis consume llamadas al modelo de IA, lo que tiene un costo por uso",
      "Solo debe usarse sobre aplicaciones propias o con autorización explícita y por escrito",
    ],
    veredicto:
      "Prometedora como primera capa de defensa automatizada: encuentra lo explotable de verdad y lo demuestra. Pero un robot no entiende el impacto en su negocio ni decide qué arreglar primero. Ahí es donde entra el criterio profesional. En JEFQ la vemos como complemento del análisis humano, nunca como reemplazo.",
    fuente: { texto: "Repositorio oficial: github.com/usestrix/strix", url: "https://github.com/usestrix/strix" },
  },
  {
    slug: "garak",
    nombre: "garak",
    fecha: "Noviembre 2026",
    categoria: "Seguridad de inteligencia artificial (pruebas a modelos de lenguaje)",
    queEs:
      "garak es un escáner gratuito y de código abierto, mantenido por NVIDIA, que pone a prueba un chatbot o un modelo de inteligencia artificial para ver si se le puede engañar. Le lanza cientos de preguntas tramposas —intentos de sacarle datos, de hacerlo decir cosas prohibidas o de inventar información— y anota cuáles funcionaron. Es como un examen de resistencia para la IA de su empresa, antes de que un atacante lo haga de verdad.",
    paraQuien: [
      "Empresas que ya usan un chatbot o un asistente de IA para atender clientes o empleados",
      "Equipos de TI y de seguridad que quieren revisar su IA antes de lanzarla o después de cada cambio",
      "Dueños de pyme sin equipo técnico: no es para operarla usted mismo, es para exigirle a su proveedor de IA que demuestre que su chatbot pasó esta prueba",
    ],
    loBueno: [
      "Prueba decenas de fallas conocidas: inyección de instrucciones, fuga de datos, jailbreaks, alucinaciones y toxicidad",
      "Gratis y de código abierto (licencia Apache 2.0): cualquiera puede revisar lo que hace por dentro",
      "Funciona con casi cualquier modelo: OpenAI, Hugging Face, AWS Bedrock, modelos locales y cualquier sistema por REST",
      "Entrega un reporte con los intentos que funcionaron, listo para corregirlos, y se puede repetir en cada cambio del modelo",
    ],
    limitaciones: [
      "La opera un técnico por línea de comandos; no es una herramienta para el dueño de negocio sin equipo de TI. Además, si el modelo es comercial, cada prueba consume créditos de la API",
      "Un resultado limpio no significa que el modelo sea seguro: solo dice que esas pruebas no funcionaron ese día",
      "Sus detectores a veces marcan falsos positivos y garak no corrige nada: cada hallazgo hay que revisarlo a mano antes de actuar",
      "Solo debe usarse sobre modelos y sistemas propios o con autorización explícita y por escrito",
    ],
    veredicto:
      "Si su empresa ya habla con clientes a través de una IA, garak es la forma más barata y seria de saber si esa IA se puede manipular antes de que alguien lo haga en serio. No es magia ni es una certificación: es un examen honesto que muestra dónde falla el modelo. En JEFQ lo vemos como el primer paso obligatorio antes de poner un chatbot frente a sus clientes, y como complemento del análisis humano, que es el que decide qué riesgo importa de verdad.",
    fuente: { texto: "Repositorio oficial: github.com/NVIDIA/garak", url: "https://github.com/NVIDIA/garak" },
  },
  {
    slug: "trivy",
    nombre: "Trivy",
    fecha: "Noviembre 2026",
    categoria: "Seguridad de aplicaciones (escáner de vulnerabilidades)",
    queEs:
      "Trivy es un escáner gratuito y de código abierto, mantenido por Aqua Security, que revisa los programas y servidores de su empresa buscando fallas conocidas. Examina contenedores, archivos, repositorios de código y configuraciones, y avisa si encuentra versiones vulnerables, claves secretas expuestas o ajustes peligrosos. Es como pasar una lista de fallas ya conocidas sobre todo lo que su empresa publica, antes de que un atacante las aproveche.",
    paraQuien: [
      "Empresas que publican aplicaciones o sitios web y quieren saber si usan piezas con fallas ya conocidas",
      "Equipos de TI y de desarrollo que quieren revisar cada cambio antes de publicarlo",
      "Dueños de pyme sin equipo técnico: no es para operarla usted mismo, es para exigirle a quien le hizo su página o su sistema que demuestre que pasó esta revisión",
    ],
    loBueno: [
      "Gratis y de código abierto (licencia Apache 2.0): cualquiera puede revisar lo que hace por dentro",
      "Con un solo programa revisa contenedores, archivos, repositorios de código y configuraciones en busca de fallas conocidas",
      "También detecta claves y contraseñas que quedaron expuestas por error en el código",
      "Se puede dejar trabajando solo en cada publicación, para que ningún cambio salga sin revisión",
    ],
    limitaciones: [
      "Solo encuentra fallas ya conocidas y registradas: no descubre errores nuevos en el código que su empresa escribió",
      "A veces avisa de problemas que en su caso no se pueden aprovechar, y no corrige nada: cada aviso hay que revisarlo y arreglarlo a mano",
      "En marzo de 2026 su propia distribución fue atacada y circuló una versión maliciosa; por eso hay que instalarlo solo desde su fuente oficial y en una versión verificada",
      "Solo debe usarse sobre sistemas propios o con autorización explícita y por escrito",
    ],
    veredicto:
      "Trivy es una de las revisiones más útiles y baratas que una empresa puede exigir antes de publicar su página o su sistema: encuentra rápido las fallas conocidas y las claves expuestas que más daño hacen. No es una garantía de seguridad ni reemplaza la revisión de una persona: solo cubre lo ya conocido y hay que instalarlo con cuidado, desde su fuente oficial. En JEFQ lo vemos como un paso básico y obligatorio en cada publicación, acompañado siempre de criterio humano para decidir qué aviso importa de verdad.",
    fuente: { texto: "Repositorio oficial: github.com/aquasecurity/trivy", url: "https://github.com/aquasecurity/trivy" },
  },
  {
    slug: "trufflehog",
    nombre: "TruffleHog",
    fecha: "Diciembre 2026",
    categoria: "Detección de claves y contraseñas filtradas",
    queEs:
      "TruffleHog es una herramienta gratuita y de código abierto, de la empresa Truffle Security, que busca claves y contraseñas que quedaron olvidadas en el código de su empresa. Revisa el código, su historial de cambios y varios servicios en la nube, reconoce más de 800 tipos de claves y comprueba si cada clave encontrada todavía funciona. Es como buscar las llaves de la oficina que alguien dejó pegadas en un papel a la vista de todos, antes de que un delincuente las use.",
    paraQuien: [
      "Empresas que tienen página web, tienda en línea o sistema hecho por un programador o una agencia",
      "Equipos de TI y de desarrollo que quieren revisar el código antes de publicarlo y frenar las claves antes de que salgan",
      "Dueños de pyme sin equipo técnico: no es para operarla usted mismo, es para exigirle a quien le hizo su página o su sistema que demuestre que no dejó claves filtradas",
    ],
    loBueno: [
      "No se queda en la sospecha: prueba cada clave contra su servicio y separa las que siguen vivas de las que ya no sirven",
      "Reconoce más de 800 tipos de claves, como las de servicios en la nube, pagos y bases de datos",
      "Revisa el código y su historial de cambios, archivos y varios servicios en la nube, no solo la última versión",
      "Se puede dejar como alarma automática antes de guardar el código, para frenar una clave antes de que salga de la computadora del programador",
    ],
    limitaciones: [
      "La opera un técnico por línea de comandos; no es una herramienta para el dueño de negocio sin equipo de TI",
      "Encontrar la clave no la arregla: TruffleHog avisa, pero la clave filtrada hay que anularla y crear una nueva, y eso lo hace una persona",
      "Solo ve los lugares que se le pide revisar: un resultado limpio no garantiza que no haya claves filtradas en otra parte",
      "Su verificación prueba la clave contra el servicio real, así que solo debe usarse sobre sistemas propios o con autorización explícita y por escrito",
    ],
    veredicto:
      "Una clave filtrada es una llave copiada: quien la encuentra puede entrar sin forzar nada. TruffleHog es una forma seria y barata de saber si su empresa dejó alguna llave tirada en el código y, lo más importante, si esa llave todavía abre. No arregla el problema ni garantiza que no existan otras filtraciones: anular la clave y cerrar el hueco sigue siendo trabajo humano. En JEFQ lo vemos como una revisión básica que todo proveedor de su página o sistema debería poder mostrar.",
    fuente: { texto: "Repositorio oficial: github.com/trufflesecurity/trufflehog", url: "https://github.com/trufflesecurity/trufflehog" },
  },
  {
    slug: "zap",
    nombre: "ZAP",
    fecha: "Diciembre 2026",
    categoria: "Seguridad de aplicaciones web (escáner dinámico)",
    queEs:
      "ZAP (Zed Attack Proxy) es una herramienta gratuita y de código abierto, de Checkmarx, que revisa una página web, una tienda en línea o un sistema web ya funcionando. Recorre las páginas, observa las respuestas del sitio y, cuando tiene autorización, prueba ataques conocidos para encontrar fallas antes de que las aproveche un delincuente. Es como hacerle una revisión externa a la vitrina y a las puertas de su negocio en internet, no solo leer el plano de construcción.",
    paraQuien: [
      "Empresas con página web, tienda en línea o sistema web que reciben datos de clientes",
      "Equipos de TI y de desarrollo que quieren revisar el sitio antes de publicar cambios",
      "Dueños de pyme sin equipo técnico: no es para operarla usted mismo, es para exigirle a quien le hizo su página o su sistema que demuestre que pasó una revisión externa",
    ],
    loBueno: [
      "Gratis y de código abierto (licencia Apache 2.0): cualquiera puede revisar lo que hace por dentro",
      "Prueba la aplicación en funcionamiento, desde fuera, como la vería un visitante o un atacante",
      "Puede automatizarse con un plan repetible para revisar el sitio en cada publicación importante",
      "Entrega alertas y reportes que sirven para corregir las fallas encontradas",
    ],
    limitaciones: [
      "La opera un técnico; no es una herramienta para el dueño de negocio sin equipo de TI",
      "Su escaneo activo simula ataques reales: solo debe usarse sobre sistemas propios o con autorización explícita y por escrito, preferiblemente en un ambiente de pruebas",
      "No lo encuentra todo: las zonas con inicio de sesión o flujos especiales pueden requerir configuración y revisión manual",
      "Avisa de posibles fallas, pero no las corrige; cada alerta debe revisarla una persona antes de actuar",
    ],
    veredicto:
      "ZAP es una revisión externa útil y barata para saber si la página o la tienda de su empresa muestra fallas visibles desde internet. No es una garantía de seguridad ni reemplaza una prueba profesional: su valor está en encontrar temprano lo evidente y obligar a corregirlo con criterio humano. En JEFQ lo vemos como una revisión básica que todo proveedor de su sitio debería poder mostrar antes de publicar cambios importantes.",
    fuente: { texto: "Repositorio oficial: github.com/zaproxy/zaproxy", url: "https://github.com/zaproxy/zaproxy" },
  },
];

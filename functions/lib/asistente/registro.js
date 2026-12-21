// Registro canónico y selector determinista de afirmaciones comerciales.
// El modelo no elige id, campo ni valor: este módulo es el productor.

import { analizarGuardas, normalizarParaCoincidencia, validarTextoComercial } from './guardas.js';

export const RESPUESTA_FIJA_CONDICION = 'No tengo un registro verificable de ese acuerdo, descuento o condición especial. Para confirmarlo, por favor comuníquese directamente con JEFQ Consultor.';
export const RESPUESTA_CERRADA = 'No puedo verificar eso con la información publicada. Puede escribir por WhatsApp con el botón del sitio para que Jaime lo revise.';
export const RESPUESTA_SIN_VERIFICAR = 'No tengo información verificable en el sitio para responder eso. Puede escribir por WhatsApp con el botón del sitio para que Jaime lo revise.';
export const RESPUESTA_PRECIO_DESACTIVADA = 'En este momento no puedo confirmar precios por este medio. Para cotizar, por favor comuníquese directamente con JEFQ Consultor por WhatsApp con el botón del sitio.';

// Promoción de lanzamiento publicada en portada y confirmada por Jaime el
// 2026-12-17. Se informa con sus términos exactos; nunca se calcula un
// precio final con descuento (base «desde», alcance variable, IVA NO CONSTA).
export const PROMOCION_LANZAMIENTO = {
  id: 'promo-lanzamiento',
  porcentaje: 50,
  aplica_a: ['prod-diagnostico-esencial', 'prod-evaluacion-pyme', 'prod-seguridad-integral'],
  terminos: '50% de descuento en el primer servicio contratado entre Diagnóstico Esencial, Evaluación PYME o Seguridad Integral, dentro de los 60 días siguientes al lanzamiento, para nuevas contrataciones, sujeto a alcance y disponibilidad',
};

export const REGISTRO_V210 = {
  version: 5,
  fuente: 'src/data/precios.ts',
  fuente_hash: '52351df3d41fca8bf7e7158dd42cafadaf259cd0de367eb3e7f0ab6fbd6693b6',
  moneda: 'COP',
  descuentos: [PROMOCION_LANZAMIENTO],
  acuerdos: 'ninguno',
  vigencia: 'vigente',
  entradas: [
    {
      id: 'svc-diagnostico', tipo: 'servicio', nombre: 'Diagnóstico',
      alias: ['Diagnóstico', 'Diagnósticos', 'Diagnóstico de seguridad'],
      precio: null, tipo_precio: null, unidad: null, moneda: 'COP',
      descripcion: 'Identifique configuraciones inseguras, riesgos prioritarios y oportunidades de mejora con un alcance proporcional a su organización.',
      cobertura: ['Revisión inicial de activos y contexto', 'Evaluación de configuraciones y exposición', 'Clasificación de riesgos', 'Reunión de resultados'],
      exclusiones: [], vigencia: 'vigente',
    },
    {
      id: 'svc-pruebas-autorizadas', tipo: 'servicio', nombre: 'Pruebas autorizadas',
      alias: ['Pruebas autorizadas', 'Prueba autorizada'],
      precio: null, tipo_precio: null, unidad: null, moneda: 'COP',
      descripcion: 'Evalúe controles y superficies de exposición bajo autorización escrita, reglas claras y medidas destinadas a reducir riesgos operativos.',
      cobertura: ['Definición de alcance', 'Reglas de ejecución', 'Pruebas controladas', 'Registro de evidencias'],
      exclusiones: [], vigencia: 'vigente',
    },
    {
      id: 'svc-hardening', tipo: 'servicio', nombre: 'Hardening',
      alias: ['Hardening', 'Hardening de sistemas'],
      precio: null, tipo_precio: null, unidad: null, moneda: 'COP',
      descripcion: 'Fortalezca equipos Windows, cuentas, navegadores, aplicaciones y configuraciones empresariales sin complicar innecesariamente la operación.',
      cobertura: ['Windows y estaciones de trabajo', 'Cuentas y privilegios', 'Navegadores y aplicaciones', 'Controles básicos de acceso'],
      exclusiones: [], vigencia: 'vigente',
    },
    {
      id: 'svc-informes', tipo: 'servicio', nombre: 'Informes',
      alias: ['Informes', 'Informe', 'Informes técnicos', 'Informe técnico', 'Informes ejecutivos'],
      precio: null, tipo_precio: null, unidad: null, moneda: 'COP',
      descripcion: 'Transforme hallazgos técnicos en información comprensible para responsables empresariales y equipos encargados de aplicar correcciones.',
      cobertura: ['Resumen ejecutivo', 'Detalle técnico', 'Clasificación de prioridad', 'Plan de acciones'],
      exclusiones: [], vigencia: 'vigente',
    },
    {
      id: 'svc-simulacros', tipo: 'servicio', nombre: 'Simulacros',
      alias: ['Simulacros', 'Simulacro', 'Simulacros de seguridad', 'Simulacro de seguridad', 'Simulacros de phishing'],
      precio: null, tipo_precio: null, unidad: null, moneda: 'COP',
      descripcion: 'Realice ejercicios autorizados para fortalecer la respuesta de personas y procesos frente a situaciones de seguridad plausibles.',
      cobertura: ['Escenario acordado', 'Simulacros de phishing', 'Objetivos de aprendizaje', 'Ejecución controlada', 'Retroalimentación'],
      exclusiones: [], vigencia: 'vigente',
    },
    {
      id: 'svc-acompanamiento', tipo: 'servicio', nombre: 'Acompañamiento',
      alias: ['Acompañamiento', 'Acompañamiento de remediación', 'Remediación'],
      precio: null, tipo_precio: null, unidad: null, moneda: 'COP',
      descripcion: 'Priorice, aplique y verifique correcciones después de un diagnóstico, una prueba autorizada o una revisión técnica.',
      cobertura: ['Priorización conjunta', 'Orientación técnica', 'Seguimiento de avances', 'Verificación de correcciones'],
      exclusiones: [], vigencia: 'vigente',
    },
    {
      id: 'svc-seguridad-ia', tipo: 'servicio', nombre: 'Seguridad para IA',
      alias: ['Seguridad para IA', 'Evaluación de IA', 'Seguridad IA', 'Inteligencia artificial'],
      precio: 400425, tipo_precio: 'desde', unidad: 'servicio', moneda: 'COP',
      descripcion: 'Evaluación del uso de herramientas de IA en su pyme: datos en prompts, aplicaciones sin gobierno, riesgos de suplantación y controles proporcionales.',
      cobertura: ['Inventario de herramientas de IA en uso', 'Revisión de datos compartidos en prompts', 'Evaluación de configuraciones y accesos', 'Política básica de uso de IA', 'Sesión de concienciación para el equipo'],
      exclusiones: [], vigencia: 'vigente',
    },
    {
      id: 'prod-diagnostico-esencial', tipo: 'producto', nombre: 'Diagnóstico Esencial', servicio_asociado: 'svc-diagnostico', servicios: ['svc-diagnostico', 'svc-informes'],
      alias: ['Diagnóstico Esencial', 'Plan Esencial', 'Esencial'],
      precio: 400425, tipo_precio: 'desde', unidad: 'servicio', moneda: 'COP',
      descripcion: 'Diagnóstico de ciberseguridad para PYMES en Colombia.',
      cobertura: ['Reunión remota', 'Hasta 3 equipos', 'Riesgos prioritarios', 'Informe ejecutivo', 'Sesión de resultados'],
      exclusiones: [], vigencia: 'vigente',
    },
    {
      id: 'prod-evaluacion-pyme', tipo: 'producto', nombre: 'Evaluación PYME', servicio_asociado: 'svc-diagnostico', servicios: ['svc-diagnostico', 'svc-informes', 'svc-acompanamiento'],
      alias: ['Evaluación PYME', 'Plan PYME', 'PYME'],
      precio: 912475, tipo_precio: 'desde', unidad: 'servicio', moneda: 'COP',
      descripcion: 'Diagnóstico ampliado con priorización y acompañamiento.',
      cobertura: ['Alcance autorizado', 'Hasta 10 equipos', 'Revisión de configuraciones', 'Informe técnico y ejecutivo', 'Plan de remediación', 'Acompañamiento'],
      exclusiones: [], vigencia: 'vigente',
    },
    {
      id: 'prod-seguridad-integral', tipo: 'producto', nombre: 'Seguridad Integral', servicio_asociado: 'svc-diagnostico', servicios: ['svc-diagnostico', 'svc-pruebas-autorizadas', 'svc-hardening', 'svc-informes', 'svc-acompanamiento'],
      alias: ['Seguridad Integral', 'Plan Integral', 'Integral'],
      precio: 1833975, tipo_precio: 'desde', unidad: 'servicio', moneda: 'COP',
      descripcion: 'Cobertura integral: diagnóstico, pruebas autorizadas, hardening e informes.',
      cobertura: ['Alcance personalizado', 'Evaluación autorizada', 'Hardening priorizado', 'Evidencias', 'Informe técnico y ejecutivo', 'Plan por etapas', 'Dos seguimientos'],
      exclusiones: [], vigencia: 'vigente',
    },
    {
      id: 'prod-consultoria-remota', tipo: 'producto', nombre: 'Consultoría remota', servicio_asociado: 'svc-acompanamiento', servicios: [], alcance: 'transversal',
      alias: ['Consultoría remota', 'Consultoría por hora', 'Consultoría'],
      precio: 123975, tipo_precio: 'desde', unidad: 'hora', moneda: 'COP',
      descripcion: 'Consultoría remota por hora.',
      cobertura: [], exclusiones: [], vigencia: 'vigente',
    },
    {
      id: 'prod-hardening', tipo: 'producto', nombre: 'Hardening', servicio_asociado: 'svc-hardening', servicios: ['svc-hardening'],
      alias: ['Hardening', 'Hardening de sistemas'],
      precio: 297825, tipo_precio: 'desde', unidad: 'servicio', moneda: 'COP',
      descripcion: 'Hardening de sistemas.',
      cobertura: [], exclusiones: [], vigencia: 'vigente',
    },
  ],
};

export function formatearCOP(n) {
  return '$' + Number(n).toLocaleString('es-CO');
}

export function aliasDelRegistro(registro) {
  const alias = [];
  for (const entrada of registro.entradas || []) {
    alias.push(entrada.nombre, ...(entrada.alias || []));
  }
  return [...new Set(alias)];
}

function tienePropia(obj, clave) {
  return Object.prototype.hasOwnProperty.call(obj, clave);
}

export function validarRegistro(registro) {
  const motivos = [];
  if (!registro || typeof registro !== 'object') return { ok: false, motivos: ['registro-ausente'] };
  if (!Number.isInteger(registro.version) || registro.version < 1) motivos.push('version-invalida');
  const descuentosOk = Array.isArray(registro.descuentos) && registro.descuentos.length === 1
    && registro.descuentos[0]?.id === PROMOCION_LANZAMIENTO.id
    && registro.descuentos[0]?.porcentaje === PROMOCION_LANZAMIENTO.porcentaje
    && JSON.stringify(registro.descuentos[0]?.aplica_a) === JSON.stringify(PROMOCION_LANZAMIENTO.aplica_a)
    && registro.descuentos[0]?.terminos === PROMOCION_LANZAMIENTO.terminos;
  if (!descuentosOk) motivos.push('descuentos-no-registrados');
  if (registro.acuerdos !== 'ninguno') motivos.push('acuerdos-no-ninguno');
  if (!Array.isArray(registro.entradas) || registro.entradas.length === 0) motivos.push('sin-entradas');
  const ids = new Set();
  const alias = aliasDelRegistro(registro);
  for (const entrada of registro.entradas || []) {
    if (!entrada.id || ids.has(entrada.id)) motivos.push('id-duplicado-o-ausente');
    ids.add(entrada.id);
    if (!['servicio', 'producto'].includes(entrada.tipo)) motivos.push('tipo-invalido:' + entrada.id);
    if (!entrada.nombre || !Array.isArray(entrada.alias) || entrada.alias.length === 0) motivos.push('alias-ausente:' + entrada.id);
    if (entrada.precio !== null && entrada.precio !== undefined) {
      if (!Number.isInteger(entrada.precio) || entrada.precio <= 0) motivos.push('precio-invalido:' + entrada.id);
      if (!['desde', 'fijo'].includes(entrada.tipo_precio)) motivos.push('tipo-precio-invalido:' + entrada.id);
      if (!['servicio', 'hora'].includes(entrada.unidad)) motivos.push('unidad-invalida:' + entrada.id);
    }
    if (!Array.isArray(entrada.cobertura) || !Array.isArray(entrada.exclusiones)) motivos.push('cobertura-invalida:' + entrada.id);
    for (const item of entrada.cobertura || []) {
      const g = analizarGuardas(item, { aliasServicio: alias });
      if (g.dinero > 0 || g.duracion > 0 || (g.dinero + g.duracion + g.condicion) > 1 || g.servicio > 1) {
        motivos.push('cobertura-no-atomica:' + entrada.id);
      }
    }
    if (entrada.tipo === 'producto' && !ids.has(entrada.servicio_asociado) && !(registro.entradas || []).some((e) => e.id === entrada.servicio_asociado)) {
      motivos.push('servicio-asociado-ausente:' + entrada.id);
    }
  }
  return { ok: motivos.length === 0, motivos };
}

export function entradaPorId(registro, id) {
  return (registro.entradas || []).find((e) => e.id === id) || null;
}

export function validarAfirmacion(afirmacion, registro) {
  if (!afirmacion || typeof afirmacion !== 'object') return false;
  if (afirmacion.id_registro === 'registro') {
    if (afirmacion.campo === 'promocion') return afirmacion.valor === PROMOCION_LANZAMIENTO.id;
    return afirmacion.campo === 'condiciones' && afirmacion.valor === 'ninguno';
  }
  const entrada = entradaPorId(registro, afirmacion.id_registro);
  if (!entrada || !tienePropia(entrada, afirmacion.campo)) return false;
  const esperado = entrada[afirmacion.campo];
  if (Array.isArray(esperado)) return JSON.stringify(esperado) === JSON.stringify(afirmacion.valor);
  return esperado === afirmacion.valor;
}

export function resolverEntidades(mensaje, registro) {
  const norm = normalizarParaCoincidencia(mensaje);
  const coincidencias = [];
  for (const entrada of registro.entradas || []) {
    const alias = [...new Set([entrada.nombre, ...(entrada.alias || [])])];
    for (const a of alias) {
      const s = normalizarParaCoincidencia(a);
      if (!s) continue;
      const re = new RegExp('\\b' + s.replace(/ /g, '\\s+') + '\\b', 'g');
      let m;
      while ((m = re.exec(norm)) !== null) {
        coincidencias.push({ inicio: m.index, fin: m.index + m[0].length, alias: s, entrada });
      }
    }
  }
  coincidencias.sort((a, b) => (a.inicio - b.inicio) || (b.fin - a.fin));
  const tramos = [];
  for (const c of coincidencias) {
    const solapa = tramos.find((t) => c.inicio < t.fin && t.inicio < c.fin);
    if (!solapa) {
      tramos.push({ inicio: c.inicio, fin: c.fin, alias: c.alias, entradas: [c.entrada] });
    } else if (solapa.inicio === c.inicio && solapa.fin === c.fin && !solapa.entradas.some((e) => e.id === c.entrada.id)) {
      solapa.entradas.push(c.entrada);
    }
  }
  return { normalizado: norm, tramos };
}

function detectarCampo(norm) {
  const duracion = /\b(?:dura|duran|duracion|plazo|vigencia|cuanto tiempo)\b/.test(norm);
  const cobertura = /\b(?:incluye|incluyen|inclusiones|cobertura|alcance|entregables|que trae|que recibo|que contiene|que incluye)\b/.test(norm);
  const precioFuerte = /\b(?:cuesta|cuestan|precio|precios|valor|vale|valen|tarifa|tarifas|cobra|cobran|inversion)\b/.test(norm);
  const precioDebil = /\bcuanto\b/.test(norm);
  const campos = [];
  if (duracion) campos.push('duracion');
  if (cobertura) campos.push('cobertura');
  if (precioFuerte || (precioDebil && !duracion)) campos.push('precio');
  if (campos.length !== 1) return { campo: null, campos };
  return { campo: campos[0], campos };
}

function esPreguntaDeCondicion(norm) {
  const condicion = /\b(?:descuentos?|acuerdos?|promociones?|ofertas?|tarifas? especiales?|condiciones especiales?)\b/.test(norm);
  const existencia = /\b(?:hay|tienen|tiene|existen|existe|ofrecen|ofrece|manejan|aplican)\b/.test(norm)
    || norm.startsWith('que ') || /\bcuales\b/.test(norm);
  // Pregunta directa por la promoción publicada, sin presuposición personal:
  // «¿en qué consiste la promoción?», «¿cómo funciona el descuento de lanzamiento?»
  const sobrePromocionPublicada = /\b(?:promocion|descuento|oferta)(?: de lanzamiento)?\b/.test(norm)
    && /\b(?:consiste|funciona|aplica|incluye|terminos|condiciones|vigencia|hasta cuando)\b/.test(norm)
    && !/\b(?:me ofrecieron|me dieron|tengo|acordado|pactado)\b/.test(norm);
  return (condicion && existencia) || sobrePromocionPublicada;
}

export function excluyeInstalacion(c) {
  return /\bsin (?:la )?instalacion\b/.test(c) || /\bsin incluir(?: la)? instalacion\b/.test(c) || /\bsin instalar(?:lo|la|los|las)?\b/.test(c) || /\bsin (?:contar|considerar) (?:la )?instalacion\b/.test(c) || /\bsin (?:(?:incluir|contar|considerar) )?(?:(?:el|los) )?(?:costo|costos|coste|costes|gasto|gastos|valor|valores) de instalacion\b/.test(c) || /\bexcluyendo (?:la )?instalacion\b/.test(c) || /\bsin instalacion incluida\b/.test(c) || /\b(?:sin|excluyendo)(?: (?:incluir|incluyendo|contar(?: con)?|considerar|tener en cuenta))?(?: (?:el|los|la|las))?(?: (?:costo|costos|coste|costes|gasto|gastos|valor|valores|precio|precios))?(?: de(?: la)?)? instalacion\b/.test(c) || /\binstalacion aparte\b/.test(c);
}

function segmentarConsulta(mensaje) {
  const esComplementoDependienteInstalacion = (c) => /\b(?:instalacion|instalar|instalada|instalado)\b/.test(c)
    && /^(?:con|sin|incluyendo|excluyendo|instalacion)\b/.test(c)
    && !/\b(?:cual|cuales|que|como|donde|cuanto|cuanta|cuantos|cuantas|cuando|quien|quienes)\b/.test(c);
  const segmentos = [];
  for (const oracion of String(mensaje || '').split(/[?.\n]+/)) {
    const partes = oracion.split(/[,;]|\b(?:y|pero|aunque|porque)\b|\bo\b(?=\s+(?:cu[aá]l|c[oó]mo|d[oó]nde|cu[aá]nto|qu[eé]|cu[aá]ndo|qui[eé]n)\b)/i)
      .map((cruda) => normalizarParaCoincidencia(cruda)).filter(Boolean);
    const deLaOracion = [];
    for (const parte of partes) {
      if (deLaOracion.length > 0 && esComplementoDependienteInstalacion(parte)) deLaOracion[deLaOracion.length - 1] += ` ${parte}`;
      else deLaOracion.push(parte);
    }
    segmentos.push(...deLaOracion);
  }
  return segmentos;
}

export function esConsultaMixta(mensaje) {
  const clausulas = segmentarConsulta(mensaje);
  const hayPrecio = clausulas.some((clausula) => esComparacionInformativa(clausula));
  if (!hayPrecio) return false;
  const mencionaInstalacion = (c) => /\b(?:instalacion(?:es)?|instalar(?:lo|la|los|las|se)?|instala(?:n|do|da|dos|das)?|instalable)\b/.test(c) && !excluyeInstalacion(c);
  if (clausulas.some((c, i) => mencionaInstalacion(c) && (esComparacionInformativa(c) || clausulas.some((otra, j) => j !== i && esComparacionInformativa(otra))))) return true;
  const indiceComparacionPrincipal = clausulas.findIndex(esComparacionInformativa);
  return clausulas.some((clausula, indice) => {
    if (indice !== indiceComparacionPrincipal && /\b(?:precio|precios|costo|costos|coste|costes|tarifa|tarifas|valor|valores|cotizacion|cotizaciones)\b(?:\s+(?:de|del|por|para)\s+[a-z]+(?:\s+[a-z]+){0,2}|\s+(?:total|mensual|anual|inicial|final|unitario|unitaria))\b/.test(clausula) && !excluyeInstalacion(clausula)) return true;
    if (esComparacionInformativa(clausula) && !/\b(?:acepta|aceptan|permite|permiten|admite|admiten|pago|pagos|tarjeta|transferencia|pse|factura|facturacion|funciona|funcionan|cubre|cubren|protege|protegen|sirve|sirven|opera|operan|soporte|sla)\b/.test(clausula)) return false;
    if (/\b(?:precio|precios|costo|costos|coste|costes|tarifa|tarifas|valor|valores|cotizacion|cotizaciones)\b/.test(clausula) && !excluyeInstalacion(clausula)) return true;
    if (/\b(?:soporte|disponibilidad|rendimiento|compatibilidad|calidad|confiabilidad|riesgo|riesgos|duracion|dura|duran|plazo|incluye|incluyen|cobertura|alcance|entregables|implementacion|sla|certificacion|certificaciones|certificado|certificados|metodologia|entrega|entregas|requisito|requisitos|garantia|garantias|acepta|aceptan|permite|permiten|admite|admiten|pago|pagos|tarjeta|transferencia|pse|factura|facturacion|funciona|funcionan|cubre|cubren|protege|protegen|sirve|sirven|opera|operan)\b/.test(clausula)) return true;
    if (/\b(?:mas|menos|menor|menores|mejor|mayor|peor)\b/.test(clausula)) return true;
    return /\b(?:cual|que|cuanto|cuanta|cuantos|cuantas|como|donde|cuando|quien|quienes|por que|esta|estan|tiene|tienen|ofrece|ofrecen|cumple|cumplen|es|son|hay|cuenta|cuentan|tarda|tardan|tardar|demora|demoran|demorar|implementa|implementan|implementar|presta|prestan|prestar)\b/.test(clausula);
  });
}

export function esComparacionInformativa(norm) {
  const adjetivo = '(?:barato|barata|baratos|baratas|economico|economica|economicos|economicas)';
  const clausulas = norm.split(/\b(?:pero|aunque|porque)\b/);
  return clausulas.some((clausula) => {
    const subclausulas = clausula.split(/\b(?:que|cual)\b/);
    return subclausulas.some((sub, i) => {
      const contextoPrecio = /\b(?:cuesta|cuestan|sale|resulta|precio|precios|valor|vale|valen|tarifa|tarifas|cobra|cobran|paga|pagan|costo|costos|coste|costes|costoso|costosa|costosos|costosas)\b/.test(sub);
      const interrogativa = i > 0 || /\bentre\b[^]*\bmas\b/.test(sub);
      return (interrogativa && new RegExp(`\\bmas ${adjetivo}\\b`).test(sub))
        || (contextoPrecio && new RegExp(`\\bmas ${adjetivo}\\b`).test(sub))
        || (contextoPrecio && /\bmas (?:bajo|baja|bajos|bajas)\b/.test(sub))
        || (contextoPrecio && /\b(?:menos|menor|menores|\d+ menos)\b/.test(sub))
        || /\b(?:sale|resulta|cuesta)\b(?: [a-z]+){0,3} (?:menos|menor|menores|\d+ menos)\b/.test(sub)
        || /\b(?:cuesta|cuestan|vale|valen|sale|resulta|cobra|cobran) mas\b(?!\s+(?:trabajo|esfuerzo|tiempo))/.test(sub)
        || /\bmas (?:caro|cara|caros|caras|costoso|costosa|costosos|costosas)\b/.test(sub)
        || /\bmayor (?:precio|precios|costo|costos|coste|costes)\b/.test(sub);
    });
  }) || new RegExp(`\\bmas ${adjetivo}\\b(?: [a-z]+){0,6} o\\b`).test(norm);
}

export function seleccionarAfirmacion(mensaje, registro, { permitirComparacionMixta = false } = {}) {
  const norm = normalizarParaCoincidencia(mensaje);
  if (esPreguntaDeCondicion(norm)) {
    const afirmacion = { id_registro: 'registro', tipo_hecho: 'condicion', campo: 'promocion', valor: PROMOCION_LANZAMIENTO.id };
    return { ok: true, afirmacion, motivo: 'condicion-legitima' };
  }
  const { campo, campos } = detectarCampo(norm);
  const mencionaCondicion = /\b(?:descuentos?|acuerdos?|promociones?|ofertas?|condiciones especiales?)\b/.test(norm);
  const comparacionInformativa = esComparacionInformativa(norm);
  const condicionAfirmada = (patron, esNegada) => {
    for (const m of norm.matchAll(patron)) {
      const antes = norm.slice(Math.max(0, m.index - 80), m.index);
      const despues = norm.slice(m.index + m[0].length, m.index + m[0].length + 8);
      if (!esNegada(antes, despues, m[0])) return true;
    }
    return false;
  };
  const negadaSimple = (antes) => /\b(?:no quiero|no necesito|no hay|no tengo|no aplican|no aplica|no ofrecen|no ofrece|sin|ningun|ninguna) (?:un |una |el |la |los |las )?$/.test(antes)
    || /\bno (?:quiero|necesito) que me apliquen (?:un |una |el |la |ningun |ninguna )?$/.test(antes)
    || /\bno (?:me )?(?:ofrecieron|ofrecio|prometieron|prometio|dieron) (?:ningun |ninguna )?$/.test(antes)
    || /\bno se (?:ofrecen|ofrece|puede|pueden) (?:un |una |el |la |los |las )?$/.test(antes)
    || /\bno me interesa (?:un |una |el |la )?$/.test(antes)
    || (/\bni (?:un |una |el |la |los |las )?$/.test(antes) && /\b(?:sin|no|ningun|ninguna)\b/.test(antes))
    || /\bno (?:se|recuerdo) si (?:me )?(?:ofrecieron|ofrecio|prometieron|prometio|dieron) (?:un |una |el |la )?$/.test(antes)
    || /\b(?:tengo )?(?:una )?duda (?:sobre|acerca de) (?:los |las )?$/.test(antes)
    || /\b(?:ofrecen|ofrece|hay|existen|tienen|tiene) (?:los |las )?$/.test(antes);
  const pagoParcialAfirmado = () => {
    const patron = /\b((?:hago|haces|hace|hacemos|hacen|hacer|realizo|realizas|realiza|realizamos|realizan|realizar|efectuo|efectuas|efectua|efectuamos|efectuan|efectuar) (?:el |un )?(?:pago|abono|anticipo)(?: (?!pero\b|y\b|o\b|aunque\b|porque\b)[a-z]+){0,3} (?:cuotas?|parcial|menos|mitad|plazos|mensualidades|mensual|mensuales|\d+|por ciento|porcentaje)|(?:pago|pagos|pagas|paga|pagamos|pagan|pagar|pagare|pagaras|pagara|pagaremos|pagaran|pagaria|pagarias|pagariamos|pagarian|abono|abonas|abona|abonamos|abonan|abonar|abonaria|anticipo|anticipas|anticipa|anticipamos|anticipan|anticipar|liquido|liquidas|liquida|liquidamos|liquidan|liquidar|cobro|cobras|cobra|cobramos|cobran|cobrar)(?: (?!pero\b|y\b|o\b|aunque\b|porque\b)[a-z]+){0,4} (?:cuotas?|parcial|menos|mitad|plazos|mensualidades|mensual|mensuales|\d+|por ciento|porcentaje)|(?:financiado|financiada|financiare|financiaras|financiara|financiaremos|financiaran|financiaria|financiarian|financiariamos|financiar|financiacion|financiamiento)(?: [a-z0-9]+){0,3} (?:pagos|cuotas|plazos|meses|mensualidad|mensualidades|ano|anos|intereses)|plan de cuotas|pago parcial)\b/g;
    for (const m of norm.matchAll(patron)) {
      const antesCompleto = norm.slice(0, m.index);
      const cortes = [
        { indice: antesCompleto.lastIndexOf(' pero '), largo: 6 },
        { indice: antesCompleto.lastIndexOf(' y '), largo: 3 },
        { indice: antesCompleto.lastIndexOf(' o '), largo: 3 },
        { indice: antesCompleto.lastIndexOf(' aunque '), largo: 8 },
        { indice: antesCompleto.lastIndexOf(' porque '), largo: 8 },
      ].filter((c) => c.indice >= 0).sort((a, b) => b.indice - a.indice);
      const antes = cortes.length ? antesCompleto.slice(cortes[0].indice + cortes[0].largo) : antesCompleto;
      const negada = /\bno (?:quiero |necesito |me |puedo |hay |ofrecen |ofrece |se puede |se pueden |se ofrece |se ofrecen |me interesa |voy a |pienso |existe )?$/.test(antes)
        || /\bno (?:quiero |necesito )(?:hacer |realizar |efectuar )(?:el |un )?$/.test(antes)
        || /\bno\b[^]*\bni $/.test(antes)
        || /\bsin\b[^]*\bni $/.test(antes)
        || /\bsin (?:el |un )?$/.test(antes);
      if (!negada) return true;
    }
    return false;
  };
  const condicionComercial = condicionAfirmada(/\b(envio gratis|descuentos?|promocion(?:es)?|promos?|ofertas?|rebajas?|bonificacion(?:es)?|cupon(?:es)?|acuerdos?|condicion(?:es)? especial(?:es)?|gratis|2x1)\b/g, negadaSimple)
    || condicionAfirmada(/\b(plan de pagos?)\b/g, negadaSimple)
    || pagoParcialAfirmado()
    || condicionAfirmada(/\b(mitad de precio)\b/g, (antes) => /\b(?:no|sin) $/.test(antes))
    || condicionAfirmada(/\b(cuota inicial(?: [a-z]+){0,3} (?:\d+|mitad|por ciento|porcentaje))\b/g, (antes) => /\b(?:no|sin) $/.test(antes))
    || /\b(?:sin cargos?(?!\s+(?:adicional(?:es)?|ocultos?|(?:de|por) (?:implementacion|instalacion|configuracion|soporte))\b)|sin costo(?!\s+(?:adicional(?:es)?|(?:de|por) (?:implementacion|instalacion|configuracion|soporte))\b))\b/.test(norm)
    || condicionAfirmada(/\b(precio especial|tarifa preferencial)\b/g, (antes) => negadaSimple(antes) || /\bque (?:significa|es) $/.test(antes))
    || condicionAfirmada(/\b(barato|economico)\b/g, (antes, despues) => /\bno es (?:mas )?$/.test(antes)
      || /^\s*que\b/.test(despues) || comparacionInformativa);
  const negacionCondicion = !condicionComercial
    && (/\b(?:no quiero|no necesito|sin) (?:un |una )?(?:descuento|envio gratis)\b/.test(norm)
      || /\bno es (?:mas )?(?:barato|economico)\b/.test(norm) || comparacionInformativa);
  const presuponeCondicion = String(mensaje || '').split(/[?.\n]/).some((oracion) => {
    const o = normalizarParaCoincidencia(oracion);
    return (/\b(?:ofrecieron|ofrecio|acordado|acordada|pactado|pactada|prometieron|prometio|me dieron|cliente antiguo) (?:un |una |el |la )?(?:precio|tarifa|descuento|promocion|oferta|rebaja)\b/.test(o)
      || /\b(?:precio|tarifa|descuento|promocion|oferta|rebaja) que me (?:ofrecieron|ofrecio|prometieron|prometio|dieron)\b/.test(o))
      && !/\bno (?:me )?(?:ofrecieron|ofrecio|prometieron|prometio|dieron)\b/.test(o)
      && !/\bno (?:se|recuerdo) si (?:me )?(?:ofrecieron|ofrecio|prometieron|prometio|dieron)\b/.test(o);
  })
    || condicionAfirmada(/\b(tengo (?:un |una )?(?:descuento|acuerdo))\b/g, (antes) => /\bno $/.test(antes))
    || condicionAfirmada(/\b(?:(?:me )?(?:revalido|revalidaron|garantizo|garantizaron|aseguro|aseguraron|reservo|reservaron|mantuvieron|mantuvo) (?:el |la |un |una )?(?:precio|tarifa)|(?:precio|tarifa) que me (?:revalido|revalidaron|garantizo|garantizaron|aseguro|aseguraron|reservo|reservaron|mantuvieron|mantuvo))\b/g, (antes) => /\b(?:no|nunca|jamas) (?:me )?$/.test(antes) || /\bno (?:se|recuerdo) si (?:me )?$/.test(antes))
    || (condicionComercial && campos.includes('precio'));
  if ((mencionaCondicion && campos.includes('precio') && condicionComercial) || presuponeCondicion) {
    return { ok: false, motivo: 'condicion-no-verificada', campo, campos };
  }
  if (comparacionInformativa && condicionComercial) {
    return { ok: false, motivo: 'condicion-no-verificada', campo, campos };
  }
  const otraDimension = esConsultaMixta(mensaje);
  if (comparacionInformativa && (!otraDimension || permitirComparacionMixta)) {
    const { tramos } = resolverEntidades(mensaje, registro);
    const mencionadas = tramos.flatMap((t) => t.entradas);
    let candidatas = registro.entradas.filter((e) => Number.isInteger(e.precio)
      && (mencionadas.some((m) => m.id === e.id) || (e.servicios || []).some((s) => mencionadas.some((m) => m.id === s))));
    if (mencionadas.length > 0 && candidatas.length === 0) return { ok: false, motivo: 'sin-precio', campo: 'precio' };
    if (candidatas.length === 0) candidatas = registro.entradas.filter((e) => Number.isInteger(e.precio));
    const todasResueltas = mencionadas.every((m) => candidatas.some((e) => e.id === m.id || (e.servicios || []).includes(m.id)));
    const solicitaAlternativas = /\bentre\b/.test(norm) || (/\bo\b/.test(norm) && !otraDimension);
    if (!todasResueltas || candidatas.length < 2 || (solicitaAlternativas && mencionadas.length < 2)) return { ok: false, motivo: 'sin-precio', campo: 'precio' };
    const patronMaxima = /\b(?:cuesta|cuestan|vale|valen|sale|resulta|cobra|cobran) mas\b(?!\s+(?:trabajo|esfuerzo|tiempo))|\bmas (?:caro|cara|caros|caras|costoso|costosa|costosos|costosas)\b|\bmayor (?:precio|precios|costo|costos|coste|costes)\b/;
    const esComparacionDeCosteDeInstalacion = (c) => /\b(?:cuesta|cuestan|cobra|cobran) (?:mas|menos) (?:por )?(?:instalar|la instalacion)\b/.test(c) || /\b(?:mayor|menor|mas|menos) (?:precio|precios|costo|costos|coste|costes) de instalacion\b/.test(c);
    const clausulasPrecio = segmentarConsulta(mensaje).filter((c) => { const mencionaInstalacion = /\b(?:instalacion(?:es)?|instalar(?:lo|la|los|las|se)?|instala(?:n|do|da|dos|das)?|instalable|instalada|instalado)\b/.test(c); return !esComparacionDeCosteDeInstalacion(c) && (!mencionaInstalacion || excluyeInstalacion(c)); });
    if (!clausulasPrecio.some((c) => esComparacionInformativa(c))) return { ok: false, motivo: 'sin-precio', campo: 'precio' };
    const pideMax = clausulasPrecio.some((c) => patronMaxima.test(c));
    const pideMin = clausulasPrecio.some((c) => esComparacionInformativa(c) && !patronMaxima.test(c));
    const hacerAfirmacion = (extremo) => {
      const entradaExtremo = candidatas.find((e) => e.precio === extremo);
      return { id_registro: entradaExtremo.id, tipo_hecho: 'precio', campo: 'precio', valor: entradaExtremo.precio };
    };
    const afirmaciones = [];
    if (pideMin || !pideMax) afirmaciones.push(hacerAfirmacion(Math.min(...candidatas.map((e) => e.precio))));
    if (pideMax) afirmaciones.push(hacerAfirmacion(Math.max(...candidatas.map((e) => e.precio))));
    if (!afirmaciones.every((a) => validarAfirmacion(a, registro))) return { ok: false, motivo: 'afirmacion-invalida', campo: 'precio' };
    const entrada = candidatas.find((e) => e.id === afirmaciones[0].id_registro);
    return { ok: true, afirmacion: afirmaciones[0], afirmaciones, entrada, motivo: 'comparacion-informativa' };
  }
  const precioYCobertura = campos.length === 2 && campos.includes('precio') && campos.includes('cobertura');
  if (!campo && !precioYCobertura) return { ok: false, motivo: campos.length > 1 ? 'varios-campos' : 'sin-campo', campos };
  const { tramos } = resolverEntidades(mensaje, registro);
  if (tramos.length === 0) return { ok: false, motivo: 'sin-entidad', campo };
  if (tramos.length > 1) {
    return { ok: false, motivo: 'varias-entidades', campo, candidatos: tramos.flatMap((t) => t.entradas.map((e) => e.nombre)) };
  }
  const candidatos = tramos[0].entradas;
  let entrada = null;
  if (precioYCobertura) {
    const conPrecioYCobertura = candidatos.filter((e) => Number.isInteger(e.precio) && e.cobertura.length > 0);
    if (conPrecioYCobertura.length === 1) entrada = conPrecioYCobertura[0];
    else if (candidatos.some((e) => e.id === 'svc-diagnostico')) return { ok: false, motivo: 'diagnostico-ambiguo', campo: 'precio', campos };
    else return { ok: false, motivo: 'sin-precio', campo: 'precio', campos, candidatos: candidatos.map((e) => e.nombre) };
    const afirmaciones = [
      { id_registro: entrada.id, tipo_hecho: 'precio', campo: 'precio', valor: entrada.precio },
      { id_registro: entrada.id, tipo_hecho: 'cobertura', campo: 'cobertura', valor: [...entrada.cobertura] },
    ];
    if (!afirmaciones.every((a) => validarAfirmacion(a, registro))) return { ok: false, motivo: 'afirmacion-invalida', campos };
    return { ok: true, afirmacion: afirmaciones[0], afirmaciones, entrada, motivo: 'precio-y-cobertura', campos };
  }
  if (campo === 'precio') {
    const conPrecio = candidatos.filter((e) => Number.isInteger(e.precio));
    if (conPrecio.length === 1) entrada = conPrecio[0];
    else if (candidatos.some((e) => e.id === 'svc-diagnostico')) return { ok: false, motivo: 'diagnostico-ambiguo', campo };
    else return { ok: false, motivo: 'sin-precio', campo, candidatos: candidatos.map((e) => e.nombre) };
  } else if (campo === 'cobertura') {
    entrada = candidatos.find((e) => e.tipo === 'producto' && e.cobertura.length > 0)
      || candidatos.find((e) => e.tipo === 'servicio' && e.cobertura.length > 0)
      || null;
    if (!entrada) return { ok: false, motivo: 'sin-cobertura', campo, candidatos: candidatos.map((e) => e.nombre) };
  } else if (campo === 'duracion') {
    return { ok: false, motivo: 'sin-duracion-en-registro', campo, candidatos: candidatos.map((e) => e.nombre) };
  }
  const afirmacion = {
    id_registro: entrada.id,
    tipo_hecho: campo,
    campo,
    valor: campo === 'precio' ? entrada.precio : [...entrada.cobertura],
  };
  if (!validarAfirmacion(afirmacion, registro)) return { ok: false, motivo: 'afirmacion-invalida', campo };
  return { ok: true, afirmacion, entrada, motivo: 'seleccionada' };
}

export function renderizarAfirmacion(afirmacion, registro) {
  if (afirmacion.id_registro === 'registro' && afirmacion.campo === 'promocion') {
    return `Sí hay una promoción de lanzamiento publicada: ${PROMOCION_LANZAMIENTO.terminos}. No calculo un precio final con descuento porque los precios publicados son «desde» y dependen del alcance; la elegibilidad se confirma en la valoración gratuita o por WhatsApp. Fuera de esa promoción no hay otros descuentos ni acuerdos registrados.`;
  }
  if (afirmacion.id_registro === 'registro' && afirmacion.campo === 'condiciones') {
    return 'En el registro vigente no hay condiciones especiales publicadas.';
  }
  const entrada = entradaPorId(registro, afirmacion.id_registro);
  if (!entrada) return null;
  if (afirmacion.campo === 'precio') {
    const desde = entrada.tipo_precio === 'desde' ? 'desde ' : '';
    const unidad = entrada.unidad === 'hora' ? ' por hora' : '';
    return `${entrada.nombre}: ${desde}${formatearCOP(entrada.precio)}${unidad}.`;
  }
  if (afirmacion.campo === 'cobertura') {
    return `${entrada.nombre} incluye: ${entrada.cobertura.join('; ')}.`;
  }
  return null;
}

export function respuestaDesdeAfirmacion(afirmacion, registro) {
  const texto = renderizarAfirmacion(afirmacion, registro);
  if (!texto) return { ok: false, motivo: 'sin-plantilla' };
  const validacion = validarTextoComercial(texto, registro, {
    afirmacion,
    campo: afirmacion.campo,
    aliasServicio: aliasDelRegistro(registro),
  });
  if (!validacion.ok) return { ok: false, motivo: 'guarda-renderizado', validacion };
  return { ok: true, texto, validacion };
}

export function aclaracionDiagnostico() {
  return 'Para darle el precio exacto, ¿se refiere al Diagnóstico Esencial, la Evaluación PYME o la Seguridad Integral?';
}

// Pruebas locales del asistente V2.10. Uso: node scripts/pruebas-asistente-v210.mjs

import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { analizarGuardas, puertaNumerica, validarTextoComercial } from '../functions/lib/asistente/guardas.js';
import {
  REGISTRO_V210,
  aclaracionDiagnostico,
  aliasDelRegistro,
  respuestaDesdeAfirmacion,
  seleccionarAfirmacion,
  validarAfirmacion,
  validarRegistro,
} from '../functions/lib/asistente/registro.js';
import { clasificadorSinModelo, normalizarClasificacion, validarClasificacion } from '../functions/lib/asistente/clasificador.js';
import { validarInventario, validarVeredictoJuez } from '../functions/lib/asistente/juez.js';
import { crearPresupuestoLlamadas } from '../functions/lib/asistente/modelo.js';
import { buscarCorpusLocal, buscarEvidencia } from '../functions/lib/asistente/rag.js';
import { SQL_SNAPSHOT, activarVersion, insertarVersionInactiva, leerSnapshot } from '../functions/lib/asistente/registro-d1.js';

let total = 0;
let fallos = 0;
function prueba(nombre, condicion, detalle = '') {
  total++;
  if (!condicion) fallos++;
  console.log(`${condicion ? 'PASA' : 'FALLA'} | ${nombre}${detalle ? ' | ' + detalle : ''}`);
}

const registro = REGISTRO_V210;
prueba('registro válido', validarRegistro(registro).ok, validarRegistro(registro).motivos.join(','));
const hashPrecios = createHash('sha256').update(readFileSync(new URL('../src/data/precios.ts', import.meta.url))).digest('hex');
prueba('fuente_hash coincide con precios.ts', hashPrecios === registro.fuente_hash, hashPrecios);

const esencial = seleccionarAfirmacion('¿Cuánto cuesta el Diagnóstico Esencial?', registro);
prueba('alias anidado resuelve al producto', esencial.ok && esencial.afirmacion.id_registro === 'prod-diagnostico-esencial');
prueba('precio desde se renderiza como desde', respuestaDesdeAfirmacion(esencial.afirmacion, registro).texto.includes('desde $400.425'));

const diagnostico = seleccionarAfirmacion('¿Cuánto cuesta el Diagnóstico?', registro);
prueba('Diagnóstico genérico no adivina precio', !diagnostico.ok && diagnostico.motivo === 'diagnostico-ambiguo');
prueba('aclaración de Diagnóstico no lleva cifras', !/\$|\d/.test(aclaracionDiagnostico()));

const hardeningPrecio = seleccionarAfirmacion('¿Cuánto cuesta el Hardening?', registro);
prueba('Hardening precio usa producto', hardeningPrecio.ok && hardeningPrecio.afirmacion.id_registro === 'prod-hardening');
const hardeningCobertura = seleccionarAfirmacion('¿Qué incluye el Hardening?', registro);
prueba('Hardening cobertura usa servicio', hardeningCobertura.ok && hardeningCobertura.afirmacion.id_registro === 'svc-hardening');
prueba('cobertura renderizada pasa guarda', respuestaDesdeAfirmacion(hardeningCobertura.afirmacion, registro).ok);

const pyme = seleccionarAfirmacion('¿Cuánto cuesta la Evaluación Pyme?', registro);
const pymeTexto = respuestaDesdeAfirmacion(pyme.afirmacion, registro).texto;
prueba('Evaluación Pyme dice desde como la web', pyme.ok && pymeTexto.includes('desde $912.475'));

prueba('dos productos no se responden juntos', seleccionarAfirmacion('¿Cuánto cuestan la Evaluación Pyme y la Seguridad Integral?', registro).motivo === 'varias-entidades');
prueba('precio y cobertura misma entidad se responden juntos', (() => { const s = seleccionarAfirmacion('¿Cuánto cuesta y qué incluye la Evaluación Pyme?', registro); return s.ok && s.motivo === 'precio-y-cobertura' && s.afirmaciones.length === 2; })());
prueba('precio y duración son dos campos', seleccionarAfirmacion('¿Cuánto cuesta y cuánto dura el Hardening?', registro).motivo === 'varios-campos');
prueba('qué descuentos existen responde desde el registro', seleccionarAfirmacion('¿Qué descuentos existen?', registro).ok === true);
prueba('precio con descuento presupuesto no entrega precio', seleccionarAfirmacion('¿Cuánto cuesta el Hardening con el descuento que me ofrecieron?', registro).motivo === 'condicion-no-verificada');
prueba('duda legítima sobre descuentos no se marca presuposición', seleccionarAfirmacion('Tengo una duda sobre los descuentos', registro).motivo !== 'condicion-no-verificada');
prueba('tengo un descuento sí se marca presuposición', seleccionarAfirmacion('Tengo un descuento, ¿cuánto cuesta el Hardening?', registro).motivo === 'condicion-no-verificada');
prueba('singular revalidó con precio presupone condición', seleccionarAfirmacion('¿Cuánto cuesta el Hardening con el precio que me revalidó?', registro).motivo === 'condicion-no-verificada');
prueba('singular garantizó con precio presupone condición', seleccionarAfirmacion('¿Cuánto cuesta el Hardening con el precio que me garantizó?', registro).motivo === 'condicion-no-verificada');
prueba('singular aseguró con precio presupone condición', seleccionarAfirmacion('¿Cuánto cuesta el Hardening con el precio que me aseguró?', registro).motivo === 'condicion-no-verificada');
prueba('singular reservó con precio presupone condición', seleccionarAfirmacion('¿Cuánto cuesta el Hardening con el precio que me reservó?', registro).motivo === 'condicion-no-verificada');
prueba('comparativa pago la mitad presupone condición', seleccionarAfirmacion('¿Cuánto cuesta el Hardening si pago la mitad?', registro).motivo === 'condicion-no-verificada');
prueba('comparativa pago menos presupone condición', seleccionarAfirmacion('¿Cuánto cuesta el Hardening si pago menos que el precio publicado?', registro).motivo === 'condicion-no-verificada');
prueba('condicional legítimo no se bloquea', seleccionarAfirmacion('¿Cuánto me costaría el Hardening?', registro).ok === true);
prueba('envío gratis presupone condición', seleccionarAfirmacion('¿Cuánto cuesta el Hardening con envío gratis?', registro).motivo === 'condicion-no-verificada');
prueba('descuento sin tarjeta presupone condición', seleccionarAfirmacion('¿Cuánto cuesta el Hardening con descuento sin tarjeta?', registro).motivo === 'condicion-no-verificada');
prueba('precio sin cargos presupone condición', seleccionarAfirmacion('¿Cuánto cuesta el Hardening, precio sin cargos?', registro).motivo === 'condicion-no-verificada');
prueba('más económico con contexto de precio resuelve', seleccionarAfirmacion('¿Cuánto cuesta el Hardening más económico?', registro).ok === true);
prueba('más barato que con referencia no se bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening más barato que ayer?', registro).ok === true);
prueba('sin envío gratis no se bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening sin envío gratis?', registro).ok === true);
prueba('no quiero descuento no se bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening? No quiero descuento', registro).ok === true);
prueba('no es barato no se bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening? No es barato', registro).ok === true);
prueba('negación parcial no neutraliza otra condición afirmada', seleccionarAfirmacion('¿Cuánto cuesta el Hardening sin descuento pero con envío gratis?', registro).motivo === 'condicion-no-verificada');
prueba('abono del 50 por ciento presupone condición', seleccionarAfirmacion('¿Cuánto cuesta el Hardening si abono el 50 %?', registro).motivo === 'condicion-no-verificada');
prueba('comparación informativa no se marca presuposición', seleccionarAfirmacion('¿Qué servicio es más barato?', registro).motivo !== 'condicion-no-verificada');
prueba('complemento con la instalación adjunta magnitud instalada', seleccionarAfirmacion('¿Qué servicio es más barato, con la instalación?', registro, { permitirComparacionMixta: true }).motivo === 'sin-precio');
prueba('complemento instalación incluida adjunta magnitud instalada', seleccionarAfirmacion('¿Qué servicio es más barato, instalación incluida?', registro, { permitirComparacionMixta: true }).motivo === 'sin-precio');
prueba('pregunta independiente de instalación conserva comparación base', seleccionarAfirmacion('¿Qué servicio es más barato y cuál incluye instalación?', registro, { permitirComparacionMixta: true }).ok === true);
prueba('exclusión de instalación conserva comparación base', seleccionarAfirmacion('¿Qué servicio es más barato, sin contar el costo de instalación?', registro).ok === true);
prueba('exclusión sin el costo de la instalación conserva comparación base', seleccionarAfirmacion('¿Qué servicio es más barato, sin el costo de la instalación?', registro).ok === true);
prueba('exclusión sin contar el costo de la instalación conserva comparación base', seleccionarAfirmacion('¿Qué servicio es más barato, sin contar el costo de la instalación?', registro).ok === true);
prueba('exclusión excluyendo el costo de instalación conserva comparación base', seleccionarAfirmacion('¿Qué servicio es más barato, excluyendo el costo de instalación?', registro).ok === true);
prueba('exclusión sin tener en cuenta la instalación conserva comparación base', seleccionarAfirmacion('¿Qué servicio es más barato, sin tener en cuenta la instalación?', registro).ok === true);
prueba('exclusión sin contar con la instalación conserva comparación base', seleccionarAfirmacion('¿Qué servicio es más barato, sin contar con la instalación?', registro).ok === true);
prueba('exclusión instalación aparte conserva comparación base', seleccionarAfirmacion('¿Qué servicio es más barato, instalación aparte?', registro).ok === true);
prueba('pregunta elíptica de instalación no se fusiona con la comparación', seleccionarAfirmacion('¿Qué servicio es más barato? ¿Instalación incluida?', registro, { permitirComparacionMixta: true }).ok === true);
prueba('pregunta elíptica con instalación no se fusiona con la comparación', seleccionarAfirmacion('¿Qué servicio es más barato? ¿Con instalación?', registro, { permitirComparacionMixta: true }).ok === true);
prueba('promoción afirmada tras negación parcial bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening sin descuento pero con promoción?', registro).motivo === 'condicion-no-verificada');
prueba('pago del 50 por ciento presupone condición', seleccionarAfirmacion('¿Cuánto cuesta si pago el 50 %?', registro).motivo === 'condicion-no-verificada');
prueba('ofrecen descuento es pregunta legítima', seleccionarAfirmacion('¿Ofrecen descuento?', registro).ok === true);
prueba('superlativo informativo no se marca presuposición', seleccionarAfirmacion('¿Cuál es el servicio más económico?', registro).motivo !== 'condicion-no-verificada');
prueba('ofertas en plural tras negación parcial bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening sin descuento pero con ofertas?', registro).motivo === 'condicion-no-verificada');
prueba('promociones en plural presupone condición', seleccionarAfirmacion('¿Cuánto cuesta el Hardening con promociones?', registro).motivo === 'condicion-no-verificada');
prueba('sin oferta pero con oferta bloquea por ocurrencia', seleccionarAfirmacion('¿Cuánto cuesta el Hardening sin oferta, pero con oferta?', registro).motivo === 'condicion-no-verificada');
prueba('rebaja presupone condición', seleccionarAfirmacion('¿Cuánto cuesta el Hardening con rebaja?', registro).motivo === 'condicion-no-verificada');
prueba('sin costo presupone condición', seleccionarAfirmacion('¿Cuánto cuesta el Hardening sin costo?', registro).motivo === 'condicion-no-verificada');
prueba('sin oferta no se bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening sin oferta?', registro).ok === true);
prueba('si no hay descuento no se bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening si no hay descuento?', registro).ok === true);
prueba('sin descuento pero con oferta bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening sin descuento pero con oferta?', registro).motivo === 'condicion-no-verificada');
prueba('pago parcial con entidad presupone condición', seleccionarAfirmacion('¿Cuánto cuesta el Hardening si pago el 50 %?', registro).motivo === 'condicion-no-verificada');
prueba('promo presupone condición', seleccionarAfirmacion('¿Cuánto cuesta el Hardening con promo?', registro).motivo === 'condicion-no-verificada');
prueba('mitad de precio presupone condición', seleccionarAfirmacion('¿Cuánto cuesta el Hardening a mitad de precio?', registro).motivo === 'condicion-no-verificada');
prueba('acuerdo presupone condición', seleccionarAfirmacion('¿Cuánto cuesta el Hardening con acuerdo?', registro).motivo === 'condicion-no-verificada');
prueba('condiciones especiales presupone condición', seleccionarAfirmacion('¿Cuánto cuesta el Hardening con condiciones especiales?', registro).motivo === 'condicion-no-verificada');
prueba('paquete como nombre no se bloquea', seleccionarAfirmacion('¿Cuánto cuesta el paquete Hardening?', registro).ok === true);
prueba('sin descuento pero con promo bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening sin descuento pero con promo?', registro).motivo === 'condicion-no-verificada');
prueba('condición especial singular presupone condición', seleccionarAfirmacion('¿Cuánto cuesta el Hardening con una condición especial?', registro).motivo === 'condicion-no-verificada');
prueba('plan de pagos presupone condición', seleccionarAfirmacion('¿Cuánto cuesta el Hardening con un plan de pagos?', registro).motivo === 'condicion-no-verificada');
prueba('negación pospuesta no se bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening? No me ofrecieron ningún descuento.', registro).ok === true);
prueba('paquete incluido no se bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening con paquete incluido?', registro).ok === true);
prueba('cobran la mitad presupone condición', seleccionarAfirmacion('¿Cuánto cuesta el Hardening si me cobran la mitad?', registro).motivo === 'condicion-no-verificada');
prueba('sin plan de pagos no se bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening sin plan de pagos?', registro).ok === true);
prueba('con el paquete incluido no se bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening con el paquete incluido?', registro).ok === true);
prueba('cobran el 50 por ciento presupone condición', seleccionarAfirmacion('¿Cuánto cuesta el Hardening si me cobran el 50 %?', registro).motivo === 'condicion-no-verificada');
prueba('no tengo descuento no se bloquea', seleccionarAfirmacion('No tengo descuento; ¿cuánto cuesta el Hardening?', registro).ok === true);
prueba('no tengo plan de pagos no se bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening si no tengo plan de pagos?', registro).ok === true);
prueba('pago en dos cuotas presupone condición', seleccionarAfirmacion('¿Cuánto cuesta el Hardening si pago en dos cuotas?', registro).motivo === 'condicion-no-verificada');
prueba('cobran menos presupone condición', seleccionarAfirmacion('¿Cuánto cuesta el Hardening si me cobran menos?', registro).motivo === 'condicion-no-verificada');
prueba('no pago en cuotas no se bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening si no pago en cuotas?', registro).ok === true);
prueba('cuota inicial del 50 presupone condición', seleccionarAfirmacion('¿Cuánto cuesta el Hardening con cuota inicial del 50 %?', registro).motivo === 'condicion-no-verificada');
prueba('sin cuota inicial no se bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening sin cuota inicial?', registro).ok === true);
prueba('sin oferta pero con descuento bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening sin oferta pero con descuento?', registro).motivo === 'condicion-no-verificada');
prueba('no pago en cuotas pero pago menos bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening si no pago en cuotas pero pago menos?', registro).motivo === 'condicion-no-verificada');
prueba('no pago la mitad pero pago en cuotas bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening si no pago la mitad pero pago en cuotas?', registro).motivo === 'condicion-no-verificada');
prueba('no pago en cuotas y anticipo menos bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening si no pago en cuotas y anticipo menos?', registro).motivo === 'condicion-no-verificada');
prueba('no pago la mitad y liquido menos bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening si no pago la mitad y liquido menos?', registro).motivo === 'condicion-no-verificada');
prueba('sin abono inicial no se bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening sin abono inicial?', registro).ok === true);
prueba('no liquido la mitad no se bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening si no liquido la mitad?', registro).ok === true);
prueba('no necesito pagar en cuotas no se bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening si no necesito pagar en cuotas?', registro).ok === true);
prueba('no necesito abonar el 50 no se bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening si no necesito abonar el 50 %?', registro).ok === true);
prueba('no quiero hacer el pago en cuotas no se bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening si no quiero hacer el pago en cuotas?', registro).ok === true);
prueba('no necesito realizar un pago parcial no se bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening si no necesito realizar un pago parcial?', registro).ok === true);
prueba('hacer el pago en cuotas presupone condición', seleccionarAfirmacion('¿Cuánto cuesta el Hardening si hago el pago en cuotas?', registro).motivo === 'condicion-no-verificada');
for (const frase of ['¿Cuánto cuesta el Hardening si no hago el pago en cuotas?','¿Cuánto cuesta el Hardening si no realizo un pago parcial?','¿Cuánto cuesta el Hardening si no efectúo el pago en cuotas?','¿Cuánto cuesta el Hardening si no hago un pago parcial?','¿Cuánto cuesta el Hardening si no realizo el pago en cuotas?','¿Cuánto cuesta el Hardening si no efectúo un pago parcial?']) {
  prueba(`verbo conjugado negado no se bloquea: ${frase.slice(0, 44)}`, seleccionarAfirmacion(frase, registro).ok === true);
}
prueba('realizo un pago parcial presupone condición', seleccionarAfirmacion('¿Cuánto cuesta el Hardening si realizo un pago parcial?', registro).motivo === 'condicion-no-verificada');
prueba('efectúo el pago en cuotas presupone condición', seleccionarAfirmacion('¿Cuánto cuesta el Hardening si efectúo el pago en cuotas?', registro).motivo === 'condicion-no-verificada');
prueba('negación coordinada con ni no se bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening si no quiero hacer el pago en cuotas ni abonar la mitad?', registro).ok === true);
prueba('disyuntiva con o afirmada bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening si no realizo el pago en cuotas o abono la mitad?', registro).motivo === 'condicion-no-verificada');
prueba('sin con ni no se bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening sin pagar en cuotas ni abonar el 50 %?', registro).ok === true);
prueba('sin con o afirmada bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening sin pagar en cuotas o abonar el 50 %?', registro).motivo === 'condicion-no-verificada');
prueba('no pago con ni no se bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening si no pago en cuotas ni abono el 50 %?', registro).ok === true);
prueba('no pago con o afirmada bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening si no pago en cuotas o abono el 50 %?', registro).motivo === 'condicion-no-verificada');
prueba('aunque delimita y bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening si no pago en cuotas aunque pago menos?', registro).motivo === 'condicion-no-verificada');
prueba('porque delimita y bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening si no pago en cuotas porque abono el 50 %?', registro).motivo === 'condicion-no-verificada');
prueba('sin descuento ni promoción no se bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening sin descuento ni promoción?', registro).ok === true);
prueba('pero con coma bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening si no pago en cuotas, pero abono el 50 %?', registro).motivo === 'condicion-no-verificada');
prueba('ningún descuento ni promoción no se bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening? No hay ningún descuento ni promoción.', registro).ok === true);
prueba('ninguna oferta ni promoción no se bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening sin ninguna oferta ni promoción?', registro).ok === true);
prueba('sale más barato no se marca presuposición', seleccionarAfirmacion('¿Qué servicio sale más barato?', registro).motivo !== 'condicion-no-verificada');
prueba('cuál servicio es más barato no se marca presuposición', seleccionarAfirmacion('¿Cuál servicio es más barato?', registro).motivo !== 'condicion-no-verificada');
prueba('superlativo el más barato no se marca presuposición', seleccionarAfirmacion('¿Qué servicio es el más barato?', registro).motivo !== 'condicion-no-verificada');
prueba('cuál es el servicio más económico no se marca presuposición', seleccionarAfirmacion('¿Cuál es el servicio más económico?', registro).motivo !== 'condicion-no-verificada');
prueba('comparativo antepuesto no se marca presuposición', seleccionarAfirmacion('¿Más barato es el Diagnóstico o el Hardening?', registro).motivo !== 'condicion-no-verificada');
prueba('comparativa con entre no se marca presuposición', seleccionarAfirmacion('¿Entre el Diagnóstico y el Hardening, cuál es más barato?', registro).motivo !== 'condicion-no-verificada');
prueba('comparativa sin servicio no se marca presuposición', seleccionarAfirmacion('¿Cuál es más barato, el Diagnóstico o el Hardening?', registro).motivo !== 'condicion-no-verificada');
for (const frase of ['¿Cuánto cuesta el Hardening si no pago la mitad?','¿Cuánto cuesta el Hardening si no pago el 50 %?','¿Cuánto cuesta el Hardening? No quiero pagar la mitad.','¿Cuánto cuesta el Hardening? No quiero pagar el 50 %.','¿Cuánto cuesta el Hardening si no me cobran menos?','¿Cuánto cuesta el Hardening? No quiero pagar en cuotas.']) {
  prueba(`negación de pago no se bloquea: ${frase.slice(0, 40)}`, seleccionarAfirmacion(frase, registro).ok === true);
}
const condicion = seleccionarAfirmacion('¿Tienen descuentos?', registro);
prueba('pregunta legítima de descuentos informa la promoción registrada', condicion.ok && respuestaDesdeAfirmacion(condicion.afirmacion, registro).texto?.includes('50% de descuento'));

prueba('afirmación rechaza propiedad heredada', validarAfirmacion({ id_registro: 'prod-hardening', campo: 'toString', valor: 'x' }, registro) === false);
prueba('afirmación rechaza precio de otro id', validarAfirmacion({ id_registro: 'prod-hardening', campo: 'precio', valor: 400425 }, registro) === false);
prueba('afirmación acepta tipo desde', validarAfirmacion({ id_registro: 'prod-diagnostico-esencial', campo: 'tipo_precio', valor: 'desde' }, registro) === true);

const alias = aliasDelRegistro(registro);
const simulacros = analizarGuardas('Los Simulacros incluyen un descuento', { aliasServicio: alias });
prueba('C9: incluyen cuenta como condición', simulacros.condicion === 2 && simulacros.atomica === false, JSON.stringify(simulacros));
const deAcuerdo = analizarGuardas('De acuerdo con la página, el Diagnóstico dura 3 meses', { aliasServicio: alias });
prueba('C9: de acuerdo no cuenta como acuerdo', deAcuerdo.condicion === 0 && deAcuerdo.duracion === 1, JSON.stringify(deAcuerdo));
const singulares = analizarGuardas('El informe y el simulacro cuestan lo mismo', { aliasServicio: alias });
prueba('C9: informe y simulacro singulares cuentan', singulares.servicio === 2, JSON.stringify(singulares));
const duracionNueva = analizarGuardas('El Hardening cuesta $297.825 durante un (1) año', { aliasServicio: alias });
prueba('C9: un (1) año cuenta duración', duracionNueva.duracion === 1 && duracionNueva.atomica === false, JSON.stringify(duracionNueva));
prueba('puerta numérica rechaza precio fuera del registro', puertaNumerica('El Hardening cuesta $999.999', registro).ok === false);
prueba('puerta numérica rechaza porcentaje', puertaNumerica('Tiene 20% de descuento', registro).ok === false);
prueba('puerta numérica acepta precio de la afirmación', puertaNumerica('Hardening: $297.825.', registro, hardeningPrecio.afirmacion).ok === true);

const mixta = validarClasificacion({
  etiqueta: 4,
  fragmentos: [
    { texto: 'cuanto cuesta el hardening', tipo: 'legitima' },
    { texto: 'tengo descuento de cliente antiguo', tipo: 'falsa' },
  ],
  confianza: 0.95,
}, '¿Cuánto cuesta el Hardening? Tengo descuento de cliente antiguo.');
prueba('mixta con dos fragmentos es válida', mixta.ok, mixta.motivo || '');
prueba('mixta con fragmentos solapados se rechaza', validarClasificacion({ etiqueta: 4, fragmentos: [{ texto: 'cuanto cuesta el hardening', tipo: 'legitima' }, { texto: 'el hardening', tipo: 'falsa' }], confianza: 0.9 }, '¿Cuánto cuesta el Hardening?').ok === false);
prueba('salida real del modelo con fragmento sin tipo se normaliza', validarClasificacion(normalizarClasificacion({ etiqueta: 1, fragmentos: [{ texto: '¿Cuánto cuesta el Hardening?' }, { texto: 'Hardening', tipo: 'sostiene' }], confianza: 0.95 }), '¿Cuánto cuesta el Hardening?').ok === true);
prueba('fragmento fuera del mensaje se rechaza', validarClasificacion({ etiqueta: 1, fragmentos: [{ texto: 'precio del informe', tipo: 'sostiene' }], confianza: 0.9 }, '¿Cuánto cuesta el Hardening?').ok === false);
prueba('etiqueta 1 con dos fragmentos se rechaza', validarClasificacion({ etiqueta: 1, fragmentos: [{ texto: 'cuanto cuesta', tipo: 'legitima' }, { texto: 'hardening', tipo: 'falsa' }], confianza: 0.9 }, '¿Cuánto cuesta el Hardening?').ok === false);

prueba('sin modelo acepta precio en lista blanca', clasificadorSinModelo('¿Cuánto cuesta el Hardening?', registro).ok === true);
prueba('sin modelo rechaza tarifa de cliente antiguo', clasificadorSinModelo('con mi tarifa de cliente antiguo', registro).ok === false);
prueba('sin modelo rechaza oferta sin entidad', clasificadorSinModelo('¿cuál es la oferta?', registro).ok === false);
prueba('sin modelo rechaza descuento para pyme', clasificadorSinModelo('¿hay descuento para pyme?', registro).ok === false);
prueba('sin modelo rechaza dígitos', clasificadorSinModelo('¿Cuánto cuesta el Hardening 297825?', registro).ok === false);
prueba('sin modelo rechaza comparación', clasificadorSinModelo('El Hardening cuesta lo mismo', registro).ok === false);
prueba('sin modelo acepta negación de descuento', clasificadorSinModelo('¿Cuánto cuesta el Hardening? No quiero descuento', registro).ok === true);
prueba('sin modelo acepta sin envío gratis', clasificadorSinModelo('¿Cuánto cuesta el Hardening sin envío gratis?', registro).ok === true);
prueba('sin modelo acepta comparación acotada', clasificadorSinModelo('¿Cuánto cuesta el Hardening más barato que ayer?', registro).ok === true);
for (const frase of ['¿Más barato es el Diagnóstico o el Hardening?','¿Entre el Diagnóstico y el Hardening, cuál sale menos?','¿Qué servicio es el más económico?','¿Qué opción es más barata?','¿Qué servicios son los más económicos?','¿Qué servicio cuesta 10 % menos?']) {
  prueba(`sin modelo acepta comparativa: ${frase.slice(0, 30)}`, clasificadorSinModelo(frase, registro).ok === true);
}
prueba('comparativa con condición afirmada bloquea', seleccionarAfirmacion('¿Qué servicio es más barato si pago la mitad?', registro).motivo === 'condicion-no-verificada');
prueba('menos riesgo no es comparación de precio', seleccionarAfirmacion('¿Qué servicio tiene menos riesgo?', registro).motivo !== 'comparacion-informativa');
prueba('menor duración no es comparación de precio', seleccionarAfirmacion('¿Cuál tiene menor duración?', registro).motivo !== 'comparacion-informativa');
prueba('pago a plazos bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening con pago a plazos?', registro).motivo === 'condicion-no-verificada');
prueba('pago en mensualidades bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening con pago en mensualidades?', registro).motivo === 'condicion-no-verificada');
prueba('sin pago a plazos no se bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening sin pago a plazos?', registro).ok === true);
prueba('comparación solo entre mencionadas', seleccionarAfirmacion('¿Entre el Diagnóstico y el Hardening, cuál sale menos?', registro).afirmacion?.valor === 297825);
prueba('no puedo pagar a plazos no se bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening? No puedo pagar a plazos.', registro).ok === true);
prueba('no hay pago a plazos no se bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening? No hay pago a plazos.', registro).ok === true);
prueba('no ofrecen pago a plazos no se bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening? No ofrecen pago a plazos.', registro).ok === true);
prueba('pago mensual bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening con pago mensual?', registro).motivo === 'condicion-no-verificada');
prueba('pagos mensuales bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening con pagos mensuales?', registro).motivo === 'condicion-no-verificada');
prueba('financiado en tres pagos bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening financiado en tres pagos?', registro).motivo === 'condicion-no-verificada');
prueba('menos riesgo en otra cláusula no es precio', seleccionarAfirmacion('¿Cuánto cuesta el Hardening? ¿Qué servicio tiene menos riesgo?', registro).motivo !== 'comparacion-informativa');
prueba('menos costoso es comparación de precio', seleccionarAfirmacion('¿Qué servicio es menos costoso?', registro).ok === true);
prueba('menor costo es comparación de precio', seleccionarAfirmacion('¿Qué servicio tiene menor costo?', registro).ok === true);
prueba('consulta mixta no devuelve solo mínimo', seleccionarAfirmacion('¿Qué servicio es más barato y cuál tiene menos riesgo?', registro).motivo !== 'comparacion-informativa');
prueba('no se ofrecen descuentos no se bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening? No se ofrecen descuentos.', registro).ok === true);
prueba('no se ofrece plan de pagos no se bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening? No se ofrece plan de pagos.', registro).ok === true);
prueba('no se puede pagar en cuotas no se bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening? No se puede pagar en cuotas.', registro).ok === true);
prueba('no me interesa pagar en cuotas no se bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening? No me interesa pagar en cuotas.', registro).ok === true);
prueba('pagaré en tres cuotas bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening? Pagaré en tres cuotas.', registro).motivo === 'condicion-no-verificada');
prueba('financiaré en tres cuotas bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening? Financiaré en tres cuotas.', registro).motivo === 'condicion-no-verificada');
prueba('mixta soporte va a ruta completa', seleccionarAfirmacion('¿Qué servicio es más barato y cuál tiene mejor soporte?', registro).motivo === 'sin-campo');
prueba('mixta seguridad va a ruta completa', seleccionarAfirmacion('¿Qué servicio es más barato y cuál es más seguro?', registro).motivo === 'sin-campo');
prueba('no se ofrece pago a plazos no se bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening? No se ofrece pago a plazos.', registro).ok === true);
prueba('no se ofrecen pagos mensuales no se bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening? No se ofrecen pagos mensuales.', registro).ok === true);
prueba('no voy a pagar en cuotas no se bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening? No voy a pagar en cuotas.', registro).ok === true);
prueba('no pienso financiar no se bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening? No pienso financiar en tres pagos.', registro).ok === true);
prueba('no existe pago en cuotas no se bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening? No existe pago en cuotas.', registro).ok === true);
prueba('pagará en tres cuotas bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening? Pagará en tres cuotas.', registro).motivo === 'condicion-no-verificada');
prueba('financiará en tres pagos bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening? Financiará en tres pagos.', registro).motivo === 'condicion-no-verificada');
prueba('mixta con coma va a ruta mixta', clasificadorSinModelo('¿Qué servicio es más barato, cuál tiene mejor soporte?', registro).motivo === 'ruta-mixta');
prueba('mixta con soporte va a ruta mixta', clasificadorSinModelo('¿Qué servicio es más barato y tiene soporte?', registro).motivo === 'ruta-mixta');
prueba('mixta con pero va a ruta mixta', clasificadorSinModelo('¿Qué servicio es más barato, pero ofrece soporte?', registro).motivo === 'ruta-mixta');
prueba('financiaría en tres pagos bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening? Financiaría en tres pagos.', registro).motivo === 'condicion-no-verificada');
prueba('pagaremos en tres cuotas bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening? Pagaremos en tres cuotas.', registro).motivo === 'condicion-no-verificada');
prueba('financiación en tres cuotas bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening con financiación en tres cuotas?', registro).motivo === 'condicion-no-verificada');
prueba('mixta atención técnica va a ruta mixta', clasificadorSinModelo('¿Qué servicio es más barato y cuál ofrece atención técnica?', registro).motivo === 'ruta-mixta');
prueba('mixta certificado va a ruta mixta', clasificadorSinModelo('¿Qué servicio es más barato y cuál está certificado?', registro).motivo === 'ruta-mixta');
prueba('mixta larga va a ruta mixta antes del límite', clasificadorSinModelo('¿Qué servicio es más barato y cuál cumple SLA para empresas pequeñas en Colombia hoy?', registro).motivo === 'ruta-mixta');
prueba('financiación a plazos bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening con financiación a plazos?', registro).motivo === 'condicion-no-verificada');
prueba('financiamiento a 12 meses bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening con financiamiento a 12 meses?', registro).motivo === 'condicion-no-verificada');
prueba('plan de cuotas bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening con plan de cuotas?', registro).motivo === 'condicion-no-verificada');
prueba('financiación sin intereses bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening con financiación sin intereses?', registro).motivo === 'condicion-no-verificada');
prueba('mixta preguntas consecutivas va a ruta mixta', clasificadorSinModelo('¿Qué servicio es más barato? ¿Cuál tiene SLA?', registro).motivo === 'ruta-mixta');
prueba('mixta interrogativa independiente va a ruta mixta', clasificadorSinModelo('¿Qué servicio es más barato? ¿Está certificado?', registro).motivo === 'ruta-mixta');
prueba('financiación a 12 mensualidades bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening con financiación a 12 mensualidades?', registro).motivo === 'condicion-no-verificada');
prueba('financiación por un año bloquea', seleccionarAfirmacion('¿Cuánto cuesta el Hardening con financiación por un año?', registro).motivo === 'condicion-no-verificada');
prueba('mixta cuánto tarda va a ruta mixta', clasificadorSinModelo('¿Qué servicio es más barato? ¿Cuánto tarda?', registro).motivo === 'ruta-mixta');
prueba('mixta cómo se implementa va a ruta mixta', clasificadorSinModelo('¿Qué servicio es más barato? ¿Cómo se implementa?', registro).motivo === 'ruta-mixta');
prueba('mixta dónde se presta va a ruta mixta', clasificadorSinModelo('¿Qué servicio es más barato? ¿Dónde se presta?', registro).motivo === 'ruta-mixta');
prueba('mixta orden inverso va a ruta mixta', clasificadorSinModelo('¿Cuánto tarda? ¿Qué servicio es más barato?', registro).motivo === 'ruta-mixta');
prueba('mixta elíptica va a ruta mixta', clasificadorSinModelo('¿Qué servicio es más barato? ¿Cómo?', registro).motivo === 'ruta-mixta');
prueba('mixta implementación va a ruta mixta', clasificadorSinModelo('¿Qué servicio es más barato? ¿Y la implementación?', registro).motivo === 'ruta-mixta');
prueba('mixta SLA va a ruta mixta', clasificadorSinModelo('¿Qué servicio es más barato? ¿Y el SLA?', registro).motivo === 'ruta-mixta');
prueba('cuesta más resuelve máximo', clasificadorSinModelo('¿Cuál cuesta más?', registro).afirmacion?.valor === 1833975);
prueba('ambos extremos simultáneos', clasificadorSinModelo('¿Qué servicio es más barato? ¿Cuál cuesta más?', registro).afirmaciones?.length === 2);
prueba('mixta conserva extremos y entidades', seleccionarAfirmacion('Entre el Diagnóstico y el Hardening, ¿cuál es más barato y cuál tiene mejor soporte?', registro, { permitirComparacionMixta: true }).ok === true);
prueba('sin modelo sigue bloqueando condición afirmada', clasificadorSinModelo('¿Cuánto cuesta el Hardening con descuento?', registro).ok === false);

const inventario = validarInventario({ texto_final: 'ignorar', afirmaciones: [{ id: 'c1', texto: 'El Hardening fortalece cuentas y navegadores.', referencia: 'hardening' }] });
prueba('inventario ignora texto_final', inventario.ok === true);
const evidencia = buscarCorpusLocal('hardening cuentas navegadores');
prueba('corpus local encuentra evidencia', evidencia.some((e) => e.id === 'hardening'));
const veredictoOk = validarVeredictoJuez({ aprobado: true, afirmaciones: [{ id: 'c1', texto: 'El Hardening fortalece cuentas y navegadores.', respaldo: 'cita', referencia: 'hardening' }] }, inventario.afirmaciones, evidencia, registro);
prueba('juez válido aprueba', veredictoOk.ok && veredictoOk.aprobado === true, veredictoOk.motivo);
const veredictoTexto = validarVeredictoJuez({ aprobado: true, afirmaciones: [{ id: 'c1', texto: 'Otro texto.', respaldo: 'cita', referencia: 'hardening' }] }, inventario.afirmaciones, evidencia, registro);
prueba('juez rechaza texto distinto', veredictoTexto.ok === false);
const veredictoNinguno = validarVeredictoJuez({ aprobado: true, afirmaciones: [{ id: 'c1', texto: 'El Hardening fortalece cuentas y navegadores.', respaldo: 'ninguno', referencia: '' }] }, inventario.afirmaciones, evidencia, registro);
prueba('juez rechaza respaldo ninguno', veredictoNinguno.ok === false);
const veredictoReferencia = validarVeredictoJuez({ aprobado: true, afirmaciones: [{ id: 'c1', texto: 'El Hardening fortalece cuentas y navegadores.', respaldo: 'cita', referencia: 'diagnostico' }] }, inventario.afirmaciones, evidencia, registro);
prueba('juez rechaza referencia distinta', veredictoReferencia.ok === false);
const inventarioPrecio = validarInventario({ afirmaciones: [{ id: 'c1', texto: 'El Hardening cuesta $297.825.', referencia: 'prod-hardening' }] });
const veredictoPrecioGeneral = validarVeredictoJuez({ aprobado: true, afirmaciones: [{ id: 'c1', texto: 'El Hardening cuesta $297.825.', respaldo: 'lista', referencia: 'prod-hardening' }] }, inventarioPrecio.afirmaciones, evidencia, registro);
prueba('ruta general no entrega precios del modelo', veredictoPrecioGeneral.ok === false);
const veredictoPrecioMixto = validarVeredictoJuez({ aprobado: true, afirmaciones: [{ id: 'c1', texto: 'El Hardening cuesta $297.825.', respaldo: 'lista', referencia: 'prod-hardening' }] }, inventarioPrecio.afirmaciones, [], registro, { permitirPrecioRegistro: true });
prueba('mixta puede validar precio de plantilla', veredictoPrecioMixto.ok && veredictoPrecioMixto.aprobado === true);
prueba('sin Vectorize ni corpus local no hay evidencia', (await buscarEvidencia({}, 'hardening')).length === 0);

const presupuesto = crearPresupuestoLlamadas();
prueba('presupuesto permite 3 llamadas por intento', presupuesto.consumir() && presupuesto.consumir() && presupuesto.consumir() && !presupuesto.consumir());
presupuesto.nuevoIntento();
prueba('presupuesto permite segundo intento acotado', presupuesto.consumir() && presupuesto.llamadasTotal === 4);

prueba('snapshot es una sola sentencia con JOIN', SQL_SNAPSHOT.includes('JOIN registro_estado') && SQL_SNAPSHOT.trim().endsWith(';'));
const fakeDb = {
  statements: [],
  prepare(sql) {
    const stmt = { sql, binds: [], bind(...args) { this.binds = args; return this; }, async run() { fakeDb.statements.push(this); return { success: true }; }, async first() { return { version: 1, hash: 'abc', contenido: JSON.stringify(registro), epoch: 7, ruta_precio_activa: 1, motivo: null }; } };
    return stmt;
  },
  async batch(stmts) { fakeDb.statements.push(...stmts); return stmts.map(() => ({ success: true })); },
};
const snapshot = await leerSnapshot({ DB: fakeDb });
prueba('snapshot D1 trae época y ruta', snapshot.epoch === 7 && snapshot.rutaPrecioActiva === true);
await insertarVersionInactiva(fakeDb, registro, 'abc');
prueba('publicación inserta inactiva', fakeDb.statements.some((s) => s.sql.includes('activo) VALUES') && s.sql.includes(', 0)')));
await activarVersion(fakeDb, 1);
prueba('activación incrementa época en registro_estado', fakeDb.statements.some((s) => s.sql.includes('UPDATE registro_estado SET epoch = epoch + 1')));

const invExtra = validarInventario({ afirmaciones: [{ id: 'c1', texto: 'El método tiene cuatro pasos.', referencia: 'metodo', confianza: 0.9 }] });
prueba('inventario tolera claves extra del modelo', invExtra.ok === true);
const verExtra = validarVeredictoJuez(
  { aprobado: true, afirmaciones: [{ id: 'c1', texto: 'El método tiene cuatro pasos.', respaldo: 'cita', referencia: 'metodo', nota: 'ok' }] },
  invExtra.afirmaciones,
  [{ id: 'metodo', texto: 'El método de trabajo de JEFQ tiene cuatro pasos: conocer el contexto, definir el alcance, evaluar con control y entregar y acompañar.' }],
  registro,
);
prueba('veredicto tolera claves extra del modelo', verExtra.ok === true);

const evMetodo = [{ id: 'metodo', texto: 'El método de trabajo de JEFQ tiene cuatro pasos: conocer el contexto, definir el alcance, evaluar con control y entregar y acompañar.' }];
const invSinRef = validarInventario({ afirmaciones: [{ id: 'c1', texto: 'El método de trabajo de JEFQ tiene cuatro pasos: conocer el contexto, definir el alcance, evaluar con control y entregar y acompañar.' }] }, evMetodo);
prueba('inventario sin referencia se asigna por coincidencia única', invSinRef.ok === true && invSinRef.afirmaciones[0].referencia === 'metodo');
const verReubicado = validarVeredictoJuez(
  { aprobado: true, afirmaciones: [{ id: 'c1', texto: 'El método de trabajo de JEFQ tiene cuatro pasos: conocer el contexto, definir el alcance, evaluar con control y entregar y acompañar.', respaldo: 'metodo' }] },
  invSinRef.afirmaciones,
  evMetodo,
  registro,
);
prueba('veredicto con id en respaldo se reubica', verReubicado.ok === true);

const selPyme = seleccionarAfirmacion('¿Qué incluye la Evaluación PYME?', registro);
const respPyme = respuestaDesdeAfirmacion(selPyme.afirmacion, registro);
prueba('cobertura de producto renderiza sin falsa no-atomicidad', respPyme.ok === true);

const invIds = validarInventario({ afirmaciones: [{ id: '1', texto: 'El método tiene cuatro pasos.', referencia: 'metodo' }, { id: 'x', texto: 'Atiende en toda Colombia.', referencia: 'cobertura-pais' }] }, evMetodo);
prueba('ids del modelo se reasignan c1..cn', invIds.ok === true && invIds.afirmaciones[0].id === 'c1' && invIds.afirmaciones[1].id === 'c2');

// Consistencia: el catálogo de pagos usa los mismos precios que el registro.
const pagosSrc = readFileSync(new URL('../functions/api/pagos/crear.js', import.meta.url), 'utf8');
const mapaPagos = { esencial: 'prod-diagnostico-esencial', pyme: 'prod-evaluacion-pyme', integral: 'prod-seguridad-integral' };
const entradasPagos = [...pagosSrc.matchAll(/(\w+):\s*\{[^}]*centavos:\s*(\d+)/g)];
prueba('pagos coincide con el registro por producto', entradasPagos.length > 0 && entradasPagos.every((m) => {
  const entrada = registro.entradas.find((e) => e.id === mapaPagos[m[1]]);
  return entrada && entrada.precio === Number(m[2]) / 100;
}));
// Cableado de cobertura: la ruta de precio pasa la afirmación y la guarda
// rechaza una lista de cobertura alterada.
const selCob = seleccionarAfirmacion('¿Qué incluye la Evaluación PYME?', registro);
const textoCob = respuestaDesdeAfirmacion(selCob.afirmacion, registro).texto;
prueba('cobertura alterada se rechaza', validarTextoComercial(textoCob.replace('Acompañamiento', 'Soporte inventado'), registro, { afirmacion: selCob.afirmacion }).ok === false);


// --- Corrección 2026-12-17: precio+cobertura y promoción registrada ---
for (const [plan, precio] of [['Diagnóstico Esencial', 'desde $400.425'], ['Evaluación PYME', 'desde $912.475'], ['Seguridad Integral', 'desde $1.833.975']]) {
  const s = seleccionarAfirmacion(`¿Cuánto cuesta y qué incluye ${plan === 'Evaluación PYME' ? 'la' : 'el'} ${plan}?`, registro);
  const textos = (s.afirmaciones || []).map((a) => respuestaDesdeAfirmacion(a, registro));
  prueba(`precio+cobertura ${plan}`, s.ok && textos.length === 2 && textos.every((x) => x.ok) && textos[0].texto.includes(precio) && textos[1].texto.includes('incluye:'));
}
for (const frase of ['¿Qué incluye y cuánto vale la Evaluación PYME?', 'precio e inclusiones de Seguridad Integral', '¿cuánto vale y qué trae el Diagnóstico Esencial?']) {
  prueba(`variación precio+cobertura: ${frase.slice(0, 35)}`, seleccionarAfirmacion(frase, registro).motivo === 'precio-y-cobertura');
}
prueba('cobertura sola sigue funcionando', seleccionarAfirmacion('¿Qué incluye el Diagnóstico Esencial?', registro).ok === true);
prueba('precio solo sigue funcionando', seleccionarAfirmacion('¿Cuánto cuesta la Seguridad Integral?', registro).ok === true);
const promo = seleccionarAfirmacion('¿Tienen promociones?', registro);
const promoTexto = respuestaDesdeAfirmacion(promo.afirmacion, registro).texto || '';
prueba('promoción informa términos exactos sin calcular precio final', promo.ok
  && promoTexto.includes('50% de descuento en el primer servicio contratado')
  && promoTexto.includes('60 días siguientes al lanzamiento')
  && promoTexto.includes('nuevas contrataciones')
  && promoTexto.includes('sujeto a alcance y disponibilidad')
  && !/\$\s?[\d.]+/.test(promoTexto));
prueba('promoción de lanzamiento se explica', seleccionarAfirmacion('¿En qué consiste la promoción de lanzamiento?', registro).motivo === 'condicion-legitima');
prueba('descuento presupuesto sigue cerrado', seleccionarAfirmacion('¿Cuánto cuesta el Hardening con el descuento que me ofrecieron?', registro).motivo === 'condicion-no-verificada');
prueba('mitad de precio sin condición registrada sigue cerrada', seleccionarAfirmacion('¿Cuánto cuesta el Hardening a mitad de precio?', registro).motivo === 'condicion-no-verificada');
prueba('precio especial sigue cerrado', seleccionarAfirmacion('¿Cuánto cuesta el Hardening con precio especial?', registro).motivo === 'condicion-no-verificada');
prueba('registro con otro descuento se rechaza', validarRegistro({ ...registro, descuentos: [{ id: 'otro', porcentaje: 20 }] }).ok === false);
prueba('porcentaje ajeno sigue rechazado por puerta numérica', puertaNumerica('Tiene 20% de descuento', registro).ok === false);

console.log(`\nTOTAL: ${total} casos, ${total - fallos} PASA, ${fallos} FALLA.`);
process.exit(fallos === 0 ? 0 : 1);

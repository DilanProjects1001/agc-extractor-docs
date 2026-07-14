/* =========================================================================
   check.js - Autotest de AGC Extractor de Facturas (sin navegador).
   1) Extrae el motor puro (extraerFactura) del <script> de index.html.
   2) Valida la salida contra un JSON Schema.
   3) Corre 3 casos de prueba con facturas de ejemplo.
   Uso: node check.js  ->  imprime 'OK' y exit 0, o 'FAIL' + detalle y exit 1.
   ========================================================================= */
'use strict';
const fs = require('fs');
const path = require('path');

const errores = [];
const rutaHtml = path.join(__dirname, 'index.html');

if (!fs.existsSync(rutaHtml)) {
  console.error('FAIL: no se encontro index.html');
  process.exit(1);
}
const html = fs.readFileSync(rutaHtml, 'utf8');

/* ---- Extrae el contenido del <script> y obtiene las funciones puras ---- */
function cargarMotor() {
  const m = html.match(/<script[^>]*>([\s\S]*?)<\/script>/i);
  if (!m) { errores.push('no se encontro bloque <script>'); return null; }
  const cuerpo = m[1];
  try {
    // En este contexto no existen document ni module, asi que las capas de UI
    // y de exportacion se saltan solas; devolvemos las funciones del motor.
    const factory = new Function(cuerpo + '\n;return { extraerFactura, extraerLineas, parseImporte };');
    return factory();
  } catch (e) {
    errores.push('error evaluando el motor: ' + e.message);
    return null;
  }
}

/* ---- JSON Schema del resultado de extraccion ---- */
const SCHEMA = {
  type: 'object',
  required: ['campos', 'lineas'],
  properties: {
    campos: {
      type: 'array',
      items: {
        type: 'object',
        required: ['campo', 'clave', 'valor', 'confianza'],
        properties: {
          campo: { type: 'string' },
          clave: { type: 'string' },
          valor: { type: ['string', 'number', 'null'] },
          confianza: { type: 'number' }
        }
      }
    },
    lineas: {
      type: 'array',
      items: {
        type: 'object',
        required: ['descripcion', 'cantidad', 'precio'],
        properties: {
          descripcion: { type: 'string' },
          cantidad: { type: 'number' },
          precio: { type: 'number' }
        }
      }
    }
  }
};

/* ---- Validador minimo de JSON Schema (tipos + required) ---- */
function tipoDe(v) {
  if (v === null) return 'null';
  if (Array.isArray(v)) return 'array';
  return typeof v;
}
function validar(dato, esquema, ruta) {
  ruta = ruta || 'raiz';
  const tipos = Array.isArray(esquema.type) ? esquema.type : [esquema.type];
  if (!tipos.includes(tipoDe(dato))) {
    return [ruta + ': se esperaba ' + tipos.join('|') + ' y llego ' + tipoDe(dato)];
  }
  let errs = [];
  if (tipoDe(dato) === 'object') {
    (esquema.required || []).forEach(k => {
      if (!(k in dato)) errs.push(ruta + ': falta la propiedad requerida "' + k + '"');
    });
    Object.keys(esquema.properties || {}).forEach(k => {
      if (k in dato) errs = errs.concat(validar(dato[k], esquema.properties[k], ruta + '.' + k));
    });
  }
  if (tipoDe(dato) === 'array' && esquema.items) {
    dato.forEach((it, i) => { errs = errs.concat(validar(it, esquema.items, ruta + '[' + i + ']')); });
  }
  return errs;
}

/* ---- 3 casos de prueba ---- */
const CASOS = [
  {
    nombre: 'Factura con etiquetas y 3 lineas',
    texto: [
      'Comercializadora AGC S.A.',
      'Factura N: A-2026-0473',
      'Fecha: 12/07/2026',
      'Descripcion            Cantidad     Precio',
      'Teclado mecanico RGB   2            45.00',
      'Monitor 24 pulgadas    3            120.50',
      'Cable HDMI 2m          5            6.90',
      'Subtotal: 685.50',
      'IVA (16%): 109.68',
      'Total a pagar: $795.18'
    ].join('\n'),
    espera: (r, get) => {
      if (get(r, 'total') !== 795.18) return 'total esperado 795.18, obtenido ' + get(r, 'total');
      if (get(r, 'subtotal') !== 685.5) return 'subtotal esperado 685.5, obtenido ' + get(r, 'subtotal');
      if (r.lineas.length !== 3) return 'se esperaban 3 lineas, hay ' + r.lineas.length;
      if (!/A-2026-0473/.test(String(get(r, 'numero')))) return 'numero no detectado';
      return null;
    }
  },
  {
    nombre: 'Total ausente, se calcula desde subtotal + IVA',
    texto: [
      'Proveedor: Servicios Digitales SpA',
      'Fecha: 2026-06-30',
      'Subtotal: 1.000,00',
      'IVA: 190,00'
    ].join('\n'),
    espera: (r, get) => {
      if (get(r, 'subtotal') !== 1000) return 'subtotal esperado 1000, obtenido ' + get(r, 'subtotal');
      if (get(r, 'iva') !== 190) return 'iva esperado 190, obtenido ' + get(r, 'iva');
      if (get(r, 'total') !== 1190) return 'total calculado esperado 1190, obtenido ' + get(r, 'total');
      return null;
    }
  },
  {
    nombre: 'Texto minimo sin importes',
    texto: 'Tienda Ejemplo\nGracias por su compra',
    espera: (r, get) => {
      if (get(r, 'total') !== null) return 'total deberia ser null, obtenido ' + get(r, 'total');
      if (r.lineas.length !== 0) return 'no deberia haber lineas, hay ' + r.lineas.length;
      return null;
    }
  }
];

/* ---- Ejecucion ---- */
const motor = cargarMotor();
if (motor && typeof motor.extraerFactura === 'function') {
  const getCampo = (r, clave) => {
    const c = r.campos.find(x => x.clave === clave);
    return c ? c.valor : undefined;
  };
  CASOS.forEach(caso => {
    let r;
    try { r = motor.extraerFactura(caso.texto); }
    catch (e) { errores.push('[' + caso.nombre + '] excepcion: ' + e.message); return; }

    const errsEsquema = validar(r, SCHEMA);
    if (errsEsquema.length) {
      errores.push('[' + caso.nombre + '] esquema invalido: ' + errsEsquema[0]);
      return;
    }
    const err = caso.espera(r, getCampo);
    if (err) errores.push('[' + caso.nombre + '] ' + err);
  });
} else if (!errores.length) {
  errores.push('no se pudo cargar extraerFactura del index.html');
}

/* ---- Resultado ---- */
if (errores.length === 0) {
  console.log('OK - motor de extraccion valido contra JSON Schema y ' + CASOS.length + ' casos de prueba pasan.');
  process.exit(0);
} else {
  console.error('FAIL - ' + errores.length + ' problema(s):');
  errores.forEach(e => console.error('  - ' + e));
  process.exit(1);
}

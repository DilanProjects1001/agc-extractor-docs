# SELFTEST — AGC Extractor de Facturas con IA

Qué se probó y cómo. La verificación automática corre sin navegador con `node check.js`
(exit 0); las pruebas manuales se hacen abriendo `index.html`.

## Prueba automática
```
node check.js
```
Salida esperada:
```
OK - motor de extraccion valido contra JSON Schema y 3 casos de prueba pasan.
```
(exit 0). El autotest:
- Extrae el motor puro `extraerFactura` del `<script>` de `index.html`.
- Valida la salida contra un **JSON Schema** (tipos y campos requeridos de `campos` y `lineas`).
- Corre **3 casos de prueba**:
  1. **Factura con etiquetas y 3 líneas** → total 795.18, subtotal 685.50, número `A-2026-0473`, 3 líneas.
  2. **Total ausente** → se calcula desde subtotal (1.000,00) + IVA (190,00) = **1190** (formato con coma decimal).
  3. **Texto mínimo sin importes** → total `null`, 0 líneas (no inventa datos).

## Pruebas manuales (abrir index.html)
1. **Abrir la app** — se ve el textarea de entrada y la tabla de resultados vacía. ✔
2. **Cargar ejemplo** — el botón «Cargar ejemplo» rellena una factura de muestra. ✔
3. **Extraer datos** — «Extraer datos» rellena la tabla Campo / Valor / Confianza y la
   tabla de líneas de detalle (descripción, cantidad, precio). ✔
4. **Confianza por color** — verde (≥80%), naranja (≥50%), rojo (<50%). Los campos
   calculados o heurísticos muestran menor confianza (p. ej. proveedor por 1ª línea = 55%). ✔
5. **Edición** — los valores de la tabla son editables (inputs); las correcciones se
   respetan al exportar. ✔
6. **Exportar CSV** — descarga `factura.csv` con secciones campo/línea. ✔
7. **Exportar JSON** — descarga `factura.json` con los datos editados. ✔

## Notas
- La extracción es **determinista** (regex + heurísticas), sin conexión ni dependencias.
- Sin secretos ni claves en el código. Enganche a un LLM/OCR real: opcional y futuro.

## Evidencia visual
- `ui_shots/iter_1.png` — factura de ejemplo extraída con tabla de campos y líneas.

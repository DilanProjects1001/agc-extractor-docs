# AGC Extractor de Facturas con IA

Herramienta web que **extrae los datos de una factura** a partir de su texto y los muestra
en una **tabla editable** con nivel de confianza por campo, lista para **exportar a CSV o
JSON**. Web autocontenida: un solo `index.html`, sin CDNs, sin dependencias y sin internet.

## 🌐 Demo en vivo
**https://agc-extractor-docs.pages.dev** (desplegado en Cloudflare Pages)
Consejo: añade `?demo=1` a la URL para cargar y extraer una factura de ejemplo al instante.

## ¿Qué hace? (en simple)
Pegas el texto de una factura y pulsas «Extraer datos». La app detecta automáticamente el
**proveedor, fecha, número, subtotal, IVA y total**, además de las **líneas de detalle**
(descripción, cantidad, precio). Cada dato viene con un **porcentaje de confianza** y lo
puedes **corregir a mano** antes de exportarlo. Si un dato no aparece, no lo inventa.

## ¿Cómo se abre?
1. Haz doble clic en `index.html` (cualquier navegador, sin internet).
2. Pega una factura o pulsa **«Cargar ejemplo»**.
3. Pulsa **«Extraer datos»** y revisa/edita la tabla.
4. Descarga con **«Exportar CSV»** o **«Exportar JSON»**.

## ¿Cómo funciona por dentro?
- Motor **determinista** (`extraerFactura`) con **expresiones regulares y heurísticas**:
  etiquetas (`Fecha:`, `Total:`, `Subtotal:`, `IVA:`...), formatos de importe (`1.234,56`
  y `1,234.56`), número de factura y filas de detalle.
- **Confianza**: verde (≥80%), naranja (≥50%), rojo (<50%). Los valores calculados o
  heurísticos (p. ej. total = subtotal + IVA, o proveedor por la 1ª línea) reciben menor
  confianza, marcando dónde conviene revisar (human-in-the-loop).
- **Salida estructurada** validada contra un **JSON Schema** en el autotest.

## Prueba automática
```
node check.js      # imprime "OK" y sale con código 0
```
Valida el esquema y 3 casos de prueba. Ver `SELFTEST.md` para el detalle.

## Estado del proyecto
- [x] Iteración 1 — extracción determinista + tabla editable + confianza + export CSV/JSON + autotest.
- [ ] Próximo — enganche opcional a un LLM real (Claude) / OCR, y despliegue en Cloudflare Pages.

Proyecto de portafolio · carril *Agentes de IA y Automatización*.
Skills: extracción de datos estructurados, validación de esquema, confianza por campo,
edición human-in-the-loop, exportación CSV/JSON.

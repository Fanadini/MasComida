// Lee la lista mayorista del proveedor (Excel con varias hojas y bloques lado a lado).
// Cada bloque tiene una fila de encabezado tipo: "ROYAL CANIN PERRO | KG | Precio".
// Debajo: filas de producto; si el nombre viene vacío, es otra presentación del producto anterior.
// Precio 0 = el proveedor no lo tiene. Funciona en el navegador (window.leerListaProveedor) y en Node.
(function (root) {
  const esPrecio = v => typeof v === 'string' && /^\s*precio/i.test(v);
  const esUnidad = v => typeof v === 'string' && /^\s*(kg|lt|l|cant|gr|g|unid)/i.test(v);
  const GENERICOS = /^(producto|productos|perro|gato|otros)$/i;
  const limpio = v => (v == null ? '' : String(v).replace(/\s+/g, ' ').trim());
  const norm = s => limpio(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

  function unidad(h) {
    h = norm(h);
    if (h.startsWith('kg')) return 'kg';
    if (h.startsWith('l')) return 'L';
    if (h.startsWith('gr') || h === 'g') return 'g';
    return 'u.';
  }
  function animal(...textos) {
    for (const t of textos) {
      const s = norm(t);
      if (/\b(gat[oa]s?|cat|feline?|kitten|michi)\b/.test(s)) return 'gato';
      if (/\b(perr[oa]s?|dog|canine|puppy|cachorr\w*)\b/.test(s)) return 'perro';
    }
    return 'ambos';
  }
  function categoria(hoja) {
    const s = norm(hoja);
    if (/aliment|holliday|humedo/.test(s)) return 'alimento';
    if (/snack|golosin|hueso/.test(s)) return 'snack';
    if (/pipeta|medicam/.test(s)) return 'salud';
    if (/piedra|can cat|shampoo|belleza/.test(s)) return 'higiene';
    return 'otros';
  }
  const marcaDe = titulo => limpio(titulo.replace(/\b(perros?|gatos?|para)\b/gi, ''));

  // hojas: { nombreHoja: [[celda, celda, ...], ...] }
  function leerHojas(hojas) {
    const items = [], vistos = {};
    for (const [hoja, filas] of Object.entries(hojas)) {
      // columnas de precio de cada bloque
      const colsPrecio = new Set();
      filas.forEach(f => (f || []).forEach((v, c) => { if (esPrecio(v)) colsPrecio.add(c); }));

      for (const cp of colsPrecio) {
        // detectar columnas de nombre y medida mirando el primer encabezado de este bloque
        const hdr = filas.find(f => f && esPrecio(f[cp]));
        let cn = cp - 1, cu = null;
        while (cn > 0 && esUnidad(hdr[cn])) { cu = cn; cn--; }
        const unid = cu != null ? unidad(hdr[cu]) : '';
        const animalColumna = animal(hdr[cn]); // ej: columna "ROYAL CANIN GATO" => los bloques de abajo son de gato

        let titulo = '', seccion = '', ultimo = '', empezado = false;
        for (const f of filas) {
          if (!f) continue;
          const nombre = limpio(f[cn]), precio = f[cp], medida = cu != null ? f[cu] : null;
          if (esPrecio(precio)) {                       // nueva cabecera de bloque
            titulo = nombre; empezado = true; ultimo = '';
            if (!GENERICOS.test(titulo)) seccion = '';
            continue;
          }
          if (typeof precio !== 'number') {             // título de sección o fila vacía
            if (nombre) { seccion = nombre; ultimo = nombre; }
            continue;
          }
          if (!empezado) continue;
          if (nombre) ultimo = nombre;
          if (!ultimo) continue;

          let nom = ultimo;
          const tituloGenerico = !titulo || GENERICOS.test(titulo);
          if (tituloGenerico && seccion && !GENERICOS.test(seccion) && seccion !== ultimo &&
              !norm(nom).includes(norm(seccion).split(' ')[0])) nom = `${seccion} ${nom}`;
          const med = typeof medida === 'number' ? `${String(medida).replace('.', ',')} ${unid}` : '';
          const marca = (!tituloGenerico && marcaDe(titulo)) || (seccion && !GENERICOS.test(seccion) ? seccion : '') || hoja;

          let codigo = norm([hoja, titulo, nom, med].join('|'));
          vistos[codigo] = (vistos[codigo] || 0) + 1;
          if (vistos[codigo] > 1) codigo += '#' + vistos[codigo];

          items.push({
            codigo, nombre: nom, marca, presentacion: med,
            categoria: categoria(hoja), animal: [animal(titulo), animal(nom), animalColumna, animal(seccion, hoja)].find(a => a !== 'ambos') || 'ambos',
            costo: Math.round(precio * 100) / 100
          });
        }
      }
    }
    return items;
  }

  // Recibe un ArrayBuffer del .xlsx; requiere SheetJS (XLSX) cargado.
  function leerListaProveedor(buffer, XLSXlib) {
    const X = XLSXlib || root.XLSX;
    const wb = X.read(buffer, { type: 'array' });
    const hojas = {};
    for (const n of wb.SheetNames) hojas[n] = X.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: true, defval: null });
    return leerHojas(hojas);
  }

  const api = { leerListaProveedor, leerHojas };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else Object.assign(root, api);
})(typeof window !== 'undefined' ? window : globalThis);

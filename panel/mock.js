// Demo/preview server: mimics Code.js in the browser with made-up sample data.
// Used by the local preview and by the public demo (no Google account involved).
// Changes persist in this browser's localStorage; nothing is sent anywhere.
// Never pushed to Apps Script (.claspignore only allows the real sources).
(function () {
  const STORAGE_KEY = "mm_demo_panel_v1";
  const S = window.STORE;
  const statuses = ["Nuevo", "Confirmado", "Preparando", "Enviado", "Entregado", "Cancelado"];
  const stockStatuses = ["Confirmado", "Preparando", "Enviado", "Entregado"];
  const products = S.products.map((p, i) => ({
    id: p.id, nombre: p.name, categoria: p.category, precio: p.price, descripcion_corta: p.short || "",
    descripcion: (p.description || []).join("\n"),
    variantes: p.variants ? Object.entries(p.variants).map(([k, v]) => `${k}: ${v.join(", ")}`).join("; ") : "",
    etiqueta: p.badge || "", disponible: true, imagen: (p.image || "").replace(/^img\//, ""), orden: i + 1,
    stock: i % 4 === 3 ? null : [6, 2, 10, 1, 8, 4, 12, 3][i % 8], stock_minimo: i % 4 === 3 ? null : 2,
    costo_unitario: i % 3 === 0 ? Math.round(p.price * 0.55) : null,
  }));
  const names = ["Lucía (ejemplo)", "Martín (ejemplo)", "Sofía (ejemplo)", "Joaquín (ejemplo)", "Valentina (ejemplo)", "Empresa Demo SRL"];
  const phones = ["1100000001", "1100000002", "1100000003", "1100000004", "1100000005", "1100000006"];
  const cities = ["CABA", "Quilmes", "La Plata", "Morón", "Rosario", "Córdoba"];
  let seed = 7;
  const rnd = (n) => ((seed = (seed * 9301 + 49297) % 233280) / 233280) * n | 0;
  const orders = [];
  for (let k = 0; k < 26; k++) {
    const c = rnd(names.length);
    const d = new Date(); d.setDate(d.getDate() - rnd(45)); d.setHours(9 + rnd(11), rnd(60));
    const items = Array.from({ length: 1 + rnd(3) }, () => { const p = products[rnd(products.length)]; return { producto_id: p.id, producto: p.nombre, variante: "", cantidad: 1 + rnd(2), precio_unitario: p.precio }; });
    const subtotal = items.reduce((s, i) => s + i.cantidad * i.precio_unitario, 0);
    const age = (Date.now() - d) / 864e5;
    const estado = age < 2 ? statuses[rnd(2)] : age < 6 ? statuses[1 + rnd(3)] : rnd(10) === 0 ? "Cancelado" : "Entregado";
    const entrega = rnd(3) ? "Envío" : "Retiro";
    const fe = new Date(d); fe.setDate(fe.getDate() + 2 + rnd(5));
    orders.push({
      numero: `MTV-${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}-${"ABCDEFGHJK"[rnd(10)]}${"LMNPQRSTUV"[rnd(10)]}${rnd(10)}${rnd(10)}`,
      fecha: d.toISOString(), estado, cliente: names[c], telefono: phones[c], email: "", entrega,
      direccion: entrega === "Envío" ? `Calle Falsa ${100 + rnd(900)}` : "", localidad: entrega === "Envío" ? cities[c] : "", cp: "",
      fecha_de_entrega: estado === "Nuevo" ? "" : fe.toISOString(), forma_de_pago: ["Transferencia", "Mercado Pago", "Efectivo"][rnd(3)],
      pagado: estado === "Entregado" || rnd(2) === 0, subtotal, envio: 0, total: subtotal, origen: ["Web", "Web", "WhatsApp", "Instagram"][rnd(4)],
      notas_del_cliente: rnd(4) === 0 ? "Es para regalo" : "", notas_internas: "", actualizado: d.toISOString(), items,
    });
  }
  orders.sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
  const fresh = {
    products, orders, customers: [], movements: [],
    categories: S.categories.map((c) => ({ id: c.id, nombre: c.name })),
    config: [
      ["nombre", "Mativo"], ["lema", S.tagline], ["whatsapp", S.whatsapp], ["whatsapp_alt", S.whatsappAlt], ["instagram", S.instagram],
      ["descuento_transferencia", ""], ["cuotas", ""], ["envio_gratis_desde", ""],
      ["anuncio_1", S.announcements[0] || ""], ["anuncio_2", S.announcements[1] || ""], ["anuncio_3", S.announcements[2] || ""], ["anuncio_4", ""],
    ].map(([clave, valor]) => ({ clave, valor, ayuda: "" })),
  };
  const clone = (x) => JSON.parse(JSON.stringify(x));
  let db;
  try { db = JSON.parse(localStorage.getItem(STORAGE_KEY)) || fresh; } catch (e) { db = fresh; }
  const persist = () => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(db)); } catch (e) { /* storage full or blocked */ } };
  const snapshot = () => clone({
    user: "Modo demo", storeUrl: window.DEMO_STORE_URL || "../", ordersSheetUrl: "", catalogSheetUrl: "",
    statuses, stockStatuses, ...db, loadedAt: new Date().toISOString(),
  });
  function adjust(id, delta, motivo) {
    const p = db.products.find((x) => x.id === id);
    if (!p || p.stock === null) return;
    p.stock += delta;
    db.movements.unshift({ fecha: new Date().toISOString(), producto_id: id, cambio: delta, stock_resultante: p.stock, motivo, usuario: "dueno@ejemplo.com" });
    p.disponible = p.stock > 0;
  }
  const A = {
    getData: () => snapshot(),
    updateOrder({ number, patch }) {
      const o = db.orders.find((x) => x.numero === number);
      const prev = o.estado;
      Object.assign(o, patch);
      o.envio = Number(o.envio) || 0; o.total = o.subtotal + o.envio;
      if (patch.fecha_de_entrega !== undefined) o.fecha_de_entrega = patch.fecha_de_entrega ? new Date(patch.fecha_de_entrega + "T12:00:00").toISOString() : "";
      const was = stockStatuses.includes(prev), is = stockStatuses.includes(o.estado);
      if (was !== is) o.items.forEach((i) => adjust(i.producto_id, is ? -i.cantidad : i.cantidad, `${is ? "Pedido" : "Devuelto · pedido"} ${number}`));
      return snapshot();
    },
    createOrder(o) {
      const items = o.items.map((i) => { const p = db.products.find((x) => x.id === i.producto_id); return { producto_id: p.id, producto: p.nombre, variante: i.variante, cantidad: +i.cantidad, precio_unitario: +i.precio_unitario || p.precio }; });
      const subtotal = items.reduce((s, i) => s + i.cantidad * i.precio_unitario, 0);
      const numero = "MTV-" + new Date().toISOString().slice(2, 10).replace(/-/g, "") + "-NEW" + (db.orders.length % 10);
      db.orders.unshift({ ...o, numero, fecha: new Date().toISOString(), items, subtotal, envio: +o.envio || 0, total: subtotal + (+o.envio || 0),
        fecha_de_entrega: o.fecha_de_entrega ? new Date(o.fecha_de_entrega + "T12:00:00").toISOString() : "", notas_del_cliente: "" });
      if (stockStatuses.includes(o.estado)) items.forEach((i) => adjust(i.producto_id, -i.cantidad, "Pedido " + numero));
      const s = snapshot(); s.created = numero; return s;
    },
    updateProduct({ id, patch }) {
      const p = db.products.find((x) => x.id === id);
      for (const [k, v] of Object.entries(patch)) {
        if (k === "stock") { if (v === "") p.stock = null; else { const d = +v - (p.stock || 0); p.stock = p.stock ?? 0; adjust(id, d, patch.motivo_stock || "Ajuste manual"); } }
        else if (["precio", "orden", "stock_minimo", "costo_unitario"].includes(k)) p[k] = v === "" ? null : +v;
        else if (k !== "motivo_stock") p[k] = v;
      }
      return snapshot();
    },
    addProduct(p) {
      if (db.products.some((x) => x.id === p.id)) throw new Error("Ya existe un producto con el ID " + p.id);
      db.products.push({ ...p, precio: +p.precio, stock: p.stock === "" ? null : +p.stock, stock_minimo: p.stock_minimo === "" ? null : +p.stock_minimo, costo_unitario: p.costo_unitario === "" ? null : +p.costo_unitario });
      return snapshot();
    },
    saveCustomer({ phone, patch }) {
      const c = db.customers.find((x) => x.telefono === phone) || (db.customers.push({ telefono: phone }), db.customers[db.customers.length - 1]);
      Object.assign(c, patch); return snapshot();
    },
    saveConfig({ entries }) { entries.forEach((e) => { const c = db.config.find((x) => x.clave === e.clave); if (c) c.valor = e.valor; }); return snapshot(); },
  };
  window.MockApi = (action, payload) => new Promise((res, rej) => setTimeout(() => {
    try { const out = A[action](payload); if (action !== "getData") persist(); res(out); } catch (e) { rej(e); }
  }, 200));

  // Demo banner: explains where the data lives, with backup and reset.
  document.addEventListener("DOMContentLoaded", () => {
    const bar = document.createElement("div");
    bar.className = "demo-bar";
    bar.innerHTML = '<strong>Modo demo</strong><span>Datos de ejemplo. Lo que cambies queda guardado solo en este dispositivo.</span>' +
      '<button type="button" data-a="export">Descargar copia</button><button type="button" data-a="reset">Reiniciar demo</button>';
    bar.addEventListener("click", (e) => {
      const a = e.target.dataset.a;
      if (a === "export") {
        const blob = new Blob([JSON.stringify(db, null, 2)], { type: "application/json" });
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = "mativo-panel-" + new Date().toISOString().slice(0, 10) + ".json";
        link.click();
      }
      if (a === "reset" && confirm("¿Borrar los cambios y volver a los datos de ejemplo?")) {
        localStorage.removeItem(STORAGE_KEY);
        location.reload();
      }
    });
    document.body.prepend(bar);
  });
})();

// Loads the catalog from the owners' Google Sheet (admin panel).
// Falls back to window.STORE (data.js) when the sheet is not set, not shared, or unreachable.
(function () {
  "use strict";

  // Minimal RFC 4180 CSV parser: quoted fields, escaped quotes, newlines inside quotes.
  function parseCSV(text) {
    const rows = [];
    let row = [], field = "", quoted = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (quoted) {
        if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
        else if (c === '"') quoted = false;
        else field += c;
      } else if (c === '"') quoted = true;
      else if (c === ",") { row.push(field); field = ""; }
      else if (c === "\n" || c === "\r") {
        if (c === "\r" && text[i + 1] === "\n") i++;
        row.push(field); rows.push(row); row = []; field = "";
      } else field += c;
    }
    if (field || row.length) { row.push(field); rows.push(row); }
    return rows;
  }

  const key = (h) =>
    h.normalize("NFD").replace(/[̀-ͯ]/g, "").trim().toLowerCase().replace(/\s+/g, "_");

  function toObjects(rows) {
    const [head = [], ...body] = rows;
    const keys = head.map(key);
    return body
      .map((r) => Object.fromEntries(keys.map((k, i) => [k, (r[i] || "").trim()]).filter(([k]) => k)))
      .filter((o) => o.id || o.clave);
  }

  const int = (s) => {
    const d = String(s || "").replace(/[^\d]/g, "");
    return d ? parseInt(d, 10) : null;
  };
  const bool = (s) => /^(true|verdadero|si|sí|1|x)$/i.test(String(s).trim());
  const percent = (s) => {
    const n = parseFloat(String(s || "").replace("%", "").replace(",", "."));
    if (!isFinite(n) || n <= 0) return null;
    return n >= 1 ? n / 100 : n;
  };
  const image = (s) => (!s ? null : /^https?:\/\//i.test(s) ? s : "img/" + s.replace(/^\/+/, ""));
  function variants(s) {
    if (!s) return undefined;
    const out = {};
    for (const part of s.split(";")) {
      const [name, values] = part.split(":");
      if (!values) continue;
      const opts = values.split(",").map((v) => v.trim()).filter(Boolean);
      if (name.trim() && opts.length) out[name.trim()] = opts;
    }
    return Object.keys(out).length ? out : undefined;
  }

  async function fetchTab(id, tab) {
    const url = `https://docs.google.com/spreadsheets/d/${id}/gviz/tq?tqx=out:csv&headers=1&sheet=${encodeURIComponent(tab)}`;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 6000);
    try {
      const res = await fetch(url, { signal: ctrl.signal, cache: "no-store" });
      if (!res.ok) throw new Error(`${tab}: HTTP ${res.status}`);
      const text = await res.text();
      if (/^\s*</.test(text)) throw new Error(`${tab}: the sheet is not shared publicly`);
      return toObjects(parseCSV(text));
    } finally {
      clearTimeout(timer);
    }
  }

  window.loadStore = async function () {
    const base = window.STORE;
    const id = window.SHEET_ID;
    if (!id) return base;
    try {
      const [prods, cats, conf] = await Promise.all([
        fetchTab(id, "Productos"),
        fetchTab(id, "Categorías"),
        fetchTab(id, "Configuración"),
      ]);
      if (!prods.length) throw new Error("Productos is empty");
      const cfg = Object.fromEntries(conf.map((r) => [r.clave, r.valor || ""]));
      const hueOf = (list, id, fallback) => (list.find((x) => x.id === id) || {}).hue ?? fallback;
      const byOrder = (a, b) => (int(a.orden) ?? 9999) - (int(b.orden) ?? 9999);

      return {
        ...base,
        name: cfg.nombre || base.name,
        tagline: cfg.lema || base.tagline,
        whatsapp: int(cfg.whatsapp) ? String(int(cfg.whatsapp)) : base.whatsapp,
        whatsappAlt: int(cfg.whatsapp_alt) ? String(int(cfg.whatsapp_alt)) : null,
        instagram: cfg.instagram || base.instagram,
        transferDiscount: percent(cfg.descuento_transferencia),
        installments: int(cfg.cuotas),
        freeShippingFrom: int(cfg.envio_gratis_desde),
        announcements: Object.keys(cfg)
          .filter((k) => /^anuncio_/.test(k) && cfg[k])
          .sort()
          .map((k) => cfg[k]),
        categories: cats.sort(byOrder).map((c) => ({
          id: c.id,
          name: c.nombre || c.id,
          desc: c.descripcion || "",
          image: image(c.imagen),
          hue: hueOf(base.categories, c.id, 30),
        })),
        products: prods.sort(byOrder).map((p) => ({
          id: p.id,
          name: p.nombre || p.id,
          category: p.categoria,
          price: int(p.precio) || 0,
          short: p.descripcion_corta || "",
          description: (p.descripcion || "").split("\n").map((s) => s.trim()).filter(Boolean),
          variants: variants(p.variantes),
          badge: p.etiqueta || undefined,
          stock: p.disponible === "" ? true : bool(p.disponible),
          image: image(p.imagen),
          hue: hueOf(base.products, p.id, 26),
        })),
        source: "sheet",
      };
    } catch (err) {
      console.warn("[catalog] Google Sheet unavailable, using data.js:", err.message);
      return base;
    }
  };
})();

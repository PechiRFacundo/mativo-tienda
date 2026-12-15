(async function () {
  "use strict";
  // Catalog from the owners' Google Sheet, or data.js as a fallback (see sheet.js).
  const S = await window.loadStore();
  const CART_KEY = "mm_cart";

  // ---------- helpers ----------
  const $ = (sel, root = document) => root.querySelector(sel);
  const esc = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const money = (n) =>
    new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 }).format(n);
  // Optional commercial terms: only shown when configured (sheet "Configuración" or data.js).
  const hasTransfer = S.transferDiscount > 0;
  const hasInstallments = S.installments > 1;
  const hasFreeShipping = S.freeShippingFrom > 0;
  const transferPrice = (p) => Math.round(p * (1 - (S.transferDiscount || 0)));
  const installment = (p) => p / S.installments;
  const waPretty = (n) => `+${n.slice(0, 2)} ${n.slice(3, 5)} ${n.slice(5, 9)}-${n.slice(9)}`;
  const params = new URLSearchParams(location.search);
  const byId = (id) => S.products.find((p) => p.id === id);
  const catName = (id) => (S.categories.find((c) => c.id === id) || {}).name || "";
  const waLink = (text) => `https://wa.me/${S.whatsapp}?text=${encodeURIComponent(text)}`;

  // Placeholder product photo (SVG): swap for real images when available.
  function photo(label, hue = 24, view = 0) {
    const shades = [38, 30, 46];
    const l = shades[view % shades.length];
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 400'>
<rect width='400' height='400' fill='hsl(${hue},28%,93%)'/>
<ellipse cx='200' cy='330' rx='110' ry='14' fill='hsl(${hue},20%,82%)'/>
<path d='M120 150 Q110 330 200 330 Q290 330 280 150 Z' fill='hsl(${hue},38%,${l}%)'/>
<rect x='112' y='128' width='176' height='34' rx='10' fill='hsl(40,8%,${view === 1 ? 62 : 74}%)'/>
<rect x='222' y='40' width='11' height='130' rx='5' transform='rotate(14 228 105)' fill='hsl(40,6%,66%)'/>
<text x='200' y='378' text-anchor='middle' font-family='sans-serif' font-size='15' fill='hsl(${hue},18%,42%)'>${esc(label)}</text>
</svg>`;
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }
  // Real photo when the catalog has one, otherwise the placeholder drawing.
  const pic = (item, label = "Foto pendiente") => item.image || photo(label, item.hue);

  // ---------- cart ----------
  const cart = {
    get() {
      try {
        return JSON.parse(localStorage.getItem(CART_KEY)) || [];
      } catch {
        return [];
      }
    },
    set(items) {
      localStorage.setItem(CART_KEY, JSON.stringify(items));
      renderCart();
    },
    add(id, options = {}, qty = 1) {
      const items = cart.get();
      const key = id + JSON.stringify(options);
      const found = items.find((i) => i.key === key);
      if (found) found.qty += qty;
      else items.push({ key, id, options, qty });
      cart.set(items);
    },
    update(key, qty) {
      cart.set(cart.get().map((i) => (i.key === key ? { ...i, qty } : i)).filter((i) => i.qty > 0));
    },
    total() {
      return cart.get().reduce((sum, i) => sum + (byId(i.id)?.price || 0) * i.qty, 0);
    },
    count() {
      return cart.get().reduce((n, i) => n + i.qty, 0);
    },
  };

  function renderCart() {
    const items = cart.get().filter((i) => byId(i.id));
    $("#cart-count").textContent = cart.count();
    const list = $("#cart-items");
    if (!items.length) {
      list.innerHTML = `<p class="cart-empty">Tu carrito está vacío.</p>`;
    } else {
      list.innerHTML = items
        .map((i) => {
          const p = byId(i.id);
          const opts = Object.entries(i.options).map(([k, v]) => `${esc(k)}: ${esc(v)}`).join(" · ");
          return `<div class="cart-item">
            <img src="${pic(p, "")}" alt="">
            <div>
              <a href="producto.html?id=${encodeURIComponent(p.id)}" class="cart-item-name">${esc(p.name)}</a>
              ${opts ? `<div class="muted small">${opts}</div>` : ""}
              <div class="qty qty-sm" data-key="${esc(i.key)}">
                <button type="button" data-d="-1" aria-label="Quitar uno">−</button>
                <span>${i.qty}</span>
                <button type="button" data-d="1" aria-label="Agregar uno">+</button>
              </div>
            </div>
            <strong>${money(p.price * i.qty)}</strong>
          </div>`;
        })
        .join("");
    }
    const total = cart.total();
    $("#cart-total").textContent = money(total);
    if (hasTransfer) $("#cart-transfer").textContent = money(transferPrice(total));
    if (hasFreeShipping) {
      const missing = S.freeShippingFrom - total;
      $("#cart-shipping").textContent =
        total === 0 ? "" : missing > 0 ? `Te faltan ${money(missing)} para el envío gratis.` : "¡Tenés envío gratis!";
      $("#cart-progress").style.width = Math.min(100, (total / S.freeShippingFrom) * 100) + "%";
    } else {
      $("#cart-shipping").textContent = items.length ? "Coordinamos el envío por WhatsApp. Enviamos a todo el país." : "";
    }
    $("#cart-checkout").toggleAttribute("disabled", !items.length);
  }

  function openCart(open = true) {
    if (open && $("#cart").dataset.step === "done") showCheckout("cart");
    document.body.classList.toggle("cart-open", open);
    $("#cart").setAttribute("aria-hidden", String(!open));
    if (open) $("#cart-close").focus();
  }

  // ---------- checkout: customer form → order record (private sheet) → WhatsApp ----------
  const ORDER_PREFIX = "MTV";
  function newOrderNumber() {
    const d = new Date();
    const ymd = String(d.getFullYear()).slice(2) + String(d.getMonth() + 1).padStart(2, "0") + String(d.getDate()).padStart(2, "0");
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    const rnd = Array.from(crypto.getRandomValues(new Uint8Array(4)), (b) => alphabet[b % alphabet.length]).join("");
    return `${ORDER_PREFIX}-${ymd}-${rnd}`;
  }

  function showCheckout(step) {
    // step: "cart" | "form" | "done"
    $("#cart").dataset.step = step;
    $("#cart-title").textContent = step === "form" ? "Tus datos" : step === "done" ? "¡Pedido enviado!" : "Mi carrito";
    if (step === "form") $("#co-name").focus();
  }

  function sendOrder(order) {
    if (!S.ordersUrl) return;
    const body = JSON.stringify(order);
    try {
      // text/plain + no-cors: a "simple" request, so no CORS preflight against Apps Script.
      fetch(S.ordersUrl, { method: "POST", mode: "no-cors", keepalive: true, headers: { "Content-Type": "text/plain;charset=utf-8" }, body });
    } catch (err) {
      console.warn("[orders] could not record the order:", err);
    }
  }

  function submitCheckout(e) {
    e.preventDefault();
    const form = e.currentTarget;
    if (!form.reportValidity()) return;
    const items = cart.get().filter((i) => byId(i.id));
    if (!items.length) return;
    const f = Object.fromEntries(new FormData(form));
    const number = newOrderNumber();
    const total = cart.total();
    const order = {
      number,
      website: f.website || "", // honeypot: real people leave it empty
      customer: { name: f.name, phone: f.phone, email: f.email || "" },
      delivery: { method: f.delivery, address: f.address || "", city: f.city || "", zip: f.zip || "" },
      payment: f.payment,
      notes: f.notes || "",
      items: items.map((i) => ({ id: i.id, qty: i.qty, options: i.options })),
      total,
    };
    sendOrder(order);

    const lines = items.map((i) => {
      const p = byId(i.id);
      const opts = Object.entries(i.options).map(([k, v]) => `${k}: ${v}`).join(", ");
      return `• ${i.qty} x ${p.name}${opts ? ` (${opts})` : ""} — ${money(p.price * i.qty)}`;
    });
    const transferNote = hasTransfer ? ` (${money(transferPrice(total))} por transferencia)` : "";
    const where =
      f.delivery === "Envío"
        ? `Envío a: ${f.address}, ${f.city}${f.zip ? ` (CP ${f.zip})` : ""}`
        : "Retiro / a coordinar";
    const text =
      `¡Hola ${S.name}! Te hago el pedido *${number}*:\n${lines.join("\n")}\n\n` +
      `Total: ${money(total)}${transferNote}\n` +
      `Nombre: ${f.name}\nEntrega: ${where}\nPago: ${f.payment}` +
      (f.notes ? `\nNotas: ${f.notes}` : "");
    window.open(waLink(text), "_blank", "noopener");

    $("#co-number").textContent = number;
    $("#co-again").href = waLink(text);
    cart.set([]);
    form.reset();
    syncDeliveryFields();
    showCheckout("done");
  }

  function syncDeliveryFields() {
    const ship = $("#checkout-form").elements.delivery.value === "Envío";
    for (const el of document.querySelectorAll(".co-ship")) {
      el.hidden = !ship;
      el.querySelector("input").required = ship && el.dataset.required === "1";
    }
  }

  // ---------- shared shell ----------
  function productCard(p) {
    const out = p.stock === false;
    return `<article class="card${out ? " is-out" : ""}">
      <a href="producto.html?id=${encodeURIComponent(p.id)}" class="card-link">
        <div class="card-img">
          <img src="${pic(p)}" alt="${esc(p.name)}" loading="lazy">
          ${out ? `<span class="badge badge-dark">Sin stock</span>` : p.badge ? `<span class="badge">${esc(p.badge)}</span>` : ""}
        </div>
        <h3 class="card-title">${esc(p.name)}</h3>
        ${p.short ? `<p class="card-short">${esc(p.short)}</p>` : ""}
        <div class="card-price">${money(p.price)}</div>
        ${hasTransfer ? `<div class="card-transfer">${money(transferPrice(p.price))} <span>por transferencia</span></div>` : ""}
        ${hasInstallments ? `<div class="card-installments">${S.installments} cuotas sin interés de ${money(installment(p.price))}</div>` : ""}
      </a>
    </article>`;
  }

  function renderShell() {
    const nav = S.categories
      .map((c) => `<li><a href="categoria.html?c=${c.id}">${esc(c.name)}</a></li>`)
      .join("");
    $("#site-header").innerHTML = `
      <div class="announce" role="region" aria-label="Promociones">
        <div class="container announce-inner">
          <a href="${S.instagram}" target="_blank" rel="noopener" class="announce-social" aria-label="Instagram">IG</a>
          <p id="announce-text" aria-live="polite">${esc(S.announcements[0])}</p>
          <span></span>
        </div>
      </div>
      <header class="header">
        <div class="container header-inner">
          <button class="icon-btn menu-btn" id="menu-btn" aria-label="Abrir menú" aria-expanded="false">☰</button>
          <form class="search" action="categoria.html" role="search">
            <input type="search" name="q" placeholder="¿Qué estás buscando?" aria-label="Buscar productos" value="${esc(params.get("q") || "")}">
            <button aria-label="Buscar">⌕</button>
          </form>
          <a href="index.html" class="logo">${esc(S.name)}</a>
          <div class="header-actions">
            <a href="${waLink("¡Hola! Tengo una consulta.")}" target="_blank" rel="noopener" class="icon-link">Ayuda</a>
            <button class="icon-link cart-btn" id="cart-btn" aria-label="Abrir carrito">
              Carrito <span class="cart-count" id="cart-count">0</span>
            </button>
          </div>
        </div>
        <nav class="nav" id="nav" aria-label="Categorías">
          <ul class="container">
            <li><a href="index.html">Inicio</a></li>
            ${nav}
            <li><a href="categoria.html">Todos los productos</a></li>
          </ul>
        </nav>
      </header>`;

    const cats = S.categories.map((c) => `<li><a href="categoria.html?c=${c.id}">${esc(c.name)}</a></li>`).join("");
    const phones = [S.whatsapp, S.whatsappAlt]
      .filter(Boolean)
      .map((n) => `<li><a href="https://wa.me/${n}" target="_blank" rel="noopener">WhatsApp ${waPretty(n)}</a></li>`)
      .join("");
    $("#site-footer").innerHTML = `
      <section class="benefits" aria-label="¿Por qué elegir ${esc(S.name)}?">
        <div class="container benefits-grid">
          ${S.features.map((f) => `<div><strong>${esc(f.title)}</strong><span>${esc(f.text)}</span></div>`).join("")}
        </div>
      </section>
      <footer class="footer">
        <div class="container footer-grid">
          <div>
            <div class="logo logo-light">${esc(S.name)}</div>
            <p>${esc(S.tagline)}</p>
          </div>
          <div><h4>Categorías</h4><ul>${cats}</ul></div>
          <div>
            <h4>Contacto</h4>
            <ul>
              ${phones}
              <li>Envíos a todo el país</li>
            </ul>
          </div>
          <div>
            <h4>Seguinos</h4>
            <ul><li><a href="${S.instagram}" target="_blank" rel="noopener">Instagram @matesmativo</a></li></ul>
          </div>
        </div>
        <div class="container footer-bottom">© ${new Date().getFullYear()} ${esc(S.name)}. Todos los derechos reservados.</div>
      </footer>
      <a class="wa-float" href="${waLink("¡Hola! Tengo una consulta.")}" target="_blank" rel="noopener" aria-label="Escribinos por WhatsApp">WhatsApp</a>
      <div class="cart-overlay" id="cart-overlay"></div>
      <aside class="cart" id="cart" aria-hidden="true" aria-label="Carrito">
        <div class="cart-head">
          <h2 id="cart-title">Mi carrito</h2>
          <button class="icon-btn" id="cart-close" aria-label="Cerrar carrito">✕</button>
        </div>
        <div class="cart-items" id="cart-items"></div>
        <div class="cart-foot">
          ${hasFreeShipping ? `<div class="progress"><div id="cart-progress"></div></div>` : ""}
          <p class="small muted" id="cart-shipping"></p>
          <div class="row"><span>Total</span><strong id="cart-total"></strong></div>
          ${hasTransfer ? `<div class="row small"><span>Por transferencia</span><span id="cart-transfer"></span></div>` : ""}
          <button class="btn btn-primary btn-block" id="cart-checkout">Continuar</button>
        </div>
        <form class="checkout" id="checkout-form" novalidate>
          <div class="checkout-body">
            <label>Nombre y apellido *<input name="name" id="co-name" required maxlength="80" autocomplete="name"></label>
            <label>Teléfono (WhatsApp) *<input name="phone" required maxlength="30" inputmode="tel" autocomplete="tel" pattern="[0-9 +()\-]{8,}" placeholder="11 2345-6789"></label>
            <label>Email (opcional)<input name="email" type="email" maxlength="120" autocomplete="email"></label>
            <fieldset>
              <legend>Entrega *</legend>
              <label class="radio"><input type="radio" name="delivery" value="Envío" checked> Envío a domicilio</label>
              <label class="radio"><input type="radio" name="delivery" value="Retiro"> Retiro / lo coordinamos</label>
            </fieldset>
            <label class="co-ship" data-required="1">Dirección *<input name="address" maxlength="120" autocomplete="street-address"></label>
            <div class="co-row">
              <label class="co-ship" data-required="1">Localidad *<input name="city" maxlength="60" autocomplete="address-level2"></label>
              <label class="co-ship">CP<input name="zip" maxlength="10" inputmode="numeric" autocomplete="postal-code"></label>
            </div>
            <label>Forma de pago *
              <select name="payment" required>
                <option>Transferencia</option>
                <option>Mercado Pago</option>
                <option>Efectivo</option>
              </select>
            </label>
            <label>Notas (opcional)<textarea name="notes" rows="2" maxlength="300" placeholder="Horario, regalo, grabado…"></textarea></label>
            <label class="hp" aria-hidden="true">Sitio web<input name="website" tabindex="-1" autocomplete="off"></label>
            <p class="small muted">Usamos estos datos solo para preparar y entregar tu pedido.</p>
          </div>
          <div class="cart-foot">
            <button class="btn btn-primary btn-block" type="submit">Enviar pedido por WhatsApp</button>
            <button class="btn btn-link btn-block" type="button" id="co-back">← Volver al carrito</button>
          </div>
        </form>
        <div class="checkout-done" id="checkout-done">
          <p>Tu número de pedido es</p>
          <p class="co-number" id="co-number"></p>
          <p class="small muted">Se abrió WhatsApp con el detalle. Si no se abrió, tocá el botón.</p>
          <a class="btn btn-primary btn-block" id="co-again" target="_blank" rel="noopener">Abrir WhatsApp</a>
          <button class="btn btn-link btn-block" type="button" id="co-close">Seguir mirando</button>
        </div>
      </aside>`;

    // announcement rotation
    let a = 0;
    if (S.announcements.length > 1 && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setInterval(() => {
        a = (a + 1) % S.announcements.length;
        $("#announce-text").textContent = S.announcements[a];
      }, 4000);
    }

    $("#menu-btn").addEventListener("click", (e) => {
      const open = document.body.classList.toggle("nav-open");
      e.currentTarget.setAttribute("aria-expanded", String(open));
    });
    $("#cart-btn").addEventListener("click", () => openCart(true));
    $("#cart-close").addEventListener("click", () => openCart(false));
    $("#cart-overlay").addEventListener("click", () => openCart(false));
    document.addEventListener("keydown", (e) => e.key === "Escape" && openCart(false));
    $("#cart-checkout").addEventListener("click", () => showCheckout("form"));
    $("#checkout-form").addEventListener("submit", submitCheckout);
    $("#checkout-form").addEventListener("change", (e) => e.target.name === "delivery" && syncDeliveryFields());
    $("#co-back").addEventListener("click", () => showCheckout("cart"));
    $("#co-close").addEventListener("click", () => { showCheckout("cart"); openCart(false); });
    showCheckout("cart");
    syncDeliveryFields();
    $("#cart-items").addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-d]");
      if (!btn) return;
      const key = btn.parentElement.dataset.key;
      const item = cart.get().find((i) => i.key === key);
      if (item) cart.update(key, item.qty + Number(btn.dataset.d));
    });
    renderCart();
  }

  // ---------- pages ----------
  function pageHome() {
    $("#hero-img").src = "img/hero.jpg";
    $("#home-cats").innerHTML = S.categories
      .map(
        (c) => `<a class="cat-tile" href="categoria.html?c=${c.id}">
          <img src="${c.image || photo("", c.hue, 2)}" alt="" loading="lazy">
          <span><strong>${esc(c.name)}</strong><small>${esc(c.desc)}</small></span>
        </a>`
      )
      .join("");
    $("#home-featured").innerHTML = S.products.slice(0, 8).map(productCard).join("");
    $("#custom-cta").href = waLink("¡Hola! Quiero consultar por regalos empresariales / combos.");
  }

  function pageCategory() {
    const c = params.get("c");
    const q = (params.get("q") || "").trim().toLowerCase();
    let list = S.products.filter((p) => (!c || p.category === c) && (!q || p.name.toLowerCase().includes(q)));
    const title = q ? `Resultados para “${params.get("q")}”` : c ? catName(c) : "Todos los productos";
    document.title = `${title} · ${S.name}`;
    $("#cat-title").textContent = title;
    $("#crumb-current").textContent = title;
    $("#cat-chips").innerHTML =
      `<a href="categoria.html" class="chip${!c ? " is-active" : ""}">Todos</a>` +
      S.categories
        .map((x) => `<a href="categoria.html?c=${x.id}" class="chip${x.id === c ? " is-active" : ""}">${esc(x.name)}</a>`)
        .join("");

    const render = () => {
      const sort = $("#cat-sort").value;
      const sorted = [...list].sort((a, b) =>
        sort === "asc" ? a.price - b.price : sort === "desc" ? b.price - a.price : 0
      );
      $("#cat-count").textContent = `${sorted.length} producto${sorted.length === 1 ? "" : "s"}`;
      $("#cat-grid").innerHTML = sorted.length
        ? sorted.map(productCard).join("")
        : `<p class="muted">No encontramos productos. <a href="categoria.html">Ver todos</a></p>`;
    };
    $("#cat-sort").addEventListener("change", render);
    render();
  }

  function pageProduct() {
    const p = byId(params.get("id")) || S.products[0];
    document.title = `${p.name} · ${S.name}`;
    const out = p.stock === false;

    // breadcrumb
    $("#crumb-cat").textContent = catName(p.category);
    $("#crumb-cat").href = `categoria.html?c=${p.category}`;
    $("#crumb-current").textContent = p.name;

    // gallery
    const views = p.image ? [p.image] : [photo("Foto pendiente", p.hue)];
    const main = $("#gallery-main");
    main.src = views[0];
    main.alt = p.name;
    $("#gallery-thumbs").hidden = views.length < 2;
    $("#gallery-thumbs").innerHTML = views
      .map(
        (src, i) =>
          `<button type="button" class="${i === 0 ? "is-active" : ""}" aria-label="Ver foto ${i + 1}"><img src="${src}" alt=""></button>`
      )
      .join("");
    $("#gallery-thumbs").addEventListener("click", (e) => {
      const btn = e.target.closest("button");
      if (!btn) return;
      [...btn.parentElement.children].forEach((b) => b.classList.toggle("is-active", b === btn));
      main.src = btn.querySelector("img").src;
    });

    // info
    $("#p-name").textContent = p.name;
    $("#p-price").textContent = money(p.price);
    if (hasTransfer) $("#p-transfer").textContent = money(transferPrice(p.price));
    else $("#p-transfer-box").remove();
    if (hasInstallments) $("#p-installments").textContent = `${S.installments} cuotas sin interés de ${money(installment(p.price))}`;
    else $("#p-installments-box").remove();
    if (hasFreeShipping) $("#p-free").textContent = `Envío gratis superando los ${money(S.freeShippingFrom)}`;
    else $("#p-free").remove();
    $("#p-trust").innerHTML = S.features
      .map((f) => `<li><strong>${esc(f.title)}</strong><span>${esc(f.text)}</span></li>`)
      .join("");
    $("#p-desc").innerHTML = (p.description || []).map((d) => `<p>${esc(d)}</p>`).join("");

    // variants
    const chosen = {};
    $("#p-variants").innerHTML = Object.entries(p.variants || {})
      .map(([name, opts]) => {
        chosen[name] = opts[0];
        return `<fieldset class="variant" data-name="${esc(name)}">
          <legend>${esc(name)}: <strong>${esc(opts[0])}</strong></legend>
          ${opts
            .map((o, i) => `<button type="button" class="opt${i === 0 ? " is-active" : ""}" aria-pressed="${i === 0}">${esc(o)}</button>`)
            .join("")}
        </fieldset>`;
      })
      .join("");
    $("#p-variants").addEventListener("click", (e) => {
      const btn = e.target.closest(".opt");
      if (!btn) return;
      const fs = btn.closest(".variant");
      fs.querySelectorAll(".opt").forEach((b) => {
        b.classList.toggle("is-active", b === btn);
        b.setAttribute("aria-pressed", String(b === btn));
      });
      chosen[fs.dataset.name] = btn.textContent;
      fs.querySelector("legend strong").textContent = btn.textContent;
    });

    // quantity + add
    let qty = 1;
    $("#p-qty").addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-d]");
      if (!btn) return;
      qty = Math.max(1, qty + Number(btn.dataset.d));
      $("#p-qty span").textContent = qty;
    });
    const add = $("#p-add");
    if (out) {
      add.textContent = "Sin stock";
      add.disabled = true;
    }
    add.addEventListener("click", () => {
      cart.add(p.id, { ...chosen }, qty);
      openCart(true);
    });
    $("#p-help").href = waLink(`¡Hola! Tengo una consulta sobre "${p.name}".`);

    // shipping estimate (placeholder: no carrier integrated)
    $("#cp-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const cp = $("#cp-input").value.trim();
      $("#cp-result").textContent = /^\d{4}$|^[A-Za-z]\d{4}[A-Za-z]{3}$/.test(cp)
        ? `Para el CP ${cp} te confirmamos costo y plazo por WhatsApp. (Integrá acá tu proveedor de envíos.)`
        : "Ingresá un código postal válido (ej.: 3000).";
    });

    // similar
    const similar = S.products.filter((x) => x.id !== p.id && x.category === p.category);
    const fill = S.products.filter((x) => x.id !== p.id && x.category !== p.category);
    $("#similar").innerHTML = [...similar, ...fill].slice(0, 8).map(productCard).join("");
    $("#explore").innerHTML = S.categories
      .map((c) => `<a href="categoria.html?c=${c.id}" class="chip chip-lg">${esc(c.name)}</a>`)
      .join("");
  }

  // ---------- boot ----------
  renderShell();
  ({ home: pageHome, category: pageCategory, product: pageProduct })[document.body.dataset.page]?.();
  hidePreloader();
  markLoadedImages();

  // Stops the placeholder shimmer behind each image once it has loaded.
  function markLoadedImages() {
    const mark = (img) => img.setAttribute("data-loaded", "");
    const watch = (img) => (img.complete && img.naturalWidth ? mark(img) : img.addEventListener("load", () => mark(img), { once: true }));
    document.querySelectorAll("img").forEach(watch);
    new MutationObserver((muts) =>
      muts.forEach((m) => m.addedNodes.forEach((n) => n.nodeType === 1 && (n.tagName === "IMG" ? watch(n) : n.querySelectorAll("img").forEach(watch))))
    ).observe(document.body, { childList: true, subtree: true });
  }

  // Lift the loading curtain once the main image is ready (at most 2.5 s after rendering).
  function hidePreloader() {
    const el = $("#preloader");
    if (!el) return;
    const main = $("#hero-img, #gallery-main, .card-img img");
    const ready = main && main.src && !main.complete
      ? new Promise((r) => { main.addEventListener("load", r, { once: true }); main.addEventListener("error", r, { once: true }); })
      : Promise.resolve();
    Promise.race([ready, new Promise((r) => setTimeout(r, 2500))]).then(() => {
      el.classList.add("is-done");
      setTimeout(() => el.remove(), 400);
    });
  }
})();

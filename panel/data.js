// Store configuration and catalog.
// Source: investigaciones/matesmativo/ficha.md (Instagram @matesmativo + "Catalogo Mativo" on Canva, 2026-12-14).
// Fields marked CONFIRMAR are ambiguous in the sources and need the owner's confirmation.
window.STORE = {
  name: "Mativo",
  tagline: "Siempre hay un buen motivo para un Mate.",
  whatsapp: "5491132622805", // +54 11 3262-2805 (Instagram + catalog)
  whatsappAlt: "5491162046487", // +54 11 6204-6487 (catalog)
  instagram: "https://www.instagram.com/matesmativo/",
  // Not published by the brand: set a number to enable the related UI.
  transferDiscount: null, // e.g. 0.10 for 10% off by bank transfer
  installments: null, // e.g. 3 for "3 cuotas sin interés"
  freeShippingFrom: null, // ARS threshold for free shipping
  announcements: [
    "Esta Navidad, regalá un mate · ¡Hay combos!",
    "Envíos a todo el país",
    "Regalos empresariales · Consultanos por WhatsApp",
  ],
  features: [
    { title: "Calidad garantizada", text: "Productos seleccionados con los más altos estándares." },
    { title: "Tradición auténtica", text: "Cada producto respeta la cultura y el ritual del mate." },
    { title: "Envío rápido", text: "Recibí tu pedido en la puerta de tu casa." },
    { title: "Atención personal", text: "Te asesoramos por WhatsApp para que elijas lo mejor." },
  ],
  categories: [
    { id: "mates", name: "Mates", hue: 22, desc: "Criollos, imperiales, rancheros y más" },
    { id: "bombillas", name: "Bombillas", hue: 45, desc: "Inox, finas y bombillones" },
    { id: "termos", name: "Termos", hue: 150, desc: "Calor perfecto en cada cebada" },
    { id: "yerberos", name: "Yerberos", hue: 28, desc: "Tradición en cada detalle" },
    { id: "yerbas", name: "Yerbas", hue: 95, desc: "Todo lo que necesitás" },
  ],
  products: [
    // ---------- Mates ----------
    {
      id: "torpedo",
      name: "Mate Torpedo",
      category: "mates",
      price: 55000, // CONFIRMAR: catalog p.8 says $50.000, p.9 says $55.000
      hue: 20,
      short: "Forma inconfundible. Diseño moderno y original.",
      description: [
        "Un mate que desafía lo convencional: el Torpedo destaca por su forma distintiva y un diseño que irradia modernidad y originalidad. Es la elección perfecta para quienes buscan un estilo único.",
        "Forma inconfundible: su silueta aerodinámica y estilizada lo hace reconocible al instante.",
        "Diseño moderno y original: pensado para el cebador contemporáneo, combina estética y funcionalidad.",
        "Calidad superior: fabricado con materiales seleccionados para una durabilidad excepcional.",
      ],
    },
    {
      id: "imperial-premium",
      name: "Mate Imperial Premium",
      category: "mates",
      price: 40000,
      hue: 30,
      badge: "El más exclusivo",
      short: "Acabado premium y detalles únicos.",
      description: [
        "Tradición y lujo en una verdadera joya artesanal: una pieza inigualable para tus momentos.",
        "Diseñado para los paladares más exigentes, confeccionado con materiales y acabados excepcionales.",
      ],
    },
    {
      id: "camionero",
      name: "Mate Camionero",
      category: "mates",
      price: 35000,
      hue: 26,
      short: "Grande y resistente. Ideal para el campo y el asado.",
      description: [
        "Grande, robusto y con un estilo inconfundible: el compañero perfecto para quienes disfrutan de un mate duradero y abundante.",
        "Capacidad generosa: pensado para cebadas largas, aprox. 250–300 ml.",
        "Materiales de calidad: calabaza seleccionada elaborada artesanalmente, forrada en cuero genuino y con virola de alpaca.",
        "Durabilidad: su construcción robusta lo convierte en un mate para toda la vida.",
        "Uso ideal: campo, asados, reuniones al aire libre o largas jornadas de trabajo.",
      ],
    },
    {
      id: "imperial-algarrobo-dije",
      name: "Imperial Algarrobo con Dije",
      category: "mates",
      price: 28000,
      hue: 18,
      short: "Con tapa incluida. Máxima practicidad y estilo.",
      description: [
        "El mate imperial definitivo, ahora con la practicidad de una tapa. Diseñado para quienes valoran la elegancia y la funcionalidad en cada cebada.",
        "Higiene y protección: mantiene tu yerba protegida y libre de impurezas, ideal para transportar.",
        "Temperatura ideal: ayuda a conservar el calor de la yerba por más tiempo.",
        "Comodidad en movimiento: evita derrames y facilita llevar tu mate a donde vayas.",
      ],
    },
    {
      id: "imperial-algarrobo",
      name: "Mate Imperial Algarrobo",
      category: "mates",
      price: 23500, // CONFIRMAR: catalog p.3 says $22.500, p.6 says $23.500
      hue: 18,
      short: "Con aro metálico. Diseño elegante y duradero.",
      description: [
        "Experimentá la tradición con un toque de sofisticación. Este mate imperial, con su distintivo aro metálico, es una pieza de diseño que eleva cada momento de disfrute.",
        "Aro de plata: detalles finos que garantizan durabilidad y un acabado brillante.",
        "Materiales premium y base robusta, diseñada para evitar derrames.",
      ],
    },
    {
      id: "ranchero",
      name: "Mate Ranchero",
      category: "mates",
      price: 22500,
      hue: 24,
      short: "Estilo campero. Robusto, auténtico y duradero.",
      description: [
        "El Mate Ranchero encarna la esencia del campo argentino. Fabricado artesanalmente con maderas seleccionadas y, a menudo, detalles en cuero, es sinónimo de robustez y durabilidad.",
        "Su diseño campero está pensado para resistir el uso diario. Ideal para quienes valoran la autenticidad y la tradición en cada cebada.",
      ],
    },
    {
      id: "criollo",
      name: "Mate Criollo",
      category: "mates",
      price: 20000,
      hue: 28,
      short: "El clásico de siempre. Curado artesanal.",
      description: [
        "El mate criollo representa la conexión más profunda con la cultura del mate. Cada criollo es una pieza única, curada artesanalmente para realzar el sabor de tu yerba.",
        "Material: calabaza natural de alta calidad.",
        "Diseño: forma ergonómica y robusta, ideal para el uso diario.",
        "Excelente retención de calor para mates duraderos.",
      ],
    },
    {
      id: "camionero-algarrobo",
      name: "Mate Camionero Algarrobo",
      category: "mates",
      price: 18000,
      hue: 22,
      short: "Versión compacta del clásico. Comodidad en cada cebada.",
      description: [
        "Nuestra versión compacta y optimizada del clásico camionero: la misma robustez en un tamaño más manejable.",
        "Practicidad y portabilidad: su tamaño reducido lo hace perfecto para llevar a todas partes.",
        "Comodidad en cada cebada: ergonomía pensada para un agarre confortable.",
        // CONFIRMAR: catalog names it "Algarrobo" but describes "calabaza seleccionada y aro de alpaca".
      ],
    },
    // ---------- Bombillas ----------
    {
      id: "bombillon-premium",
      name: "Bombillón Premium",
      category: "bombillas",
      price: 25000,
      hue: 45,
      short: "Cada cebada merece el mejor compañero.",
      description: ["Bombillón premium para tu mate de todos los días."],
    },
    {
      id: "bombillon-brasilero",
      name: "Bombillón Brasilero",
      category: "bombillas",
      price: 20000,
      hue: 42,
      short: "Cada cebada merece el mejor compañero.",
      description: ["Bombillón estilo brasilero."],
    },
    {
      id: "bombillon",
      name: "Bombillón",
      category: "bombillas",
      price: 18500,
      hue: 40,
      short: "Cada cebada merece el mejor compañero.",
      description: ["Bombillón clásico."],
    },
    {
      id: "bombilla-inox",
      name: "Bombilla Inoxidable",
      category: "bombillas",
      price: 5000,
      hue: 200,
      short: "La bombilla inox de bolsillo.",
      description: ["Bombilla de acero inoxidable."],
    },
    // ---------- Termos ----------
    {
      id: "termo-acero",
      name: "Termo Acero Inoxidable",
      category: "termos",
      price: 23500,
      hue: 150,
      short: "Mantiene el agua caliente por horas.",
      description: ["Mantiene el agua caliente por horas. Diseño ergonómico, resistente y duradero."],
    },
    // ---------- Yerberos ----------
    {
      id: "yerbero",
      name: "Yerbero",
      category: "yerberos",
      price: 15000,
      hue: 28,
      short: "Conservá la frescura de tu yerba con estilo.",
      description: [
        "Diseñados para conservar la frescura de tu yerba con estilo y durabilidad.",
        "Marrón: diseño cálido y clásico. Beige: acabado suave, look limpio y natural. Verde: fresco y moderno. Negro: terminación sobria y versátil.",
      ],
      variants: { Color: ["Marrón", "Beige", "Verde", "Negro"] },
    },
    // ---------- Yerbas ----------
    { id: "rei-verde-premium", name: "Rei Verde Premium 1 kg", category: "yerbas", price: 12500, hue: 95, short: "Yerba mate.", description: ["Rei Verde Premium, 1 kg."] },
    { id: "esmeralda", name: "Esmeralda", category: "yerbas", price: 12500, hue: 110, short: "Yerba mate.", description: ["Yerba Esmeralda."] },
    { id: "baldo", name: "Baldo", category: "yerbas", price: 11500, hue: 100, short: "Yerba mate.", description: ["Yerba Baldo."] },
    { id: "canarias", name: "Canarias", category: "yerbas", price: 11500, hue: 90, short: "Yerba mate.", description: ["Yerba Canarias."] },
    { id: "rei-verde-tradicional", name: "Rei Verde Tradicional", category: "yerbas", price: 10500, hue: 95, short: "Yerba mate.", description: ["Rei Verde Tradicional."] },
    { id: "mate-rojo-especial", name: "Mate Rojo Especial", category: "yerbas", price: 7000, hue: 5, short: "Yerba mate.", description: ["Mate Rojo Especial."] },
    { id: "mate-rojo-tradicional", name: "Mate Rojo Tradicional", category: "yerbas", price: 7000, hue: 5, short: "Yerba mate.", description: ["Mate Rojo Tradicional."] },
    { id: "rei-verde-roja", name: "Rei Verde Roja", category: "yerbas", price: 3500, hue: 0, short: "Yerba mate.", description: ["Rei Verde Roja."] },
  ],
};

// Owners' admin panel ("Mativo · Panel de administración"). The site reads it when the sheet is
// shared as "Anyone with the link: Viewer"; otherwise it uses the data above. Set to "" to disable.
// Demo: no sheet yet. When the owners set up their own Google account, put their catalog sheet ID here.
window.SHEET_ID = "";

// Web app URL of the "Mativo Pedidos API" Apps Script (apps-script/orders-api). Checkout posts each
// order there so it shows up in the owners' panel. Empty = orders only go to WhatsApp.
window.STORE.ordersUrl = "";

// Product photos (site/img), taken from the "Catalogo Mativo" Canva design.
(function () {
  const productImages = {
    torpedo: "torpedo.jpg",
    "imperial-premium": "imperial-premium.jpg",
    camionero: "camionero.jpg",
    "imperial-algarrobo-dije": "imperial-algarrobo-dije.jpg",
    "imperial-algarrobo": "imperial-algarrobo.jpg",
    ranchero: "ranchero.jpg",
    criollo: "criollo.jpg",
    "camionero-algarrobo": "camionero-algarrobo.jpg",
    "bombillon-premium": "bombillas.jpg",
    "bombillon-brasilero": "bombillas.jpg",
    bombillon: "bombillas.jpg",
    "bombilla-inox": "bombillas.jpg",
    "termo-acero": "termo-acero.jpg",
    yerbero: "yerbero-1.jpg",
  };
  const categoryImages = {
    mates: "imperial-algarrobo.jpg",
    bombillas: "bombillas.jpg",
    termos: "termo-acero.jpg",
    yerberos: "yerbero-1.jpg",
  };
  for (const p of window.STORE.products) if (productImages[p.id]) p.image = "img/" + productImages[p.id];
  for (const c of window.STORE.categories) if (categoryImages[c.id]) c.image = "img/" + categoryImages[c.id];
})();

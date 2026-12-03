// =========================================================================
// ICONIC - LÓGICA PRINCIPAL & SISTEMA DE STREETWEAR E-COMMERCE
// =========================================================================

// Aplicar tema y favicon guardado de inmediato al cargar el script para evitar parpadeos visuales
(function() {
  function hexToRgbValues(hex) {
    if (!hex) return '255, 255, 255';
    let c = hex.replace('#', '');
    if (c.length === 3) c = c.split('').map(x => x + x).join('');
    const num = parseInt(c, 16);
    return `${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}`;
  }

  function getContrastYIQ(hex) {
    if (!hex) return '#050508';
    let c = hex.replace('#', '');
    if (c.length === 3) c = c.split('').map(x => x + x).join('');
    const r = parseInt(c.substr(0, 2), 16);
    const g = parseInt(c.substr(2, 2), 16);
    const b = parseInt(c.substr(4, 2), 16);
    const yiq = ((r * 299) + (g * 587) + (b * 114)) / 1000;
    return (yiq >= 145) ? '#050508' : '#ffffff';
  }

  try {
    let savedTheme = localStorage.getItem('iconic_theme') || 'onyx';
    // Erradicación completa del tema blanco: si existía en localStorage, restablecer inmediatamente a onyx
    if (savedTheme === 'light') {
      savedTheme = 'onyx';
      try {
        localStorage.setItem('iconic_theme', 'onyx');
      } catch (e) {}
    }
    const savedCustom = localStorage.getItem('iconic_custom_color');
    document.documentElement.classList.remove('light-theme');
    document.documentElement.setAttribute('data-theme', savedTheme);
    if (savedTheme === 'custom' && savedCustom) {
      const rgb = hexToRgbValues(savedCustom);
      const textOnAccent = getContrastYIQ(savedCustom);
      document.documentElement.style.setProperty('--accent-primary', savedCustom);
      document.documentElement.style.setProperty('--accent-glow', `rgba(${rgb}, 0.22)`);
      document.documentElement.style.setProperty('--accent-glow-strong', `rgba(${rgb}, 0.36)`);
      document.documentElement.style.setProperty('--accent-subtle', `rgba(${rgb}, 0.09)`);
      document.documentElement.style.setProperty('--accent-border', `rgba(${rgb}, 0.25)`);
      document.documentElement.style.setProperty('--accent-border-hover', `rgba(${rgb}, 0.5)`);
      document.documentElement.style.setProperty('--accent-gradient', `linear-gradient(135deg, ${savedCustom} 0%, #ffffff 100%)`);
      document.documentElement.style.setProperty('--text-on-accent', textOnAccent);
      document.documentElement.style.setProperty('--hero-glow-1', `rgba(${rgb}, 0.15)`);
      document.documentElement.style.setProperty('--border-subtle', `rgba(${rgb}, 0.12)`);
      document.documentElement.style.setProperty('--border-medium', `rgba(${rgb}, 0.22)`);
    }
  } catch (e) {}

  const IS_IN_PAGES_DIR = /\/pages\/[^/]*$/i.test(window.location.pathname);
  const ROOT_PREFIX = IS_IN_PAGES_DIR ? '../' : '';
  const PAGES_PREFIX = IS_IN_PAGES_DIR ? '' : 'pages/';

  function canonicalAssetPath(relPath) {
    if (!relPath) return 'assets/logo.jpg';
    if (/^(https?:|file:|data:|blob:)/i.test(relPath)) return relPath;
    return String(relPath).replace(/^(\.\.\/|\.\/|\/)+/, '');
  }

  function assetUrl(relPath) {
    if (!relPath) return '';
    if (/^(https?:|file:|data:|blob:)/i.test(relPath)) return relPath;
    return ROOT_PREFIX + canonicalAssetPath(relPath);
  }

  function pageUrl(pageName) {
    if (!pageName) return '';
    if (/^(https?:|\/|#)/i.test(pageName)) return pageName;
    const clean = String(pageName).replace(/^(\.\.\/|\.\/)+/, '');
    if (clean === 'index.html') return ROOT_PREFIX + 'index.html';
    return PAGES_PREFIX + clean.replace(/^pages\//i, '');
  }

  try {
    if (!document.querySelector("link[rel*='icon']")) {
      const link = document.createElement('link');
      link.rel = 'icon';
      link.type = 'image/jpeg';
      link.href = assetUrl('assets/logo.jpg');
      document.head.appendChild(link);
    }
  } catch (e) {}
})();

document.addEventListener('DOMContentLoaded', () => {

  const IS_IN_PAGES_DIR = /\/pages\/[^/]*$/i.test(window.location.pathname);
  const ROOT_PREFIX = IS_IN_PAGES_DIR ? '../' : '';
  const PAGES_PREFIX = IS_IN_PAGES_DIR ? '' : 'pages/';

  function canonicalAssetPath(relPath) {
    if (!relPath) return 'assets/logo.jpg';
    if (/^(https?:|file:|data:|blob:)/i.test(relPath)) return relPath;
    return String(relPath).replace(/^(\.\.\/|\.\/|\/)+/, '');
  }

  function assetUrl(relPath) {
    if (!relPath) return '';
    if (/^(https?:|file:|data:|blob:)/i.test(relPath)) return relPath;
    return ROOT_PREFIX + canonicalAssetPath(relPath);
  }

  function pageUrl(pageName) {
    if (!pageName) return '';
    if (/^(https?:|\/|#)/i.test(pageName)) return pageName;
    const clean = String(pageName).replace(/^(\.\.\/|\.\/)+/, '');
    if (clean === 'index.html') return ROOT_PREFIX + 'index.html';
    return PAGES_PREFIX + clean.replace(/^pages\//i, '');
  }

  // 1. Resaltado de navegación activa según la página actual
  const navItems = document.querySelectorAll('.nav-links .nav-item');
  const currentPath = window.location.pathname.split('/').pop().toLowerCase();

  navItems.forEach(item => {
    const itemHref = (item.getAttribute('href') || '').split('/').pop().toLowerCase();
    if (itemHref === currentPath || ((currentPath === '' || currentPath === 'index.html') && itemHref === 'home.html')) {
      item.classList.add('active');
    } else {
      item.classList.remove('active');
    }
  });

  // =========================================================================
  // 2. SISTEMA DE DATOS, CUPONES Y PERSISTENCIA DEL CARRITO
  // =========================================================================

  const CART_STORAGE_KEY = 'iconic_cart';
  const FREE_SHIPPING_THRESHOLD = 5000; // Envío gratis sobre RD$ 5,000 (República Dominicana)
  const BASE_SHIPPING_COST = 300;       // Costo de envío nacional express RD$ 300 (República Dominicana)
  const WHATSAPP_PHONE = '18294857677';  // Teléfono WhatsApp oficial ICONIC (829-485-7677)

  let activeCoupon = null;
  try {
    activeCoupon = JSON.parse(sessionStorage.getItem('iconic_coupon') || 'null');
  } catch (e) {
    activeCoupon = null;
  }

  // Base de datos de productos para Buscador y Catálogo
  const ALL_PRODUCTS = [
    // POLERAS (5)
    { id: 'polera-seraphim-black', title: 'POLERA OVERSIZED "SERAPHIM GOTHIC"', category: 'POLERAS', price: 'RD$ 1,750', numericPrice: 1750, img: 'assets/polera-seraphim-black.jpg' },
    { id: 'polera-spider-flame', title: 'POLERA OVERSIZED "SP5DER CYBER FLAME"', category: 'POLERAS', price: 'RD$ 1,750', numericPrice: 1750, img: 'assets/polera-spider-flame.jpg' },
    { id: 'polera-moonlies-ufo', title: 'POLERA OVERSIZED "MOONLIES SCI-FI"', category: 'POLERAS', price: 'RD$ 1,850', numericPrice: 1850, img: 'assets/polera-moonlies-ufo.jpg' },
    { id: 'polera-gothic-cross', title: 'POLERA OVERSIZED "CHROME GOTHIC CROSS"', category: 'POLERAS', price: 'RD$ 1,750', numericPrice: 1750, img: 'assets/polera-gothic-cross.jpg' },
    { id: 'polera-grind-lips', title: 'POLERA OVERSIZED "GRIND LIPS & GRILLZ"', category: 'POLERAS', price: 'RD$ 1,650', numericPrice: 1650, img: 'assets/polera-grind-lips.jpg' },

    // HOODIES (6)
    { id: 'hoodie-fall', title: 'HOODIE "FALL" ICARUS', category: 'HOODIES', price: 'RD$ 3,250', numericPrice: 3250, img: 'assets/hoodie-fall.png' },
    { id: 'hoodie-seraphim', title: 'HOODIE "SERAPHIM" ANGEL', category: 'HOODIES', price: 'RD$ 3,450', numericPrice: 3450, img: 'assets/hoodie-seraphim.jpg' },
    { id: 'hoodie-spider-cyber', title: 'HOODIE "SP5DER CYBER" BONE', category: 'HOODIES', price: 'RD$ 3,450', numericPrice: 3450, img: 'assets/hoodie-spider-white.jpg' },
    { id: 'zip-hoodie-moonlies', title: 'ZIP HOODIE "MOONLIES UFO"', category: 'HOODIES', price: 'RD$ 3,650', numericPrice: 3650, img: 'assets/hoodie-moonlies-ufo.jpg' },
    { id: 'hoodie-grind-lips', title: 'HOODIE "GRIND LIPS"', category: 'HOODIES', price: 'RD$ 3,250', numericPrice: 3250, img: 'assets/hoodie-grind-lips.jpg' },
    { id: 'hoodie-nirvana-heart', title: 'ZIP HOODIE "NIRVANA HEART"', category: 'HOODIES', price: 'RD$ 3,450', numericPrice: 3450, img: 'assets/hoodie-nirvana-heart.jpg' },

    // PANTALONES (5)
    { id: 'pantalon-baggy-letras-grey', title: 'PANTALÓN BAGGY "LETRAS GOTHIC"', category: 'PANTALONES', price: 'RD$ 2,850', numericPrice: 2850, img: 'assets/pantalon-baggy-letras-grey.jpg' },
    { id: 'pantalon-baggy-letras-pink', title: 'PANTALÓN BAGGY "LETRAS PINK"', category: 'PANTALONES', price: 'RD$ 2,850', numericPrice: 2850, img: 'assets/pantalon-baggy-letras-pink.jpg' },
    { id: 'pantalon-baggy-letras-crimson', title: 'PANTALÓN BAGGY "LETRAS BLOOD CRIMSON"', category: 'PANTALONES', price: 'RD$ 2,850', numericPrice: 2850, img: 'assets/pantalon-baggy-letras-crimson.jpg' },
    { id: 'pantalon-cargo-tactical', title: 'PANTALÓN CARGO "TACTICAL PARACHUTE"', category: 'PANTALONES', price: 'RD$ 3,150', numericPrice: 3150, img: 'assets/pantalon-cargo-tactical.jpg' },
    { id: 'pantalon-denim-distressed', title: 'PANTALÓN BAGGY DENIM "RAW DISTRESSED"', category: 'PANTALONES', price: 'RD$ 3,250', numericPrice: 3250, img: 'assets/pantalon-denim-distressed.jpg' }
  ];

  // Conversor de string de precio a número entero
  function parseCLP(priceStr) {
    if (typeof priceStr === 'number') return priceStr;
    const str = String(priceStr || '').trim();
    const digits = str.replace(/[^0-9]/g, '');
    return parseInt(digits, 10) || 0;
  }

  // Formateador de número a moneda Dominicana (RD$ X,XXX)
  function formatCLP(amount) {
    const num = Number(amount) || 0;
    const safeAmount = Math.max(0, Math.round(num));
    return 'RD$ ' + safeAmount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  // Sincronizar precios desde el código HTML del catálogo hacia todo el sistema
  function syncPricesFromDOM() {
    const cards = document.querySelectorAll('.catalog-item[data-id]');
    if (cards.length > 0) {
      const priceMap = {};
      cards.forEach(card => {
        const cardId = card.getAttribute('data-id');
        const priceTag = card.querySelector('.item-price');
        const tagText = priceTag ? priceTag.textContent.trim() : '';
        const attrText = (card.getAttribute('data-price') || '').trim();

        // Máxima prioridad a lo que el usuario editó en el HTML
        const finalPrice = tagText || attrText || '$0';

        // Mantener sincronizados ambos en la tarjeta
        if (priceTag) priceTag.textContent = finalPrice;
        card.setAttribute('data-price', finalPrice);

        const numPrice = parseCLP(finalPrice);
        priceMap[cardId] = { price: finalPrice, numericPrice: numPrice };

        const prod = ALL_PRODUCTS.find(p => p.id === cardId);
        if (prod) {
          prod.price = finalPrice;
          prod.numericPrice = numPrice;
        }
      });

      try {
        localStorage.setItem('iconic_catalog_prices', JSON.stringify(priceMap));
      } catch (e) {}
    } else {
      // En páginas sin tarjetas (ej: carrito.html), cargar los precios que fueron definidos en el catálogo
      try {
        const storedMap = JSON.parse(localStorage.getItem('iconic_catalog_prices') || '{}');
        Object.keys(storedMap).forEach(cardId => {
          const prod = ALL_PRODUCTS.find(p => p.id === cardId);
          if (prod) {
            prod.price = storedMap[cardId].price;
            prod.numericPrice = storedMap[cardId].numericPrice;
          }
        });
      } catch (e) {}
    }
  }
  syncPricesFromDOM();

  // =========================================================================
  // 2.1 SISTEMA DE INVENTARIO & BASE DE DATOS EN LA NUBE (SUPABASE CLOUD)
  // =========================================================================
  let supabaseSyncState = { configured: false, connected: false, lastSync: null, error: null };

  function getSupabaseCredentials() {
    const fileCfg = (typeof window.ICONIC_SUPABASE_CONFIG === 'object' && window.ICONIC_SUPABASE_CONFIG) ? window.ICONIC_SUPABASE_CONFIG : {};
    const url = (fileCfg.url || '').trim().replace(/\/+$/, '');
    const anonKey = (fileCfg.anonKey || '').trim();
    const valid = /^https?:\/\/.+/i.test(url) && anonKey.length > 10;

    return { url, anonKey, valid, source: fileCfg.url ? 'supabase' : 'ninguna' };
  }

  async function supabaseRequest(path, options = {}) {
    const creds = getSupabaseCredentials();
    if (!creds.valid) {
      return { ok: false, status: 0, data: null, error: 'Supabase no configurado' };
    }

    try {
      const headers = {
        apikey: creds.anonKey,
        'Content-Type': 'application/json',
        ...(options.headers || {})
      };
      if (/^eyJ/i.test(creds.anonKey) && !headers.Authorization) {
        headers.Authorization = `Bearer ${creds.anonKey}`;
      }

      const response = await fetch(`${creds.url}/rest/v1/${path}`, {
        method: options.method || 'GET',
        headers,
        body: options.body
      });

      const text = await response.text();
      let data = null;
      if (text) {
        try { data = JSON.parse(text); } catch (_) { data = text; }
      }

      if (!response.ok) {
        return { ok: false, status: response.status, data, error: (data && data.message) || `HTTP ${response.status}` };
      }
      return { ok: true, status: response.status, data, error: null };
    } catch (err) {
      return { ok: false, status: 0, data: null, error: err.message || 'Error de red' };
    }
  }

  const INVENTORY_STORAGE_KEY = 'iconic_product_stock';
  const DEFAULT_STOCK = {
    'polera-seraphim-black': 18,
    'polera-spider-flame': 14,
    'polera-moonlies-ufo': 9,
    'polera-gothic-cross': 12,
    'polera-grind-lips': 15,
    'hoodie-fall': 8,
    'hoodie-seraphim': 11,
    'hoodie-spider-cyber': 10,
    'zip-hoodie-moonlies': 7,
    'hoodie-grind-lips': 12,
    'hoodie-nirvana-heart': 9,
    'pantalon-baggy-letras-grey': 14,
    'pantalon-baggy-letras-pink': 8,
    'pantalon-baggy-letras-crimson': 11,
    'pantalon-cargo-tactical': 13,
    'pantalon-denim-distressed': 6
  };

  function getInventory() {
    try {
      const stored = localStorage.getItem(INVENTORY_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        return { ...DEFAULT_STOCK, ...parsed };
      }
    } catch (e) {}
    return { ...DEFAULT_STOCK };
  }

  function saveInventory(inv) {
    try {
      localStorage.setItem(INVENTORY_STORAGE_KEY, JSON.stringify(inv));
    } catch (e) {}
  }

  function getProductStock(id) {
    const inv = getInventory();
    return typeof inv[id] === 'number' ? inv[id] : (DEFAULT_STOCK[id] || 10);
  }

  async function syncSingleProductStockToSupabase(id, newStock) {
    const creds = getSupabaseCredentials();
    if (!creds.valid) return false;
    const res = await supabaseRequest(`productos?id=eq.${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify({ stock: newStock, updated_at: new Date().toISOString() })
    });
    if (res.ok) {
      supabaseSyncState.connected = true;
      supabaseSyncState.error = null;
      supabaseSyncState.lastSync = new Date().toISOString();
    } else {
      supabaseSyncState.error = res.error;
    }
    return res.ok;
  }

  function setProductStock(id, newQty, syncCloud = true) {
    const inv = getInventory();
    inv[id] = Math.max(0, parseInt(newQty, 10) || 0);
    saveInventory(inv);
    updateDOMStockIndicators();
    if (syncCloud) {
      syncSingleProductStockToSupabase(id, inv[id]);
    }
    return inv[id];
  }

  function deductProductStock(id, qty = 1) {
    const current = getProductStock(id);
    const updated = Math.max(0, current - qty);
    setProductStock(id, updated, true);
    return updated;
  }

  async function syncInventoryFromSupabase(notify = false) {
    const creds = getSupabaseCredentials();
    supabaseSyncState.configured = creds.valid;
    if (!creds.valid) {
      supabaseSyncState.connected = false;
      supabaseSyncState.error = null;
      return false;
    }

    const res = await supabaseRequest('productos?select=id,titulo,categoria,precio,precio_numerico,stock');
    if (!res.ok || !Array.isArray(res.data)) {
      supabaseSyncState.connected = false;
      supabaseSyncState.error = res.error || 'No se pudo consultar tabla productos';
      if (notify) showToast(`⚠️ Error Supabase: ${supabaseSyncState.error}`);
      return false;
    }

    const inv = getInventory();
    res.data.forEach(row => {
      if (!row || !row.id) return;
      if (typeof row.stock === 'number') {
        inv[row.id] = Math.max(0, row.stock);
      }
      const prod = ALL_PRODUCTS.find(p => p.id === row.id);
      if (prod) {
        if (row.precio) prod.price = row.precio;
        if (typeof row.precio_numerico === 'number') prod.numericPrice = row.precio_numerico;
      }
    });

    saveInventory(inv);
    supabaseSyncState.connected = true;
    supabaseSyncState.error = null;
    supabaseSyncState.lastSync = new Date().toISOString();

    updateDOMStockIndicators();
    if (notify) showToast(`☁️ Sincronizado con Supabase (${res.data.length} prendas)`);
    return true;
  }

  function generateUuidV4() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = Math.random() * 16 | 0;
      const v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }

  async function saveOrderToSupabase(orderPayload, cartItems = []) {
    const creds = getSupabaseCredentials();
    if (!creds.valid) return { ok: false, orderId: null };

    const orderId = generateUuidV4();
    const res = await supabaseRequest('pedidos', {
      method: 'POST',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify({ id: orderId, ...orderPayload })
    });
    if (!res.ok) return { ok: false, orderId: null };

    // Guardar líneas normalizadas en tabla relacional pedido_items (si existe en la nube)
    if (Array.isArray(cartItems) && cartItems.length > 0) {
      const lineItems = cartItems.map(item => ({
        pedido_id: orderId,
        producto_id: item.id || null,
        titulo: item.title || 'Prenda ICONIC',
        talla: item.size || null,
        color: item.color || null,
        cantidad: Math.max(1, parseInt(item.qty, 10) || 1),
        precio_unitario: Math.max(0, parseInt(item.numericPrice, 10) || parseCLP(item.price) || 0)
      }));
      await supabaseRequest('pedido_items', {
        method: 'POST',
        headers: { Prefer: 'return=minimal' },
        body: JSON.stringify(lineItems)
      }).catch(() => {});
    }

    return { ok: true, orderId };
  }

  function getEmailJSOverrides() {
    let serviceId = '';
    let templateId = '';
    let publicKey = '';
    try {
      serviceId = (localStorage.getItem('iconic_emailjs_service') || '').trim();
      templateId = (localStorage.getItem('iconic_emailjs_template') || '').trim();
      publicKey = (localStorage.getItem('iconic_emailjs_public') || '').trim();
    } catch (_) {}
    const emailCfg = (typeof window.ICONIC_EMAIL_CONFIG === 'object' && window.ICONIC_EMAIL_CONFIG) ? window.ICONIC_EMAIL_CONFIG : {};
    const ej = emailCfg.emailjs || {};
    return {
      serviceId: serviceId || (ej.serviceId || '').trim(),
      templateId: templateId || (ej.templateId || '').trim(),
      publicKey: publicKey || (ej.publicKey || '').trim(),
      storeOwnerEmail: (emailCfg.storeOwnerEmail || '').trim(),
      useSupabaseEdgeFunction: !!emailCfg.useSupabaseEdgeFunction
    };
  }

  async function sendOrderConfirmationEmail(orderDetails) {
    const cfg = getEmailJSOverrides();

    // 1. Envío automático directo desde navegador vía EmailJS (si está configurado)
    if (cfg.serviceId && cfg.templateId && cfg.publicKey) {
      try {
        const res = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            service_id: cfg.serviceId,
            template_id: cfg.templateId,
            user_id: cfg.publicKey,
            template_params: {
              to_email: orderDetails.cliente_email,
              email: orderDetails.cliente_email,
              reply_to: cfg.storeOwnerEmail || orderDetails.cliente_email,
              bcc_email: cfg.storeOwnerEmail || '',
              order_code: orderDetails.codigo_orden,
              customer_name: orderDetails.cliente_nombre,
              customer_city: orderDetails.cliente_ciudad,
              items_summary: orderDetails.items_resumen,
              total_amount: orderDetails.total_formateado
            }
          })
        });
        if (res.ok) return { sent: true, provider: 'emailjs' };
        const errText = await res.text().catch(() => '');
        console.warn('[ICONIC EmailJS]', res.status, errText);
        return { sent: false, reason: 'emailjs_error', detail: errText };
      } catch (err) {
        console.warn('[ICONIC EmailJS Network]', err);
        return { sent: false, reason: 'network_error' };
      }
    }

    // 2. Envío automático vía Supabase Edge Function + Resend (si está habilitado)
    const creds = getSupabaseCredentials();
    if (cfg.useSupabaseEdgeFunction && creds.valid) {
      try {
        const headers = {
          apikey: creds.anonKey,
          'Content-Type': 'application/json'
        };
        if (/^eyJ/i.test(creds.anonKey)) {
          headers.Authorization = `Bearer ${creds.anonKey}`;
        }
        const res = await fetch(`${creds.url}/functions/v1/send-order-email`, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            ...orderDetails,
            store_owner_email: cfg.storeOwnerEmail || ''
          })
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data && data.ok) return { sent: true, provider: 'supabase_edge' };
        return { sent: false, reason: 'edge_error' };
      } catch (_) {
        return { sent: false, reason: 'network_error' };
      }
    }

    return { sent: false, reason: 'not_configured' };
  }

  async function saveTrackingRecord(trackingRecord) {
    // Guardar respaldo local completo (incluye prendas detalladas para Mis Pedidos)
    try {
      const history = JSON.parse(localStorage.getItem('iconic_orders_history') || '[]');
      const filtered = Array.isArray(history) ? history.filter(o => o.codigo_orden !== trackingRecord.codigo_orden) : [];
      filtered.unshift(trackingRecord);
      localStorage.setItem('iconic_orders_history', JSON.stringify(filtered.slice(0, 30)));
    } catch (_) {}

    const creds = getSupabaseCredentials();
    if (!creds.valid) return false;
    const cloudPayload = {
      codigo_orden: trackingRecord.codigo_orden,
      estado: trackingRecord.estado || 'confirmado',
      ciudad: trackingRecord.ciudad || 'República Dominicana',
      total: trackingRecord.total || 0,
      items_count: trackingRecord.items_count || 1,
      items_resumen: trackingRecord.items_resumen || '',
      created_at: trackingRecord.created_at || new Date().toISOString()
    };
    if (trackingRecord.pedido_id) {
      cloudPayload.pedido_id = trackingRecord.pedido_id;
    }
    let res = await supabaseRequest('rastreo_pedidos', {
      method: 'POST',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify(cloudPayload)
    });
    // Respaldo por si el esquema remoto aún no tiene columna pedido_id
    if (!res.ok && cloudPayload.pedido_id) {
      const { pedido_id, ...legacyPayload } = cloudPayload;
      res = await supabaseRequest('rastreo_pedidos', {
        method: 'POST',
        headers: { Prefer: 'return=minimal' },
        body: JSON.stringify(legacyPayload)
      });
    }
    return res.ok;
  }

  async function queryOrderTracking(rawCode) {
    const cleanCode = String(rawCode || '').trim().toUpperCase().replace(/^#/, '');
    if (!cleanCode) return null;

    const creds = getSupabaseCredentials();
    if (creds.valid) {
      const res = await supabaseRequest(`rastreo_pedidos?codigo_orden=eq.${encodeURIComponent(cleanCode)}&select=*`);
      if (res.ok && Array.isArray(res.data) && res.data.length > 0) {
        return { ...res.data[0], source: 'supabase' };
      }
    }

    try {
      const history = JSON.parse(localStorage.getItem('iconic_orders_history') || '[]');
      if (Array.isArray(history)) {
        const localHit = history.find(o => String(o.codigo_orden || '').toUpperCase() === cleanCode);
        if (localHit) return { ...localHit, source: 'local' };
      }
    } catch (_) {}

    return null;
  }

  async function saveContactToSupabase(contactPayload) {
    const creds = getSupabaseCredentials();
    if (!creds.valid) return false;
    const res = await supabaseRequest('mensajes_contacto', {
      method: 'POST',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify(contactPayload)
    });
    return res.ok;
  }

  async function saveVipToSupabase(email) {
    const creds = getSupabaseCredentials();
    if (!creds.valid) return false;
    const res = await supabaseRequest('suscriptores_vip', {
      method: 'POST',
      headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' },
      body: JSON.stringify({ email })
    });
    return res.ok;
  }

  // Refresca las etiquetas visuales de stock en las tarjetas del catálogo
  function updateDOMStockIndicators() {
    const cards = document.querySelectorAll('.catalog-item[data-id]');
    cards.forEach(card => {
      const id = card.getAttribute('data-id');
      if (!id) return;
      const stock = getProductStock(id);

      // Buscar o crear la etiqueta de stock en la tarjeta
      let stockPill = card.querySelector('.catalog-stock-pill');
      if (!stockPill) {
        stockPill = document.createElement('span');
        stockPill.className = 'catalog-stock-pill';
        const details = card.querySelector('.item-details');
        if (details) {
          const prompt = details.querySelector('.item-action-prompt');
          if (prompt) {
            details.insertBefore(stockPill, prompt);
          } else {
            details.appendChild(stockPill);
          }
        }
      }

      if (stockPill) {
        stockPill.classList.remove('stock-ok', 'stock-low', 'stock-out');
        if (stock === 0) {
          stockPill.classList.add('stock-out');
          stockPill.innerHTML = '🔴 AGOTADO / SOLD OUT';
          card.classList.add('is-sold-out');
        } else if (stock <= 5) {
          stockPill.classList.add('stock-low');
          stockPill.innerHTML = `⚠️ ¡Solo quedan ${stock} unidades!`;
          card.classList.remove('is-sold-out');
        } else {
          stockPill.classList.add('stock-ok');
          stockPill.innerHTML = `✓ Stock disponible: ${stock} uds.`;
          card.classList.remove('is-sold-out');
        }
      }
    });

    // Si el modal de producto está abierto, refrescar su badge de stock
    const modal = document.getElementById('product-modal');
    if (modal && !modal.classList.contains('hidden') && activeProduct) {
      updateModalStockUI(activeProduct.id);
    }
  }

  function updateModalStockUI(productId) {
    const stockBadge = document.querySelector('.modal-stock-badge');
    const addBtn = document.getElementById('modal-add-cart-btn');
    const qtyPlusBtn = document.getElementById('qty-plus');
    const qtyValEl = document.getElementById('qty-val');
    if (!stockBadge) return;

    const stock = getProductStock(productId);
    stockBadge.classList.remove('badge-out', 'badge-low', 'badge-ok');

    if (stock === 0) {
      stockBadge.classList.add('badge-out');
      stockBadge.textContent = '🔴 AGOTADO';
      if (addBtn) {
        addBtn.disabled = true;
        addBtn.innerHTML = 'PRENDA AGOTADA';
        addBtn.style.opacity = '0.5';
        addBtn.style.cursor = 'not-allowed';
      }
      if (qtyPlusBtn) qtyPlusBtn.disabled = true;
      if (qtyValEl) qtyValEl.textContent = '0';
      activeQuantity = 0;
    } else if (stock <= 5) {
      stockBadge.classList.add('badge-low');
      stockBadge.textContent = `⚠️ ¡SOLO ${stock} EN STOCK!`;
      if (addBtn) {
        addBtn.disabled = false;
        addBtn.innerHTML = `AÑADIR AL CARRITO <img src="https://cdn.jsdelivr.net/npm/emoji-datasource-apple@15.0.1/img/apple/64/1f6d2.png" alt="Carrito" class="apple-icon-sm" />`;
        addBtn.style.opacity = '1';
        addBtn.style.cursor = 'pointer';
      }
      if (qtyPlusBtn) qtyPlusBtn.disabled = false;
    } else {
      stockBadge.classList.add('badge-ok');
      stockBadge.textContent = `✓ EN STOCK (${stock} disponibles)`;
      if (addBtn) {
        addBtn.disabled = false;
        addBtn.innerHTML = `AÑADIR AL CARRITO <img src="https://cdn.jsdelivr.net/npm/emoji-datasource-apple@15.0.1/img/apple/64/1f6d2.png" alt="Carrito" class="apple-icon-sm" />`;
        addBtn.style.opacity = '1';
        addBtn.style.cursor = 'pointer';
      }
      if (qtyPlusBtn) qtyPlusBtn.disabled = false;
    }
  }

  // Obtener arreglo de ítems del carrito
  function getCart() {
    try {
      const stored = localStorage.getItem(CART_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          // Sincronizar automáticamente precios guardados con los precios vigentes
          parsed.forEach(item => {
            const currentProd = ALL_PRODUCTS.find(p => p.id === item.id);
            if (currentProd) {
              item.price = currentProd.price;
              item.numericPrice = currentProd.numericPrice;
            }
            const cardEl = document.querySelector(`.catalog-item[data-id="${item.id}"]`);
            if (cardEl) {
              if (!cardEl.getAttribute('data-colors')) item.color = '';
              if (!cardEl.getAttribute('data-sizes')) item.size = '';
            }
          });
          return parsed;
        }
      }
    } catch (e) {
      console.warn('Error al leer el carrito de localStorage:', e);
    }
    return [];
  }

  // Guardar carrito en localStorage y actualizar contadores
  function saveCart(cart) {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch (e) {
      console.warn('Error al guardar el carrito:', e);
    }
    updateAllCartCounters(cart);
  }

  // Calcular totales (descuentos, envío, total general)
  function getCartSummary(cart) {
    const totalItems = cart.reduce((acc, item) => acc + (item.qty || 1), 0);
    const subtotal = cart.reduce((acc, item) => {
      const price = item.numericPrice || parseCLP(item.price);
      return acc + (price * (item.qty || 1));
    }, 0);

    let discount = 0;
    let isFreeShipping = subtotal >= FREE_SHIPPING_THRESHOLD;

    // Lógica de cupones
    if (activeCoupon) {
      if (activeCoupon.code === 'ICONIC10') {
        discount = Math.round(subtotal * 0.10);
      } else if (activeCoupon.code === 'VIP20') {
        discount = Math.round(subtotal * 0.20);
      } else if (activeCoupon.code === 'FREESHIP') {
        isFreeShipping = true;
      }
    }

    const shipping = (subtotal === 0 || isFreeShipping) ? 0 : BASE_SHIPPING_COST;
    const total = Math.max(0, subtotal - discount + shipping);
    const remainingForFree = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
    const freeShippingPercent = subtotal === 0 ? 0 : Math.min(100, Math.round((subtotal / FREE_SHIPPING_THRESHOLD) * 100));

    return {
      totalItems,
      subtotal,
      discount,
      activeCoupon,
      shipping,
      isFreeShipping,
      total,
      remainingForFree,
      freeShippingPercent
    };
  }

  // Actualizar contadores del header
  function updateAllCartCounters(cart = getCart()) {
    const summary = getCartSummary(cart);
    const countEls = document.querySelectorAll('.cart-count, #cart-count');
    countEls.forEach(el => {
      el.textContent = summary.totalItems;
    });
    localStorage.setItem('iconic_cart_count', summary.totalItems.toString());
  }

  // Notificación Toast flotante
  function showToast(htmlMsg) {
    let cartToast = document.getElementById('cart-toast');
    if (!cartToast) {
      cartToast = document.createElement('div');
      cartToast.id = 'cart-toast';
      cartToast.className = 'cart-toast';
      document.body.appendChild(cartToast);
    }
    cartToast.innerHTML = htmlMsg;
    cartToast.classList.add('show');
    clearTimeout(cartToast._timer);
    cartToast._timer = setTimeout(() => {
      cartToast.classList.remove('show');
    }, 3200);
  }

  // =========================================================================
  // 3. GENERADOR DE PEDIDO DIRECTO POR WHATSAPP
  // =========================================================================

  function sendWhatsAppOrder(cart, summary, skipHistorySave = false, orderCodeOverride = null) {
    if (!cart || cart.length === 0) {
      alert('Tu bolsa está vacía. Selecciona prendas del catálogo primero.');
      return;
    }

    const orderCode = orderCodeOverride || ('ICN-' + Math.floor(1000 + Math.random() * 9000));

    if (!skipHistorySave) {
      const itemsResumen = cart.map(i => `${i.title} x${i.qty || 1}`).join(' • ');
      saveTrackingRecord({
        codigo_orden: orderCode,
        estado: 'whatsapp',
        metodo_pago: 'wsp',
        ciudad: 'República Dominicana',
        total: summary.total,
        items_count: summary.totalItems || cart.length,
        items_resumen: itemsResumen,
        items_detalle: cart.map(item => ({
          id: item.id,
          title: item.title,
          img: item.img,
          color: item.color || '',
          size: item.size || '',
          qty: item.qty || 1,
          numericPrice: item.numericPrice || parseCLP(item.price)
        })),
        created_at: new Date().toISOString()
      });
      if (typeof renderMyOrdersList === 'function') renderMyOrdersList();
    }

    let msg = '🔥 *NUEVO PEDIDO ICONIC STREETWEAR* 🔥\n\n';
    msg += `🆔 *Código de Orden:* #${orderCode}\n`;
    msg += 'Hola, quiero comprar las siguientes prendas:\n\n';

    cart.forEach((item, idx) => {
      const itemSubtotal = (item.numericPrice || parseCLP(item.price)) * item.qty;
      const variantParts = [];
      if (item.color) variantParts.push(`Color: ${item.color}`);
      if (item.size) variantParts.push(`Talla: ${item.size}`);
      const variantLine = variantParts.length > 0 ? `   • ${variantParts.join(' | ')}\n` : '';

      msg += `*${idx + 1}. ${item.title}*\n`;
      if (variantLine) msg += variantLine;
      msg += `   • Cantidad: ${item.qty} × ${formatCLP(item.numericPrice)} = ${formatCLP(itemSubtotal)}\n\n`;
    });

    msg += `📦 *Subtotal:* ${formatCLP(summary.subtotal)}\n`;
    if (summary.discount > 0 && summary.activeCoupon) {
      msg += `🏷️ *Descuento Cupón (${summary.activeCoupon.code}):* -${formatCLP(summary.discount)}\n`;
    }
    msg += `🚚 *Envío:* ${summary.isFreeShipping ? 'GRATIS' : formatCLP(summary.shipping)}\n`;
    msg += `💰 *TOTAL A PAGAR:* ${formatCLP(summary.total)}\n\n`;
    msg += '¿Me pueden facilitar los datos bancarios para realizar la transferencia (Banreservas / Banco Popular / BHD)? ¡Muchas gracias!';

    const url = `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank');
  }

  // Aplicar cupón de descuento
  function applyCouponCode(codeStr) {
    const code = (codeStr || '').trim().toUpperCase();
    if (code === 'ICONIC10') {
      activeCoupon = { code: 'ICONIC10', desc: '10% de descuento en tu compra' };
    } else if (code === 'VIP20') {
      activeCoupon = { code: 'VIP20', desc: '20% de descuento exclusivo VIP' };
    } else if (code === 'FREESHIP') {
      activeCoupon = { code: 'FREESHIP', desc: 'Envío 100% Gratis desbloqueado' };
    } else {
      showToast('❌ Cupón no válido. Usa <strong>ICONIC10</strong> o <strong>FREESHIP</strong>.');
      return false;
    }

    sessionStorage.setItem('iconic_coupon', JSON.stringify(activeCoupon));
    showToast(`✅ ¡Cupón <strong>${activeCoupon.code}</strong> aplicado con éxito!`);
    renderCartDrawer();
    renderDedicatedCartPage();
    return true;
  }

  // Eliminar cupón
  function removeCouponCode() {
    activeCoupon = null;
    sessionStorage.removeItem('iconic_coupon');
    showToast('Cupón removido del carrito.');
    renderCartDrawer();
    renderDedicatedCartPage();
  }

  // =========================================================================
  // 4. INYECCIÓN DEL MARQUEE TICKER EN EL TOPE
  // =========================================================================

  function injectTopMarquee() {
    if (document.querySelector('.top-marquee-bar')) return;
    const header = document.querySelector('.navbar-header');
    if (!header) return;

    const marquee = document.createElement('div');
    marquee.className = 'top-marquee-bar';
    marquee.innerHTML = `
      <div class="marquee-track">
        <span class="marquee-item">🔥 NUEVO DROP "FALL" ICARUS DISPONIBLE</span>
        <span class="marquee-dot"></span>
        <span class="marquee-item">🚚 ENVÍO GRATIS EN COMPRAS SOBRE RD$ 5,000</span>
        <span class="marquee-dot"></span>
        <span class="marquee-item">⚡ EDICIONES LIMITADAS — CERO REPOSICIÓN</span>
        <span class="marquee-dot"></span>
        <span class="marquee-item">🏷️ USA EL CUPÓN "ICONIC10" PARA 10% OFF</span>
        <span class="marquee-dot"></span>
        <span class="marquee-item">🔒 PAGO 100% SEGURO & DESPACHO A TODA REPÚBLICA DOMINICANA</span>
        <span class="marquee-dot"></span>
        <!-- Duplicado para loop infinito fluido -->
        <span class="marquee-item">🔥 NUEVO DROP "FALL" ICARUS DISPONIBLE</span>
        <span class="marquee-dot"></span>
        <span class="marquee-item">🚚 ENVÍO GRATIS EN COMPRAS SOBRE RD$ 5,000</span>
        <span class="marquee-dot"></span>
        <span class="marquee-item">⚡ EDICIONES LIMITADAS — CERO REPOSICIÓN</span>
        <span class="marquee-dot"></span>
        <span class="marquee-item">🏷️ USA EL CUPÓN "ICONIC10" PARA 10% OFF</span>
        <span class="marquee-dot"></span>
        <span class="marquee-item">🔒 PAGO 100% SEGURO & DESPACHO A TODA REPÚBLICA DOMINICANA</span>
      </div>
    `;

    document.body.insertBefore(marquee, header);
  }

  // =========================================================================
  // 5. INYECCIÓN DEL BUSCADOR EN VIVO (SEARCH MODAL)
  // =========================================================================

  function injectSearchModal() {
    if (document.getElementById('search-modal-overlay')) return;

    const overlay = document.createElement('div');
    overlay.id = 'search-modal-overlay';
    overlay.className = 'search-modal-overlay';

    overlay.innerHTML = `
      <div class="search-modal-card">
        <button type="button" class="modal-close-btn" id="search-close-btn" title="Cerrar">&times;</button>
        
        <div class="search-input-box">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          </svg>
          <input type="text" id="live-search-input" class="search-input-field" placeholder="Buscar prendas por nombre, tipo (hoodie, polera, cargo)..." autocomplete="off" />
        </div>

        <div id="search-results-list" class="search-results-list">
          <!-- Resultados dinámicos -->
        </div>
      </div>
    `;

    document.body.appendChild(overlay);

    const closeBtn = overlay.querySelector('#search-close-btn');
    if (closeBtn) closeBtn.addEventListener('click', closeSearchModal);

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeSearchModal();
    });

    const searchInput = overlay.querySelector('#live-search-input');
    const resultsList = overlay.querySelector('#search-results-list');

    if (searchInput && resultsList) {
      function renderSearchResults(query) {
        const q = (query || '').toLowerCase().trim();
        const filtered = q === '' 
          ? ALL_PRODUCTS.slice(0, 6) 
          : ALL_PRODUCTS.filter(p => p.title.toLowerCase().includes(q) || p.category.toLowerCase().includes(q));

        if (filtered.length === 0) {
          resultsList.innerHTML = `
            <div style="text-align: center; padding: 30px; color: #8c8ca5;">
              <p>No encontramos prendas para "<strong>${q}</strong>".</p>
              <span style="font-size: 0.8rem;">Prueba buscando "Hoodie", "Polera" o "Cargo".</span>
            </div>
          `;
          return;
        }

        resultsList.innerHTML = '';
        filtered.forEach(p => {
          const itemEl = document.createElement('a');
          itemEl.href = pageUrl('catalogo.html');
          itemEl.className = 'search-result-item';
          itemEl.innerHTML = `
            <div class="search-result-thumb">
              <img src="${assetUrl(p.img)}" alt="${p.title}" />
            </div>
            <div>
              <h4 class="search-result-title">${p.title}</h4>
              <span class="search-result-category">${p.category}</span>
            </div>
            <strong class="search-result-price">${p.price}</strong>
          `;
          itemEl.addEventListener('click', (e) => {
            if (window.location.pathname.includes('catalogo.html')) {
              e.preventDefault();
              closeSearchModal();
              const card = document.querySelector(`[data-id="${p.id}"]`);
              if (card) {
                card.scrollIntoView({ behavior: 'smooth', block: 'center' });
                card.click();
              }
            }
          });
          resultsList.appendChild(itemEl);
        });
      }

      searchInput.addEventListener('input', (e) => {
        renderSearchResults(e.target.value);
      });

      // Render inicial al abrir
      renderSearchResults('');
    }
  }

  function openSearchModal() {
    injectSearchModal();
    const overlay = document.getElementById('search-modal-overlay');
    if (overlay) {
      overlay.classList.add('active');
      document.body.style.overflow = 'hidden';
      setTimeout(() => {
        const input = document.getElementById('live-search-input');
        if (input) input.focus();
      }, 100);
    }
  }

  function closeSearchModal() {
    const overlay = document.getElementById('search-modal-overlay');
    if (overlay) {
      overlay.classList.remove('active');
      document.body.style.overflow = '';
    }
  }

  // =========================================================================
  // 5.1 SISTEMA DE PALETAS DE COLOR & THEMING ENGINE
  // =========================================================================

  const THEME_STORAGE_KEY = 'iconic_theme';
  const CUSTOM_COLOR_STORAGE_KEY = 'iconic_custom_color';

  const PALETTES = [
    {
      id: 'onyx',
      name: 'Onyx Nocturno',
      tag: 'Original',
      desc: 'Negro obsidiana & acentos plata minimalista',
      accent: '#ffffff',
      swatches: ['#050508', '#ffffff', '#8e8ea0'],
      isLight: false
    },
    {
      id: 'cyber',
      name: 'Cyber Neón',
      tag: 'Púrpura & Cyan',
      desc: 'Violeta eléctrico & cyan de estilo cyberpunk',
      accent: '#a855f7',
      swatches: ['#070512', '#a855f7', '#06b6d4'],
      isLight: false
    },
    {
      id: 'crimson',
      name: 'Crimson Blood',
      tag: 'Rojo Sangre',
      desc: 'Rojo carmesí rubí & fuego gótico callejero',
      accent: '#ef4444',
      swatches: ['#0d0404', '#ef4444', '#f97316'],
      isLight: false
    },
    {
      id: 'rose',
      name: 'Sp5der Pink',
      tag: 'Rosa Streetwear',
      desc: 'Rosa neón cromado & magenta contemporáneo',
      accent: '#ec4899',
      swatches: ['#12040b', '#ec4899', '#f43f5e'],
      isLight: false
    },
    {
      id: 'acid',
      name: 'Acid Matrix',
      tag: 'Verde Techwear',
      desc: 'Verde matriz bio-tóxico & destellos lima',
      accent: '#22c55e',
      swatches: ['#030d06', '#22c55e', '#84cc16'],
      isLight: false
    },
    {
      id: 'amber',
      name: 'Sunset Amber',
      tag: 'Dorado Solar',
      desc: 'Dorado solar, ámbar eléctrico & cobre urbano',
      accent: '#f59e0b',
      swatches: ['#0b0803', '#f59e0b', '#fbbf24'],
      isLight: false
    },
    {
      id: 'cobalt',
      name: 'Cobalt Ocean',
      tag: 'Azul Real',
      desc: 'Azul cobalto profundo & hielo ártico streetwear',
      accent: '#3b82f6',
      swatches: ['#040914', '#3b82f6', '#60a5fa'],
      isLight: false
    }
  ];

  const PALETTE_ICON_SVG = `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10c.83 0 1.5-.67 1.5-1.5 0-.39-.15-.74-.39-1.01-.23-.26-.38-.61-.38-.99 0-.83.67-1.5 1.5-1.5H16c3.31 0 6-2.69 6-6 0-4.96-4.49-9-10-9z"></path>
      <circle cx="7.5" cy="11.5" r="1.5" fill="currentColor"></circle>
      <circle cx="10.5" cy="7.5" r="1.5" fill="currentColor"></circle>
      <circle cx="15.5" cy="8.5" r="1.5" fill="currentColor"></circle>
      <circle cx="16.5" cy="13.5" r="1.5" fill="currentColor"></circle>
    </svg>
  `;

  function hexToRgbValues(hex) {
    if (!hex) return '255, 255, 255';
    let c = hex.replace('#', '');
    if (c.length === 3) c = c.split('').map(x => x + x).join('');
    const num = parseInt(c, 16);
    return `${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}`;
  }

  function getContrastYIQ(hex) {
    if (!hex) return '#050508';
    let c = hex.replace('#', '');
    if (c.length === 3) c = c.split('').map(x => x + x).join('');
    const r = parseInt(c.substr(0, 2), 16);
    const g = parseInt(c.substr(2, 2), 16);
    const b = parseInt(c.substr(4, 2), 16);
    const yiq = ((r * 299) + (g * 587) + (b * 114)) / 1000;
    return (yiq >= 145) ? '#050508' : '#ffffff';
  }

  function getActiveThemeId() {
    try {
      const t = localStorage.getItem(THEME_STORAGE_KEY) || 'onyx';
      return t === 'light' ? 'onyx' : t;
    } catch (e) {
      return 'onyx';
    }
  }

  function applyPalette(themeId, customHex = null, notify = false) {
    const safeThemeId = (themeId === 'light' || !themeId) ? 'onyx' : themeId;
    const isCustom = safeThemeId === 'custom';

    // Eliminar siempre cualquier rastro de tema claro
    document.documentElement.classList.remove('light-theme');
    document.body.classList.remove('light-theme');
    document.documentElement.setAttribute('data-theme', safeThemeId);
    document.body.setAttribute('data-theme', safeThemeId);

    let activeAccent = '#ffffff';

    if (isCustom && customHex) {
      const rgb = hexToRgbValues(customHex);
      const textOnAccent = getContrastYIQ(customHex);
      document.documentElement.style.setProperty('--accent-primary', customHex);
      document.documentElement.style.setProperty('--accent-glow', `rgba(${rgb}, 0.22)`);
      document.documentElement.style.setProperty('--accent-glow-strong', `rgba(${rgb}, 0.36)`);
      document.documentElement.style.setProperty('--accent-subtle', `rgba(${rgb}, 0.09)`);
      document.documentElement.style.setProperty('--accent-border', `rgba(${rgb}, 0.25)`);
      document.documentElement.style.setProperty('--accent-border-hover', `rgba(${rgb}, 0.5)`);
      document.documentElement.style.setProperty('--accent-gradient', `linear-gradient(135deg, ${customHex} 0%, #ffffff 100%)`);
      document.documentElement.style.setProperty('--text-on-accent', textOnAccent);
      document.documentElement.style.setProperty('--hero-glow-1', `rgba(${rgb}, 0.15)`);
      document.documentElement.style.setProperty('--border-subtle', `rgba(${rgb}, 0.12)`);
      document.documentElement.style.setProperty('--border-medium', `rgba(${rgb}, 0.22)`);
      activeAccent = customHex;

      try {
        localStorage.setItem(CUSTOM_COLOR_STORAGE_KEY, customHex);
      } catch (e) {}
    } else {
      document.documentElement.style.removeProperty('--accent-primary');
      document.documentElement.style.removeProperty('--accent-glow');
      document.documentElement.style.removeProperty('--accent-glow-strong');
      document.documentElement.style.removeProperty('--accent-subtle');
      document.documentElement.style.removeProperty('--accent-border');
      document.documentElement.style.removeProperty('--accent-border-hover');
      document.documentElement.style.removeProperty('--accent-gradient');
      document.documentElement.style.removeProperty('--text-on-accent');
      document.documentElement.style.removeProperty('--hero-glow-1');
      document.documentElement.style.removeProperty('--border-subtle');
      document.documentElement.style.removeProperty('--border-medium');

      const found = PALETTES.find(p => p.id === themeId);
      activeAccent = found ? found.accent : '#ffffff';
    }

    try {
      localStorage.setItem(THEME_STORAGE_KEY, themeId);
    } catch (e) {}

    // Actualizar punto indicador en todos los botones de paleta
    document.querySelectorAll('.palette-active-dot').forEach(dot => {
      dot.style.backgroundColor = activeAccent;
    });

    // Actualizar estado activo en la cuadrícula del modal
    document.querySelectorAll('.palette-card-item').forEach(card => {
      if (card.dataset.themeId === themeId) {
        card.classList.add('active');
      } else {
        card.classList.remove('active');
      }
    });

    // Sincronizar input de color y label hexadecimal
    const customInput = document.getElementById('palette-custom-input');
    const hexLabel = document.getElementById('palette-hex-label');
    if (customInput && customHex) {
      customInput.value = customHex;
    }
    if (hexLabel && customHex) {
      hexLabel.textContent = customHex.toUpperCase();
      hexLabel.style.borderColor = customHex;
      hexLabel.style.color = customHex;
    }

    if (notify) {
      const paletteObj = PALETTES.find(p => p.id === themeId);
      const paletteName = paletteObj ? paletteObj.name : (isCustom ? `Color Libre (${customHex.toUpperCase()})` : 'Tema Actualizado');
      showToast(`🎨 Paleta <strong>${paletteName}</strong> activada`);
    }
  }

  function openPaletteModal() {
    injectPaletteSelectorModal();
    const modal = document.getElementById('palette-modal-overlay');
    if (modal) {
      modal.classList.add('active');
      document.body.style.overflow = 'hidden';
      
      const currentTheme = getActiveThemeId();
      modal.querySelectorAll('.palette-card-item').forEach(card => {
        if (card.dataset.themeId === currentTheme) {
          card.classList.add('active');
        } else {
          card.classList.remove('active');
        }
      });
    }
  }

  function closePaletteModal() {
    const modal = document.getElementById('palette-modal-overlay');
    if (modal) {
      modal.classList.remove('active');
      document.body.style.overflow = '';
    }
  }

  function injectPaletteSelectorModal() {
    if (document.getElementById('palette-modal-overlay')) return;

    const currentTheme = getActiveThemeId();
    let savedCustom = '#ec4899';
    try {
      savedCustom = localStorage.getItem(CUSTOM_COLOR_STORAGE_KEY) || '#ec4899';
    } catch (e) {}

    const overlay = document.createElement('div');
    overlay.id = 'palette-modal-overlay';
    overlay.className = 'palette-modal-overlay';

    let cardsHtml = '';
    PALETTES.forEach(p => {
      const isActive = p.id === currentTheme;
      cardsHtml += `
        <div class="palette-card-item ${isActive ? 'active' : ''}" data-theme-id="${p.id}" role="button" tabindex="0">
          <div class="palette-swatches">
            <span class="palette-swatch-circle" style="background-color: ${p.swatches[0]};" title="Fondo"></span>
            <span class="palette-swatch-circle" style="background-color: ${p.swatches[1]};" title="Acento"></span>
            <span class="palette-swatch-circle" style="background-color: ${p.swatches[2]};" title="Secundario"></span>
          </div>
          <div class="palette-info">
            <div class="palette-info-name">
              <span>${p.name}</span>
              <span class="palette-active-badge">Activo ✓</span>
            </div>
            <span class="palette-info-tag">${p.tag}</span>
            <span class="palette-info-desc">${p.desc}</span>
          </div>
        </div>
      `;
    });

    overlay.innerHTML = `
      <div class="palette-modal-card">
        <button type="button" class="modal-close-btn" id="palette-close-btn" title="Cerrar">&times;</button>
        
        <div class="palette-modal-header">
          <span class="palette-badge">✦ ESTILOS & COLOR</span>
          <h2 class="palette-title">PALETAS DE COLOR</h2>
          <p class="palette-desc">Elige un tema prediseñado o crea tu propia combinación de acento en tiempo real.</p>
        </div>

        <div class="palette-grid">
          ${cardsHtml}
        </div>

        <div class="palette-custom-section">
          <div class="palette-custom-left">
            <span class="palette-custom-title">Color de Acento a tu Gusto</span>
            <span class="palette-custom-subtitle">Selecciona cualquier tono libremente o usa los accesos rápidos</span>
          </div>
          <div class="palette-custom-controls">
            <div class="palette-preset-chips">
              <button type="button" class="preset-chip-btn" data-color="#ec4899" style="background-color: #ec4899;" title="Pink Neón"></button>
              <button type="button" class="preset-chip-btn" data-color="#8b5cf6" style="background-color: #8b5cf6;" title="Violeta Eléctrico"></button>
              <button type="button" class="preset-chip-btn" data-color="#06b6d4" style="background-color: #06b6d4;" title="Cyan Neón"></button>
              <button type="button" class="preset-chip-btn" data-color="#10b981" style="background-color: #10b981;" title="Esmeralda"></button>
              <button type="button" class="preset-chip-btn" data-color="#f59e0b" style="background-color: #f59e0b;" title="Dorado Solar"></button>
              <button type="button" class="preset-chip-btn" data-color="#ef4444" style="background-color: #ef4444;" title="Rojo Carmesí"></button>
              <button type="button" class="preset-chip-btn" data-color="#3b82f6" style="background-color: #3b82f6;" title="Azul Real"></button>
              <button type="button" class="preset-chip-btn" data-color="#ffffff" style="background-color: #ffffff;" title="Plata Puro"></button>
            </div>
            <div class="palette-color-input-wrapper" title="Pincha para abrir el selector de color libre">
              <input type="color" id="palette-custom-input" class="palette-color-input" value="${savedCustom}" />
            </div>
            <span id="palette-hex-label" class="palette-hex-label">${savedCustom.toUpperCase()}</span>
          </div>
        </div>

        <div class="palette-footer-actions">
          <button type="button" class="palette-reset-btn" id="palette-reset-default-btn">Restablecer a Clásico</button>
          <button type="button" class="palette-close-confirm-btn" id="palette-confirm-btn">Listo</button>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);

    // Eventos de selección de tarjetas predefinidas
    overlay.querySelectorAll('.palette-card-item').forEach(card => {
      card.addEventListener('click', () => {
        const themeId = card.dataset.themeId;
        applyPalette(themeId, null, true);
      });
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          const themeId = card.dataset.themeId;
          applyPalette(themeId, null, true);
        }
      });
    });

    // Eventos de selector de color personalizado
    const colorInput = overlay.querySelector('#palette-custom-input');
    const hexLabel = overlay.querySelector('#palette-hex-label');
    if (colorInput) {
      colorInput.addEventListener('input', (e) => {
        const val = e.target.value;
        if (hexLabel) {
          hexLabel.textContent = val.toUpperCase();
          hexLabel.style.borderColor = val;
          hexLabel.style.color = val;
        }
        applyPalette('custom', val, false);
      });
      colorInput.addEventListener('change', (e) => {
        applyPalette('custom', e.target.value, true);
      });
    }

    // Eventos de chips rápidos
    overlay.querySelectorAll('.preset-chip-btn').forEach(chip => {
      chip.addEventListener('click', () => {
        const color = chip.dataset.color;
        if (colorInput) colorInput.value = color;
        if (hexLabel) {
          hexLabel.textContent = color.toUpperCase();
          hexLabel.style.borderColor = color;
          hexLabel.style.color = color;
        }
        applyPalette('custom', color, true);
      });
    });

    // Resetear a tema Onyx clásico
    const resetBtn = overlay.querySelector('#palette-reset-default-btn');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        applyPalette('onyx', null, true);
      });
    }

    // Botones de cierre
    const closeBtn = overlay.querySelector('#palette-close-btn');
    if (closeBtn) closeBtn.addEventListener('click', closePaletteModal);

    const confirmBtn = overlay.querySelector('#palette-confirm-btn');
    if (confirmBtn) confirmBtn.addEventListener('click', closePaletteModal);

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closePaletteModal();
    });
  }

  function injectPaletteButton() {
    // 1. En páginas con Navbar
    const navbar = document.querySelector('.navbar');
    if (navbar && !navbar.querySelector('.palette-toggle-btn')) {
      const paletteBtn = document.createElement('button');
      paletteBtn.type = 'button';
      paletteBtn.className = 'palette-toggle-btn';
      paletteBtn.title = 'Personalizar Paleta de Colores';
      paletteBtn.setAttribute('aria-label', 'Personalizar Paleta de Colores');
      paletteBtn.innerHTML = `
        ${PALETTE_ICON_SVG}
        <span class="palette-active-dot"></span>
      `;
      paletteBtn.addEventListener('click', openPaletteModal);

      const cartBtn = navbar.querySelector('.cart-indicator');
      if (cartBtn) {
        navbar.insertBefore(paletteBtn, cartBtn);
      } else {
        navbar.appendChild(paletteBtn);
      }
    }

    // 2. En pantalla de bienvenida (index.html)
    const welcomeScreen = document.getElementById('welcome-screen');
    if (welcomeScreen && !document.querySelector('.index-palette-toggle')) {
      const indexBtn = document.createElement('button');
      indexBtn.type = 'button';
      indexBtn.className = 'palette-toggle-btn index-palette-toggle';
      indexBtn.title = 'Personalizar Paleta de Colores';
      indexBtn.setAttribute('aria-label', 'Personalizar Paleta de Colores');
      indexBtn.innerHTML = `
        ${PALETTE_ICON_SVG}
        <span class="palette-active-dot"></span>
      `;
      indexBtn.addEventListener('click', openPaletteModal);
      welcomeScreen.appendChild(indexBtn);
    }

    // 3. Botón flotante accesible en todas las páginas (inferior izquierdo)
    if (!document.getElementById('floating-palette-launcher')) {
      const launcher = document.createElement('button');
      launcher.id = 'floating-palette-launcher';
      launcher.type = 'button';
      launcher.className = 'floating-palette-launcher';
      launcher.title = 'Personalizar Colores del Tema';
      launcher.setAttribute('aria-label', 'Personalizar Colores del Tema');
      launcher.innerHTML = `
        <span class="palette-btn-icon">🎨</span>
        <span class="palette-btn-label">Personalizar Tema</span>
        <span class="palette-active-dot"></span>
      `;
      launcher.addEventListener('click', openPaletteModal);
      document.body.appendChild(launcher);
    }

    // Sincronizar color del dot
    const currentTheme = getActiveThemeId();
    let dotColor = '#ffffff';
    if (currentTheme === 'custom') {
      try {
        dotColor = localStorage.getItem(CUSTOM_COLOR_STORAGE_KEY) || '#ec4899';
      } catch (e) {}
    } else {
      const found = PALETTES.find(p => p.id === currentTheme);
      if (found) dotColor = found.accent;
    }
    document.querySelectorAll('.palette-active-dot').forEach(dot => {
      dot.style.backgroundColor = dotColor;
    });
  }

  function injectThemeToggle() {
    injectPaletteButton();
  }

  function initTheme() {
    const savedTheme = getActiveThemeId();
    let savedCustom = null;
    if (savedTheme === 'custom') {
      try {
        savedCustom = localStorage.getItem(CUSTOM_COLOR_STORAGE_KEY);
      } catch (e) {}
    }
    applyPalette(savedTheme, savedCustom, false);
    injectPaletteSelectorModal();
  }

  // Insertar botón de búsqueda en el Navbar
  function injectNavSearchButton() {
    const navbar = document.querySelector('.navbar');
    if (!navbar || document.querySelector('.nav-search-btn')) return;

    const searchBtn = document.createElement('button');
    searchBtn.type = 'button';
    searchBtn.className = 'nav-search-btn';
    searchBtn.title = 'Buscar prendas';
    searchBtn.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="11" cy="11" r="8"></circle>
        <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
      </svg>
    `;
    searchBtn.addEventListener('click', openSearchModal);

    // Insertar antes del botón de paleta o antes del carrito
    const paletteBtn = navbar.querySelector('.palette-toggle-btn');
    const cartBtn = navbar.querySelector('.cart-indicator');
    if (paletteBtn) {
      navbar.insertBefore(searchBtn, paletteBtn);
    } else if (cartBtn) {
      navbar.insertBefore(searchBtn, cartBtn);
    } else {
      navbar.appendChild(searchBtn);
    }
  }

  // =========================================================================
  // 5.1 NAVEGACIÓN MÓVIL Y MENÚ HAMBURGUESA STREETWEAR
  // =========================================================================

  function openMobileMenu() {
    const drawer = document.getElementById('mobile-nav-drawer');
    const overlay = document.getElementById('mobile-nav-overlay');
    const toggle = document.getElementById('mobile-menu-toggle');
    if (!drawer || !overlay) return;

    drawer.classList.add('active');
    overlay.classList.add('active');
    if (toggle) {
      toggle.classList.add('active');
      toggle.setAttribute('aria-expanded', 'true');
    }
    document.body.classList.add('mobile-nav-locked');
  }

  function closeMobileMenu() {
    const drawer = document.getElementById('mobile-nav-drawer');
    const overlay = document.getElementById('mobile-nav-overlay');
    const toggle = document.getElementById('mobile-menu-toggle');
    if (!drawer || !overlay) return;

    drawer.classList.remove('active');
    overlay.classList.remove('active');
    if (toggle) {
      toggle.classList.remove('active');
      toggle.setAttribute('aria-expanded', 'false');
    }
    document.body.classList.remove('mobile-nav-locked');
  }

  function injectMobileNavigation() {
    const navbar = document.querySelector('.navbar');
    if (!navbar) return;

    // 1. Inyectar botón hamburguesa en el navbar
    if (!document.getElementById('mobile-menu-toggle')) {
      const toggleBtn = document.createElement('button');
      toggleBtn.type = 'button';
      toggleBtn.id = 'mobile-menu-toggle';
      toggleBtn.className = 'mobile-menu-toggle';
      toggleBtn.setAttribute('aria-label', 'Abrir menú de navegación');
      toggleBtn.setAttribute('aria-expanded', 'false');
      toggleBtn.innerHTML = `
        <span class="hamburger-box">
          <span class="hamburger-inner"></span>
        </span>
      `;
      toggleBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const drawer = document.getElementById('mobile-nav-drawer');
        if (drawer && drawer.classList.contains('active')) {
          closeMobileMenu();
        } else {
          openMobileMenu();
        }
      });
      navbar.appendChild(toggleBtn);
    }

    // 2. Inyectar overlay y drawer en el body si no existen
    if (!document.getElementById('mobile-nav-drawer')) {
      const overlay = document.createElement('div');
      overlay.id = 'mobile-nav-overlay';
      overlay.className = 'mobile-nav-overlay';
      overlay.addEventListener('click', closeMobileMenu);
      document.body.appendChild(overlay);

      const drawer = document.createElement('aside');
      drawer.id = 'mobile-nav-drawer';
      drawer.className = 'mobile-nav-drawer';
      drawer.setAttribute('role', 'dialog');
      drawer.setAttribute('aria-modal', 'true');
      drawer.setAttribute('aria-label', 'Menú principal de navegación');

      const currentPath = window.location.pathname.split('/').pop().toLowerCase() || 'home.html';

      drawer.innerHTML = `
        <div class="mobile-drawer-header">
          <a href="${pageUrl('home.html')}" class="mobile-drawer-brand" title="Volver al Inicio">
            <img src="${assetUrl('assets/logo.jpg')}" alt="ICONIC Logo" class="mobile-drawer-logo" />
            <div class="mobile-drawer-brand-text">
              <span class="mobile-brand-title">ICONIC</span>
              <span class="mobile-brand-subtitle">STREETWEAR</span>
            </div>
          </a>
          <button type="button" id="mobile-drawer-close" class="mobile-drawer-close" aria-label="Cerrar menú">
            <svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" fill="none">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

        <nav class="mobile-drawer-nav">
          <a href="${pageUrl('home.html')}" class="mobile-nav-link ${currentPath === 'home.html' || currentPath === '' ? 'active' : ''}">
            <span class="mobile-link-icon">⚡</span>
            <span class="mobile-link-text">Inicio</span>
            <span class="mobile-link-arrow">→</span>
          </a>
          <a href="${pageUrl('catalogo.html')}" class="mobile-nav-link ${currentPath === 'catalogo.html' ? 'active' : ''}">
            <span class="mobile-link-icon">👕</span>
            <span class="mobile-link-text">Catálogo</span>
            <span class="mobile-link-badge">16 PRENDAS</span>
            <span class="mobile-link-arrow">→</span>
          </a>
          <a href="${pageUrl('drops.html')}" class="mobile-nav-link ${currentPath === 'drops.html' ? 'active' : ''}">
            <span class="mobile-link-icon">🔥</span>
            <span class="mobile-link-text">Drops Exclusivos</span>
            <span class="mobile-link-badge badge-hot">HOT</span>
            <span class="mobile-link-arrow">→</span>
          </a>
          <a href="${pageUrl('quienes-somos.html')}" class="mobile-nav-link ${currentPath === 'quienes-somos.html' ? 'active' : ''}">
            <span class="mobile-link-icon">💎</span>
            <span class="mobile-link-text">Quiénes Somos</span>
            <span class="mobile-link-arrow">→</span>
          </a>
          <a href="${pageUrl('mis-pedidos.html')}" class="mobile-nav-link ${currentPath === 'mis-pedidos.html' ? 'active' : ''}">
            <span class="mobile-link-icon">📦</span>
            <span class="mobile-link-text">Mis Pedidos</span>
            <span class="mobile-link-arrow">→</span>
          </a>
          <a href="${pageUrl('contacto.html')}" class="mobile-nav-link ${currentPath === 'contacto.html' ? 'active' : ''}">
            <span class="mobile-link-icon">📩</span>
            <span class="mobile-link-text">Contacto</span>
            <span class="mobile-link-arrow">→</span>
          </a>
          <a href="${pageUrl('carrito.html')}" class="mobile-nav-link mobile-nav-cart-link ${currentPath === 'carrito.html' ? 'active' : ''}">
            <span class="mobile-link-icon">🛒</span>
            <span class="mobile-link-text">Mi Bolsa</span>
            <span class="mobile-link-badge mobile-cart-badge cart-count">0</span>
            <span class="mobile-link-arrow">→</span>
          </a>
        </nav>

        <div class="mobile-drawer-actions">
          <span class="mobile-drawer-section-title">HERRAMIENTAS & ACCESOS</span>
          <div class="mobile-actions-grid">
            <button type="button" class="mobile-quick-btn" id="mobile-search-trigger">
              <span class="quick-btn-icon">🔍</span>
              <span class="quick-btn-label">Buscar Prenda</span>
            </button>
            <button type="button" class="mobile-quick-btn" id="mobile-palette-trigger">
              <span class="quick-btn-icon">🎨</span>
              <span class="quick-btn-label">Temas & Color</span>
            </button>
            <button type="button" class="mobile-quick-btn" id="mobile-sizeguide-trigger">
              <span class="quick-btn-icon">📏</span>
              <span class="quick-btn-label">Guía de Tallas</span>
            </button>
            <a href="https://wa.me/18294857677?text=Hola%20ICONIC%2C%20quisiera%20consultar%20sobre%20sus%20prendas%20streetwear" target="_blank" rel="noopener" class="mobile-quick-btn mobile-wsp-btn">
              <span class="quick-btn-icon">💬</span>
              <span class="quick-btn-label">WhatsApp</span>
            </a>
          </div>
        </div>

        <div class="mobile-drawer-footer">
          <div class="mobile-country-pill">
            <span class="country-flag">🇩🇴</span> REPÚBLICA DOMINICANA
          </div>
          <p class="mobile-footer-text">Moda Urbana Independiente • Heavyweight 420g</p>
        </div>
      `;

      document.body.appendChild(drawer);

      // Eventos del drawer
      const closeBtn = drawer.querySelector('#mobile-drawer-close');
      if (closeBtn) closeBtn.addEventListener('click', closeMobileMenu);

      const navLinks = drawer.querySelectorAll('.mobile-nav-link');
      navLinks.forEach(link => {
        link.addEventListener('click', () => {
          closeMobileMenu();
        });
      });

      const searchTrigger = drawer.querySelector('#mobile-search-trigger');
      if (searchTrigger) {
        searchTrigger.addEventListener('click', () => {
          closeMobileMenu();
          setTimeout(() => {
            if (typeof openSearchModal === 'function') openSearchModal();
          }, 200);
        });
      }

      const paletteTrigger = drawer.querySelector('#mobile-palette-trigger');
      if (paletteTrigger) {
        paletteTrigger.addEventListener('click', () => {
          closeMobileMenu();
          setTimeout(() => {
            if (typeof openPaletteModal === 'function') openPaletteModal();
          }, 200);
        });
      }

      const sizeguideTrigger = drawer.querySelector('#mobile-sizeguide-trigger');
      if (sizeguideTrigger) {
        sizeguideTrigger.addEventListener('click', () => {
          closeMobileMenu();
          setTimeout(() => {
            if (typeof openSizeGuideModal === 'function') openSizeGuideModal();
          }, 200);
        });
      }

      // Sincronizar contador
      updateAllCartCounters();
    }

    // Tecla Escape para cerrar menú
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        const drawer = document.getElementById('mobile-nav-drawer');
        if (drawer && drawer.classList.contains('active')) {
          closeMobileMenu();
        }
      }
    });
  }

  // =========================================================================
  // 6. INYECCIÓN DEL MODAL DE GUÍA DE TALLAS (SIZE GUIDE)
  // =========================================================================

  function injectSizeGuideModal() {
    if (document.getElementById('size-guide-overlay')) return;

    const overlay = document.createElement('div');
    overlay.id = 'size-guide-overlay';
    overlay.className = 'size-guide-overlay';

    overlay.innerHTML = `
      <div class="size-guide-card">
        <button type="button" class="modal-close-btn" id="size-guide-close-btn" title="Cerrar">&times;</button>
        
        <h3 class="size-guide-title">GUÍA DE TALLAS STREETWEAR</h3>
        <p class="size-guide-desc">Nuestras prendas poseen un corte <strong>Oversized / Boxy Fit</strong> con hombros caídos. Las medidas corresponden a la prenda en plano (cm):</p>
        
        <div class="size-table-container">
          <table class="size-table">
            <thead>
              <tr>
                <th>Talla</th>
                <th>Pecho (cm)</th>
                <th>Largo (cm)</th>
                <th>Hombros (cm)</th>
                <th>Calce</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>S</strong></td>
                <td>56 cm</td>
                <td>70 cm</td>
                <td>54 cm</td>
                <td>Oversized Ligero</td>
              </tr>
              <tr>
                <td><strong>M</strong></td>
                <td>59 cm</td>
                <td>73 cm</td>
                <td>56 cm</td>
                <td>Boxy Fit Estándar</td>
              </tr>
              <tr>
                <td><strong>L</strong></td>
                <td>62 cm</td>
                <td>76 cm</td>
                <td>58 cm</td>
                <td>Oversized Clásico</td>
              </tr>
              <tr>
                <td><strong>XL</strong></td>
                <td>65 cm</td>
                <td>79 cm</td>
                <td>60 cm</td>
                <td>Heavy Oversized</td>
              </tr>
              <tr>
                <td><strong>XXL</strong></td>
                <td>68 cm</td>
                <td>82 cm</td>
                <td>62 cm</td>
                <td>Super Boxy Fit</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div style="background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.08); border-radius: 14px; padding: 14px; font-size: 0.8rem; color: #a0a0ba;">
          💡 <em>Tip de estilo: Si buscas un calce estándar más ajustado, puedes ordenar una talla menos de la que usas habitualmente.</em>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);

    const closeBtn = overlay.querySelector('#size-guide-close-btn');
    if (closeBtn) closeBtn.addEventListener('click', closeSizeGuideModal);

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeSizeGuideModal();
    });
  }

  function openSizeGuideModal() {
    injectSizeGuideModal();
    const overlay = document.getElementById('size-guide-overlay');
    if (overlay) {
      overlay.classList.add('active');
    }
  }

  function closeSizeGuideModal() {
    const overlay = document.getElementById('size-guide-overlay');
    if (overlay) {
      overlay.classList.remove('active');
    }
  }

  // =========================================================================
  // 7. INYECCIÓN DEL CART DRAWER (CON WHATSAPP Y CUPONES)
  // =========================================================================

  function injectCartDrawer() {
    if (document.getElementById('cart-drawer-overlay')) return;

    const overlay = document.createElement('div');
    overlay.id = 'cart-drawer-overlay';
    overlay.className = 'cart-drawer-overlay';

    overlay.innerHTML = `
      <aside id="cart-drawer" class="cart-drawer" role="dialog" aria-modal="true" aria-label="Bolsa de Compras">
        
        <!-- HEADER -->
        <div class="cart-drawer-header">
          <div class="cart-drawer-title-box">
            <span class="cart-icon">
              <img src="https://cdn.jsdelivr.net/npm/emoji-datasource-apple@15.0.1/img/apple/64/1f6d2.png" alt="Carrito" class="apple-icon-sm" />
            </span>
            <h2 class="cart-drawer-title">TU BOLSA</h2>
            <span id="cart-items-badge" class="cart-drawer-badge">0 prendas</span>
          </div>
          <button type="button" class="cart-drawer-close" id="cart-drawer-close" title="Cerrar bolsa">&times;</button>
        </div>

        <!-- BARRA PROGRESO ENVÍO GRATIS -->
        <div class="cart-shipping-bar" id="cart-shipping-bar">
          <div class="cart-shipping-msg" id="cart-shipping-msg">
            <span id="cart-shipping-icon">🚚</span>
            <span id="cart-shipping-text">Cargando beneficio de envío...</span>
          </div>
          <div class="cart-shipping-track">
            <div class="cart-shipping-fill" id="cart-shipping-fill" style="width: 0%;"></div>
          </div>
        </div>

        <!-- LISTA DE PRODUCTOS DINÁMICA -->
        <div class="cart-drawer-body" id="cart-drawer-body"></div>

        <!-- SECCIÓN DE CUPÓN -->
        <div class="cart-coupon-section" style="padding: 0 28px;">
          <div id="cart-coupon-applied-container"></div>
          <form class="cart-coupon-form" id="drawer-coupon-form">
            <input type="text" class="coupon-input" id="drawer-coupon-input" placeholder="CUPÓN (EJ: ICONIC10)" />
            <button type="submit" class="coupon-apply-btn">APLICAR</button>
          </form>
        </div>

        <!-- FOOTER Y RESUMEN DE TOTALES -->
        <div class="cart-drawer-footer" id="cart-drawer-footer">
          <div class="cart-summary-row">
            <span>Subtotal de prendas</span>
            <strong id="cart-subtotal-val">$0</strong>
          </div>
          <div class="cart-summary-row" id="cart-discount-row" style="display: none; color: #4cd964;">
            <span>Descuento aplicado</span>
            <strong id="cart-discount-val">-$0</strong>
          </div>
          <div class="cart-summary-row">
            <span>Envío estimado</span>
            <span id="cart-shipping-cost-val">$3.990</span>
          </div>
          <div class="cart-summary-total-row">
            <span class="cart-total-label">TOTAL</span>
            <span class="cart-total-value" id="cart-total-val">$0</span>
          </div>

          <div class="cart-actions-box">
            <!-- Botón WhatsApp Express -->
            <button type="button" class="cart-whatsapp-btn" id="cart-drawer-wsp-btn" title="Comprar por WhatsApp">
              <svg class="whatsapp-icon-svg" viewBox="0 0 24 24">
                <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.582 2.128 2.182-.573c.978.58 1.911.928 3.145.929 3.178 0 5.767-2.587 5.768-5.766.001-3.187-2.575-5.771-5.764-5.771zm3.392 8.244c-.144.405-.837.774-1.17.824-.299.045-.677.063-1.092-.069-.252-.08-.575-.187-.988-.365-1.739-.751-2.874-2.502-2.961-2.617-.087-.116-.708-.94-.708-1.793s.448-1.273.607-1.446c.159-.173.346-.217.462-.217l.332.006c.106.005.249-.04.39.298.144.347.491 1.2.534 1.287.043.087.072.188.014.304-.058.116-.087.188-.173.289l-.26.304c-.087.086-.177.18-.076.354.101.174.449.741.964 1.201.662.591 1.221.774 1.394.86s.275.072.376-.043c.101-.116.433-.506.549-.68.116-.173.231-.145.39-.087s1.011.477 1.184.564.289.13.332.202c.045.072.045.419-.099.824zm-3.423-14.416c-6.627 0-12 5.373-12 12 0 2.121.554 4.112 1.524 5.84l-1.624 5.928 6.096-1.599c1.671.91 3.578 1.431 5.604 1.431 6.627 0 12-5.373 12-12s-5.373-12-12-12z"/>
              </svg>
              PEDIR POR WHATSAPP (1 CLIC)
            </button>

            <!-- Botón Finalizar Checkout Normal -->
            <button type="button" class="cart-checkout-btn" id="cart-checkout-btn">
              FINALIZAR COMPRA EN LÍNEA &rarr;
            </button>

            <div class="cart-secondary-actions">
              <button type="button" class="cart-clear-btn" id="cart-clear-btn" title="Eliminar todas las prendas">
                Vaciar Carrito
              </button>
              <a href="${pageUrl('carrito.html')}" class="cart-fullpage-link" id="cart-fullpage-link">
                Ver Página Completa
              </a>
            </div>
          </div>

          <div class="cart-badges-row">
            <span>🔒 Pago Seguro</span>
            <span>⚡ Despacho a Toda Rep. Dominicana</span>
          </div>
        </div>

      </aside>
    `;

    document.body.appendChild(overlay);

    const closeBtn = overlay.querySelector('#cart-drawer-close');
    if (closeBtn) closeBtn.addEventListener('click', closeCartDrawer);

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeCartDrawer();
    });

    // Formulario de cupón en Drawer
    const couponForm = overlay.querySelector('#drawer-coupon-form');
    const couponInput = overlay.querySelector('#drawer-coupon-input');
    if (couponForm && couponInput) {
      couponForm.addEventListener('submit', (e) => {
        e.preventDefault();
        applyCouponCode(couponInput.value);
        couponInput.value = '';
      });
    }

    // Botón WhatsApp en Drawer
    const wspBtn = overlay.querySelector('#cart-drawer-wsp-btn');
    if (wspBtn) {
      wspBtn.addEventListener('click', () => {
        const cart = getCart();
        const summary = getCartSummary(cart);
        sendWhatsAppOrder(cart, summary);
      });
    }

    // Vaciar carrito
    const clearBtn = overlay.querySelector('#cart-clear-btn');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        const cart = getCart();
        if (cart.length === 0) return;
        if (confirm('¿Estás seguro de que deseas eliminar todas las prendas de tu carrito?')) {
          saveCart([]);
          renderCartDrawer();
          renderDedicatedCartPage();
          showToast('El carrito ha sido vaciado.');
        }
      });
    }

    // Botón Checkout
    const checkoutBtn = overlay.querySelector('#cart-checkout-btn');
    if (checkoutBtn) {
      checkoutBtn.addEventListener('click', () => {
        const cart = getCart();
        if (cart.length === 0) {
          alert('Tu bolsa está vacía. Selecciona prendas en el catálogo primero.');
          return;
        }
        closeCartDrawer();
        openCheckoutModal();
      });
    }
  }

  // =========================================================================
  // 8. INYECCIÓN DEL MODAL DE CHECKOUT
  // =========================================================================

  function injectCheckoutModal() {
    if (document.getElementById('checkout-modal-overlay')) return;

    const modalOverlay = document.createElement('div');
    modalOverlay.id = 'checkout-modal-overlay';
    modalOverlay.className = 'checkout-modal-overlay';

    modalOverlay.innerHTML = `
      <div class="checkout-modal-card">
        <button type="button" class="modal-close-btn" id="checkout-close-btn" title="Cerrar">&times;</button>
        
        <div id="checkout-form-container">
          <div class="checkout-modal-header">
            <h3 class="checkout-modal-title">FINALIZAR COMPRA</h3>
          </div>
          
          <form id="checkout-form">
            <div class="checkout-form-grid">
              <div class="checkout-input-group full-width">
                <label class="checkout-label">Nombre Completo *</label>
                <input type="text" class="checkout-input" id="chk-name" placeholder="Tu nombre" required />
              </div>
              <div class="checkout-input-group">
                <label class="checkout-label">Correo Electrónico *</label>
                <input type="email" class="checkout-input" id="chk-email" placeholder="Tu correo electrónico" required />
              </div>
              <div class="checkout-input-group">
                <label class="checkout-label">Teléfono / WhatsApp *</label>
                <input type="tel" class="checkout-input" id="chk-phone" placeholder="Tu número de teléfono" required />
              </div>
              <div class="checkout-input-group full-width">
                <label class="checkout-label">Dirección de Despacho *</label>
                <input type="text" class="checkout-input" id="chk-address" placeholder="Tu dirección" required />
              </div>
              <div class="checkout-input-group">
                <label class="checkout-label">Ciudad / Municipio *</label>
                <input type="text" class="checkout-input" id="chk-city" placeholder="Tu ciudad" required />
              </div>
              <div class="checkout-input-group">
                <label class="checkout-label">Provincia *</label>
                <input type="text" class="checkout-input" id="chk-region" placeholder="Tu provincia" required />
              </div>
            </div>

            <label class="checkout-label" style="margin-bottom: 8px; display: block;">MÉTODO DE PAGO</label>
            <div class="payment-methods-grid">
              <div class="payment-option active" data-method="card">
                <span style="font-size: 1.4rem;">💳</span>
                <span class="payment-option-name">Tarjeta / Débito</span>
              </div>
              <div class="payment-option" data-method="transfer">
                <span style="font-size: 1.4rem;">🏦</span>
                <span class="payment-option-name">Transferencia (Popular/Banreservas/BHD)</span>
              </div>
              <div class="payment-option" data-method="wsp">
                <span style="font-size: 1.4rem;">📱</span>
                <span class="payment-option-name">WhatsApp Directo</span>
              </div>
            </div>

            <div style="background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.08); border-radius: 14px; padding: 16px; margin-bottom: 22px;">
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
                <span style="color: #a0a0ba; font-size: 0.88rem;">Total a Pagar:</span>
                <strong id="chk-modal-total" style="font-family: var(--font-display); font-size: 1.3rem; color: #ffffff;">$0</strong>
              </div>
              <span style="font-size: 0.74rem; color: #4cd964; display: block;">✓ Incluye despacho garantizado e ITBIS</span>
            </div>

            <button type="submit" class="btn btn-primary" style="width: 100%; padding: 16px; border-radius: 16px; font-weight: 900;">
              CONFIRMAR Y PAGAR ORDEN
            </button>
          </form>
        </div>

        <div id="checkout-success-container" class="hidden checkout-success-card">
          <div class="checkout-success-icon">✓</div>
          <h3 class="checkout-success-title">¡PEDIDO CONFIRMADO!</h3>
          <p class="checkout-order-number" id="success-order-code">ORDEN #ICN-8392</p>
          <p class="checkout-success-desc">
            Tu orden ha sido registrada exitosamente en <strong>Mis Pedidos</strong> para darle seguimiento a tu compra.
          </p>
          <p id="checkout-email-status" style="font-size: 0.82rem; margin-bottom: 16px; color: var(--text-secondary);"></p>
          <a href="${pageUrl('mis-pedidos.html')}" id="checkout-track-link" class="btn btn-secondary" style="width: 100%; border-radius: 16px; margin-bottom: 10px;">
            📦 VER EN MIS PEDIDOS &rarr;
          </a>
          <button type="button" class="btn btn-primary" id="checkout-finish-btn" style="width: 100%; border-radius: 16px;">
            SEGUIR EXPLORANDO LA TIENDA
          </button>
        </div>

      </div>
    `;

    document.body.appendChild(modalOverlay);

    const closeBtn = modalOverlay.querySelector('#checkout-close-btn');
    if (closeBtn) closeBtn.addEventListener('click', closeCheckoutModal);

    modalOverlay.addEventListener('click', (e) => {
      if (e.target === modalOverlay) closeCheckoutModal();
    });

    const paymentOptions = modalOverlay.querySelectorAll('.payment-option');
    let selectedPayment = 'card';
    paymentOptions.forEach(opt => {
      opt.addEventListener('click', () => {
        paymentOptions.forEach(p => p.classList.remove('active'));
        opt.classList.add('active');
        selectedPayment = opt.getAttribute('data-method');
      });
    });

    const form = modalOverlay.querySelector('#checkout-form');
    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const code = 'ICN-' + Math.floor(1000 + Math.random() * 9000);
        const codeEl = modalOverlay.querySelector('#success-order-code');
        if (codeEl) codeEl.textContent = `ORDEN #${code}`;

        const currentCart = getCart();
        const summary = getCartSummary(currentCart);

        // Si eligió WhatsApp, enviar también a WhatsApp (sin duplicar registro en Mis Pedidos)
        if (selectedPayment === 'wsp') {
          sendWhatsAppOrder(currentCart, summary, true, code);
        }

        // Registrar orden en Supabase Cloud si está conectado
        const chkName = (modalOverlay.querySelector('#chk-name') || {}).value || '';
        const chkEmail = (modalOverlay.querySelector('#chk-email') || {}).value || '';
        const chkPhone = (modalOverlay.querySelector('#chk-phone') || {}).value || '';
        const chkAddress = (modalOverlay.querySelector('#chk-address') || {}).value || '';
        const chkCity = (modalOverlay.querySelector('#chk-city') || {}).value || '';
        const chkRegion = (modalOverlay.querySelector('#chk-region') || {}).value || '';

        const orderSaveResult = await saveOrderToSupabase({
          codigo_orden: code,
          cliente_nombre: chkName.trim(),
          cliente_email: chkEmail.trim(),
          cliente_telefono: chkPhone.trim(),
          cliente_direccion: chkAddress.trim(),
          cliente_ciudad: chkCity.trim(),
          cliente_provincia: chkRegion.trim(),
          metodo_pago: selectedPayment,
          items: currentCart.map(item => ({
            id: item.id,
            title: item.title,
            category: item.category,
            color: item.color || '',
            size: item.size || '',
            qty: item.qty || 1,
            numericPrice: item.numericPrice || parseCLP(item.price)
          })),
          subtotal: summary.subtotal,
          descuento: summary.discount,
          envio: summary.shipping,
          total: summary.total,
          cupon: summary.activeCoupon ? summary.activeCoupon.code : null,
          estado: 'confirmado'
        }, currentCart);
        const cloudOrderSaved = !!(orderSaveResult && orderSaveResult.ok);

        const itemsResumen = currentCart.map(i => `${i.title} x${i.qty || 1}`).join(' • ');
        const itemsDetalle = currentCart.map(item => ({
          id: item.id,
          title: item.title,
          img: canonicalAssetPath(item.img),
          color: item.color || '',
          size: item.size || '',
          qty: item.qty || 1,
          numericPrice: item.numericPrice || parseCLP(item.price)
        }));

        await saveTrackingRecord({
          pedido_id: (orderSaveResult && orderSaveResult.orderId) || null,
          codigo_orden: code,
          estado: 'confirmado',
          metodo_pago: selectedPayment,
          cliente_nombre: chkName.trim(),
          cliente_email: chkEmail.trim(),
          ciudad: `${chkCity.trim()}${chkRegion.trim() ? ', ' + chkRegion.trim() : ''}`,
          total: summary.total,
          items_count: summary.totalItems || 1,
          items_resumen: itemsResumen,
          items_detalle: itemsDetalle,
          created_at: new Date().toISOString()
        });

        const emailStatusEl = modalOverlay.querySelector('#checkout-email-status');
        const emailRes = await sendOrderConfirmationEmail({
          codigo_orden: code,
          cliente_nombre: chkName.trim(),
          cliente_email: chkEmail.trim(),
          cliente_ciudad: `${chkCity.trim()}${chkRegion.trim() ? ', ' + chkRegion.trim() : ''}`,
          total_formateado: formatCLP(summary.total),
          items_resumen: itemsResumen
        });

        if (emailStatusEl) {
          if (emailRes.sent) {
            emailStatusEl.textContent = `✓ Correo de confirmación enviado automáticamente a ${chkEmail.trim()}`;
            emailStatusEl.style.color = '#4cd964';
          } else if (emailRes.reason === 'not_configured') {
            emailStatusEl.textContent = `ℹ️ Tu pedido ya se guardó. Falta configurar EmailJS en supabase-config.js para enviar el correo a ${chkEmail.trim()}.`;
            emailStatusEl.style.color = 'var(--text-secondary)';
          } else {
            emailStatusEl.textContent = `⚠️ Tu pedido ya se guardó, pero hubo un detalle al enviar el correo (${emailRes.detail || emailRes.reason}). Verifica tu plantilla en EmailJS.`;
            emailStatusEl.style.color = '#ffb84d';
          }
        }

        const trackLink = modalOverlay.querySelector('#checkout-track-link');
        if (trackLink) {
          trackLink.href = `${pageUrl('mis-pedidos.html')}?orden=${encodeURIComponent(code)}`;
        }

        if (typeof renderMyOrdersList === 'function') renderMyOrdersList();

        // Descontar inventario local y sincronizar con Supabase Cloud
        currentCart.forEach(item => {
          if (item.id) {
            deductProductStock(item.id, item.qty || 1);
          }
        });
        updateDOMStockIndicators();

        modalOverlay.querySelector('#checkout-form-container').classList.add('hidden');
        modalOverlay.querySelector('#checkout-success-container').classList.remove('hidden');

        saveCart([]);
        renderCartDrawer();
        renderDedicatedCartPage();
        showToast(cloudOrderSaved ? '☁️ Orden guardada e inventario actualizado en Supabase' : '📦 Inventario actualizado: Stock descontado en Base de Datos');
      });
    }

    const finishBtn = modalOverlay.querySelector('#checkout-finish-btn');
    if (finishBtn) {
      finishBtn.addEventListener('click', () => {
        closeCheckoutModal();
        modalOverlay.querySelector('#checkout-form-container').classList.remove('hidden');
        modalOverlay.querySelector('#checkout-success-container').classList.add('hidden');
        form.reset();
        window.location.href = pageUrl('catalogo.html');
      });
    }
  }

  function openCheckoutModal() {
    injectCheckoutModal();
    const overlay = document.getElementById('checkout-modal-overlay');
    if (!overlay) return;

    const cart = getCart();
    const summary = getCartSummary(cart);
    const totalEl = overlay.querySelector('#chk-modal-total');
    if (totalEl) totalEl.textContent = formatCLP(summary.total);

    overlay.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeCheckoutModal() {
    const overlay = document.getElementById('checkout-modal-overlay');
    if (overlay) {
      overlay.classList.remove('active');
      document.body.style.overflow = '';
    }
  }

  // =========================================================================
  // 9. OPERACIONES DEL CARRITO (AÑADIR, ELIMINAR, CANTIDADES)
  // =========================================================================

  function addToCart(item) {
    const cart = getCart();
    const uniqueKey = [item.id, item.color, item.size].filter(Boolean).join('_');

    const existingIndex = cart.findIndex(i => i.key === uniqueKey);
    if (existingIndex > -1) {
      cart[existingIndex].qty += (item.qty || 1);
      cart[existingIndex].price = item.price;
      cart[existingIndex].numericPrice = item.numericPrice || parseCLP(item.price);
    } else {
      cart.push({
        key: uniqueKey,
        id: item.id,
        title: item.title,
        category: item.category || 'STREETWEAR',
        price: item.price,
        numericPrice: item.numericPrice || parseCLP(item.price),
        color: item.color || '',
        size: item.size || '',
        qty: item.qty || 1,
        img: canonicalAssetPath(item.img || 'assets/logo.jpg')
      });
    }

    saveCart(cart);
    renderCartDrawer();
    renderDedicatedCartPage();

    const cartBtn = document.querySelector('.cart-indicator');
    if (cartBtn) {
      cartBtn.classList.remove('pulse');
      void cartBtn.offsetWidth;
      cartBtn.classList.add('pulse');
    }

    const variantParts = [item.color, item.size].filter(Boolean);
    const variantLabel = variantParts.length > 0 ? ` (${variantParts.join(' - ')})` : '';
    showToast(`¡<strong>${item.title}</strong>${variantLabel} ×${item.qty || 1} añadida! <img src="https://cdn.jsdelivr.net/npm/emoji-datasource-apple@15.0.1/img/apple/64/1f6d2.png" alt="Carrito" class="apple-icon-sm" />`);

    setTimeout(() => {
      openCartDrawer();
    }, 200);
  }

  function removeFromCart(key) {
    let cart = getCart();
    const itemToRemove = cart.find(i => i.key === key);
    const itemName = itemToRemove ? itemToRemove.title : 'Prenda';

    const cardEl = document.querySelector(`[data-cart-key="${key}"]`);
    if (cardEl) {
      cardEl.classList.add('removing');
      setTimeout(() => {
        cart = cart.filter(i => i.key !== key);
        saveCart(cart);
        renderCartDrawer();
        renderDedicatedCartPage();
        showToast(`"${itemName}" eliminada de tu bolsa.`);
      }, 250);
    } else {
      cart = cart.filter(i => i.key !== key);
      saveCart(cart);
      renderCartDrawer();
      renderDedicatedCartPage();
      showToast(`"${itemName}" eliminada de tu bolsa.`);
    }
  }

  function updateCartQuantity(key, delta) {
    const cart = getCart();
    const item = cart.find(i => i.key === key);
    if (!item) return;

    const newQty = item.qty + delta;
    if (newQty <= 0) {
      removeFromCart(key);
    } else {
      item.qty = newQty;
      saveCart(cart);
      renderCartDrawer();
      renderDedicatedCartPage();
    }
  }

  // =========================================================================
  // 10. RENDERIZADO DEL CART DRAWER
  // =========================================================================

  function renderCartDrawer() {
    const bodyEl = document.getElementById('cart-drawer-body');
    const badgeEl = document.getElementById('cart-items-badge');
    const shippingText = document.getElementById('cart-shipping-text');
    const shippingFill = document.getElementById('cart-shipping-fill');
    const shippingMsg = document.getElementById('cart-shipping-msg');
    const shippingCostVal = document.getElementById('cart-shipping-cost-val');
    const subtotalVal = document.getElementById('cart-subtotal-val');
    const discountRow = document.getElementById('cart-discount-row');
    const discountVal = document.getElementById('cart-discount-val');
    const totalVal = document.getElementById('cart-total-val');
    const couponAppliedBox = document.getElementById('cart-coupon-applied-container');

    if (!bodyEl) return;

    const cart = getCart();
    const summary = getCartSummary(cart);

    if (badgeEl) {
      badgeEl.textContent = summary.totalItems === 1 ? '1 prenda' : `${summary.totalItems} prendas`;
    }

    if (shippingFill) {
      shippingFill.style.width = `${summary.freeShippingPercent}%`;
    }
    if (shippingMsg && shippingText) {
      if (summary.totalItems === 0) {
        shippingMsg.classList.remove('unlocked');
        shippingText.innerHTML = `Envío gratis en compras sobre <strong>${formatCLP(FREE_SHIPPING_THRESHOLD)}</strong>`;
      } else if (summary.isFreeShipping) {
        shippingMsg.classList.add('unlocked');
        shippingText.innerHTML = `¡Felicidades! Tienes <strong>ENVÍO GRATIS</strong> desbloqueado 🚀`;
      } else {
        shippingMsg.classList.remove('unlocked');
        shippingText.innerHTML = `Agrega <strong>${formatCLP(summary.remainingForFree)}</strong> más para <strong>ENVÍO GRATIS</strong>`;
      }
    }

    if (subtotalVal) subtotalVal.textContent = formatCLP(summary.subtotal);

    // Descuento
    if (discountRow && discountVal) {
      if (summary.discount > 0) {
        discountRow.style.display = 'flex';
        discountVal.textContent = `-${formatCLP(summary.discount)}`;
      } else {
        discountRow.style.display = 'none';
      }
    }

    // Cupones badge
    if (couponAppliedBox) {
      if (summary.activeCoupon) {
        couponAppliedBox.innerHTML = `
          <div class="coupon-applied-badge">
            <span>🏷️ ${summary.activeCoupon.code}: ${summary.activeCoupon.desc}</span>
            <button type="button" class="coupon-remove-btn" id="drawer-coupon-remove-btn" title="Quitar cupón">&times;</button>
          </div>
        `;
        const remBtn = couponAppliedBox.querySelector('#drawer-coupon-remove-btn');
        if (remBtn) remBtn.addEventListener('click', removeCouponCode);
      } else {
        couponAppliedBox.innerHTML = '';
      }
    }

    if (shippingCostVal) {
      shippingCostVal.textContent = summary.isFreeShipping ? 'GRATIS' : (summary.totalItems === 0 ? '$0' : formatCLP(summary.shipping));
      if (summary.isFreeShipping) {
        shippingCostVal.style.color = '#4cd964';
        shippingCostVal.style.fontWeight = '800';
      } else {
        shippingCostVal.style.color = '';
        shippingCostVal.style.fontWeight = '';
      }
    }
    if (totalVal) totalVal.textContent = formatCLP(summary.total);

    // Carrito vacío
    if (cart.length === 0) {
      bodyEl.innerHTML = `
        <div class="cart-empty-box">
          <div class="cart-empty-visual">
            <img src="https://cdn.jsdelivr.net/npm/emoji-datasource-apple@15.0.1/img/apple/64/1f6d2.png" alt="Carrito Vacío" class="cart-empty-emoji" />
          </div>
          <h3 class="cart-empty-title">TU BOLSA ESTÁ VACÍA</h3>
          <p class="cart-empty-desc">
            Aún no has agregado prendas a tu carrito. Explora nuestro catálogo y descubre los nuevos drops.
          </p>
          <a href="${pageUrl('catalogo.html')}" class="cart-empty-btn" id="cart-go-catalog-btn">
            EXPLORAR CATÁLOGO &rarr;
          </a>
        </div>
      `;

      const checkoutBtn = document.getElementById('cart-checkout-btn');
      if (checkoutBtn) {
        checkoutBtn.style.opacity = '0.5';
        checkoutBtn.style.pointerEvents = 'none';
      }
      const wspBtn = document.getElementById('cart-drawer-wsp-btn');
      if (wspBtn) {
        wspBtn.style.opacity = '0.5';
        wspBtn.style.pointerEvents = 'none';
      }

      const goBtn = document.getElementById('cart-go-catalog-btn');
      if (goBtn) {
        goBtn.addEventListener('click', () => closeCartDrawer());
      }
      return;
    }

    const checkoutBtn = document.getElementById('cart-checkout-btn');
    if (checkoutBtn) {
      checkoutBtn.style.opacity = '1';
      checkoutBtn.style.pointerEvents = 'auto';
    }
    const wspBtn = document.getElementById('cart-drawer-wsp-btn');
    if (wspBtn) {
      wspBtn.style.opacity = '1';
      wspBtn.style.pointerEvents = 'auto';
    }

    bodyEl.innerHTML = '';
    cart.forEach(item => {
      const itemSubtotal = (item.numericPrice || parseCLP(item.price)) * item.qty;

      const card = document.createElement('div');
      card.className = 'cart-item-card';
      card.setAttribute('data-cart-key', item.key);

      card.innerHTML = `
        <div class="cart-item-visual">
          <img src="${assetUrl(item.img)}" alt="${item.title}" class="cart-item-img" />
        </div>

        <div class="cart-item-info">
          <div class="cart-item-top">
            <div style="min-width: 0;">
              <h4 class="cart-item-title" title="${item.title}">${item.title}</h4>
              ${(item.color || item.size) ? `
                <div class="cart-item-variants">
                  ${item.color ? `<span class="cart-item-pill">Color: ${item.color}</span>` : ''}
                  ${item.size ? `<span class="cart-item-pill">Talla: ${item.size}</span>` : ''}
                </div>
              ` : ''}
            </div>
            <button type="button" class="cart-item-remove-btn" title="Eliminar del carrito" aria-label="Eliminar ${item.title}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="3 6 5 6 21 6"></polyline>
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                <line x1="10" y1="11" x2="10" y2="17"></line>
                <line x1="14" y1="11" x2="14" y2="17"></line>
              </svg>
            </button>
          </div>

          <div class="cart-item-bottom">
            <div class="cart-stepper">
              <button type="button" class="cart-stepper-btn qty-minus" title="Disminuir cantidad">-</button>
              <span class="cart-stepper-qty">${item.qty}</span>
              <button type="button" class="cart-stepper-btn qty-plus" title="Aumentar cantidad">+</button>
            </div>

            <div class="cart-item-prices">
              <span class="cart-item-unit-price">${formatCLP(item.numericPrice)} c/u</span>
              <strong class="cart-item-subtotal">${formatCLP(itemSubtotal)}</strong>
            </div>
          </div>
        </div>
      `;

      card.querySelector('.cart-item-remove-btn').addEventListener('click', () => removeFromCart(item.key));
      card.querySelector('.qty-minus').addEventListener('click', () => updateCartQuantity(item.key, -1));
      card.querySelector('.qty-plus').addEventListener('click', () => updateCartQuantity(item.key, 1));

      bodyEl.appendChild(card);
    });
  }

  function openCartDrawer() {
    injectCartDrawer();
    renderCartDrawer();
    const overlay = document.getElementById('cart-drawer-overlay');
    if (overlay) {
      overlay.classList.add('active');
      document.body.style.overflow = 'hidden';
    }
  }

  function closeCartDrawer() {
    const overlay = document.getElementById('cart-drawer-overlay');
    if (overlay) {
      overlay.classList.remove('active');
      document.body.style.overflow = '';
    }
  }

  function attachCartIndicatorListeners() {
    const cartIndicators = document.querySelectorAll('.cart-indicator, #nav-cart-btn');
    cartIndicators.forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        openCartDrawer();
      });
    });
  }

  // Cerrar Drawer o Modales con Escape
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const drawer = document.getElementById('cart-drawer-overlay');
      if (drawer && drawer.classList.contains('active')) closeCartDrawer();

      const chk = document.getElementById('checkout-modal-overlay');
      if (chk && chk.classList.contains('active')) closeCheckoutModal();

      const search = document.getElementById('search-modal-overlay');
      if (search && search.classList.contains('active')) closeSearchModal();

      const sizeGuide = document.getElementById('size-guide-overlay');
      if (sizeGuide && sizeGuide.classList.contains('active')) closeSizeGuideModal();
    }
  });

  // =========================================================================
  // 11. VISTA DE PÁGINA COMPLETA: CARRITO.HTML
  // =========================================================================

  function renderDedicatedCartPage() {
    const layoutEl = document.getElementById('cart-page-layout') || document.querySelector('.cart-page-layout');
    const itemsContainer = document.getElementById('cart-page-items-container');
    const summaryContainer = document.getElementById('cart-page-summary-container');
    if (!itemsContainer) return;

    const cart = getCart();
    const summary = getCartSummary(cart);

    if (cart.length === 0) {
      if (layoutEl) layoutEl.classList.add('is-empty');

      itemsContainer.innerHTML = `
        <div class="cart-empty-showcase">
          <div class="cart-empty-visual">
            <img src="https://cdn.jsdelivr.net/npm/emoji-datasource-apple@15.0.1/img/apple/64/1f6d2.png" alt="Carrito Vacío" class="cart-empty-emoji" />
          </div>
          <h2 class="cart-empty-title">TU BOLSA DE COMPRAS ESTÁ VACÍA</h2>
          <p class="cart-empty-desc">
            Aún no has añadido prendas a tu bolsa. Explora nuestros drops limitados en algodón heavyweight y arma tu outfit hoy.
          </p>

          <div class="cart-empty-perks">
            <div class="cart-empty-perk">
              <strong>🚚 ENVÍO GRATIS</strong>
              <span>En órdenes desde RD$ 5,000</span>
            </div>
            <div class="cart-empty-perk">
              <strong>🏷️ 10% OFF EXTRA</strong>
              <span>Usa el cupón ICONIC10</span>
            </div>
            <div class="cart-empty-perk">
              <strong>⚡ COMPRA RÁPIDA</strong>
              <span>WhatsApp 1 clic o en línea</span>
            </div>
          </div>

          <div class="cart-empty-actions">
            <a href="${pageUrl('catalogo.html')}" class="btn btn-primary" style="border-radius: 22px; padding: 14px 32px;">
              EXPLORAR CATÁLOGO &rarr;
            </a>
            <a href="${pageUrl('drops.html')}" class="btn btn-secondary" style="border-radius: 22px; padding: 14px 26px;">
              VER DROPS EXCLUSIVOS
            </a>
          </div>
        </div>
      `;

      if (summaryContainer) {
        summaryContainer.innerHTML = '';
      }
      return;
    }

    if (layoutEl) layoutEl.classList.remove('is-empty');

    // Encabezado de prendas + lista en pantalla completa
    itemsContainer.innerHTML = `
      <div class="cart-items-toolbar">
        <span class="cart-items-count-label">PRENDAS EN TU BOLSA (${summary.totalItems})</span>
        <a href="${pageUrl('catalogo.html')}" class="cart-continue-link">&larr; Seguir comprando</a>
      </div>
    `;

    cart.forEach(item => {
      const itemSubtotal = (item.numericPrice || parseCLP(item.price)) * item.qty;
      const card = document.createElement('div');
      card.className = 'cart-item-card';
      card.setAttribute('data-cart-key', item.key);

      card.innerHTML = `
        <div class="cart-item-visual">
          <img src="${assetUrl(item.img)}" alt="${item.title}" class="cart-item-img" />
        </div>

        <div class="cart-item-info">
          <div class="cart-item-top">
            <div style="min-width: 0;">
              <span style="font-size: 0.7rem; color: var(--accent-primary, #a0a0b5); font-weight: 800; letter-spacing: 1px;">${item.category}</span>
              <h3 class="cart-item-title" style="margin-top: 2px;">${item.title}</h3>
              ${(item.color || item.size) ? `
                <div class="cart-item-variants" style="margin-top: 6px;">
                  ${item.color ? `<span class="cart-item-pill">Color: ${item.color}</span>` : ''}
                  ${item.size ? `<span class="cart-item-pill">Talla: ${item.size}</span>` : ''}
                </div>
              ` : ''}
            </div>
            <button type="button" class="cart-item-remove-btn" title="Eliminar prenda" aria-label="Eliminar ${item.title}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="3 6 5 6 21 6"></polyline>
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                <line x1="10" y1="11" x2="10" y2="17"></line>
                <line x1="14" y1="11" x2="14" y2="17"></line>
              </svg>
            </button>
          </div>

          <div class="cart-item-bottom" style="margin-top: 14px;">
            <div class="cart-stepper">
              <button type="button" class="cart-stepper-btn qty-minus" aria-label="Disminuir cantidad">-</button>
              <span class="cart-stepper-qty" style="font-size: 0.95rem; min-width: 32px;">${item.qty}</span>
              <button type="button" class="cart-stepper-btn qty-plus" aria-label="Aumentar cantidad">+</button>
            </div>

            <div class="cart-item-prices">
              <span class="cart-item-unit-price">${formatCLP(item.numericPrice)} c/u</span>
              <strong class="cart-item-subtotal" style="font-size: 1.18rem;">${formatCLP(itemSubtotal)}</strong>
            </div>
          </div>
        </div>
      `;

      card.querySelector('.cart-item-remove-btn').addEventListener('click', () => removeFromCart(item.key));
      card.querySelector('.qty-minus').addEventListener('click', () => updateCartQuantity(item.key, -1));
      card.querySelector('.qty-plus').addEventListener('click', () => updateCartQuantity(item.key, 1));

      itemsContainer.appendChild(card);
    });

    // Columna de resumen a la derecha
    if (summaryContainer) {
      summaryContainer.innerHTML = `
        <div class="cart-page-summary-col">
          <h3 class="cart-page-summary-title">
            <span>RESUMEN DE ORDEN</span>
            <span style="font-size: 0.72rem; color: var(--text-muted, #8a8aa0); font-weight: 700;">${summary.totalItems} ${summary.totalItems === 1 ? 'ÍTEM' : 'ÍTEMS'}</span>
          </h3>

          <div class="cart-shipping-bar" style="border-radius: 14px; margin-bottom: 18px; padding: 12px 14px; border: 1px solid var(--border-subtle, rgba(255,255,255,0.08));">
            <div class="cart-shipping-msg ${summary.isFreeShipping ? 'unlocked' : ''}">
              <span>${summary.isFreeShipping ? '🚀' : '🚚'}</span>
              <span>${summary.isFreeShipping ? '¡ENVÍO GRATIS DESBLOQUEADO!' : `Agrega <strong>${formatCLP(summary.remainingForFree)}</strong> más para <strong>ENVÍO GRATIS</strong>`}</span>
            </div>
            <div class="cart-shipping-track" style="margin-top: 6px;">
              <div class="cart-shipping-fill" style="width: ${summary.freeShippingPercent}%;"></div>
            </div>
          </div>

          <!-- Cupón en página completa -->
          <div style="margin-bottom: 18px;">
            <div id="page-coupon-badge-box">
              ${summary.activeCoupon ? `
                <div class="coupon-applied-badge" style="margin-bottom: 10px; width: 100%; justify-content: space-between;">
                  <span>🏷️ ${summary.activeCoupon.code}: ${summary.activeCoupon.desc}</span>
                  <button type="button" class="coupon-remove-btn" id="page-coupon-remove-btn" aria-label="Quitar cupón">&times;</button>
                </div>
              ` : ''}
            </div>
            <form id="page-coupon-form" style="display: flex; gap: 8px;">
              <input type="text" class="coupon-input" id="page-coupon-input" placeholder="CÓDIGO DE CUPÓN" style="flex: 1;" />
              <button type="submit" class="coupon-apply-btn">APLICAR</button>
            </form>
            ${!summary.activeCoupon ? `
              <div class="cart-coupon-tip">
                <span>Cupón sugerido:</span>
                <button type="button" class="cart-coupon-chip" id="page-quick-coupon-chip">ICONIC10 (-10%)</button>
              </div>
            ` : ''}
          </div>

          <div class="cart-summary-row">
            <span>Subtotal (${summary.totalItems} ${summary.totalItems === 1 ? 'prenda' : 'prendas'})</span>
            <strong>${formatCLP(summary.subtotal)}</strong>
          </div>

          ${summary.discount > 0 ? `
            <div class="cart-summary-row" style="color: #4cd964;">
              <span>Descuento (${summary.activeCoupon.code})</span>
              <strong>-${formatCLP(summary.discount)}</strong>
            </div>
          ` : ''}

          <div class="cart-summary-row">
            <span>Costo de Despacho</span>
            <strong style="color: ${summary.isFreeShipping ? '#4cd964' : 'var(--text-primary, #ffffff)'};">${summary.isFreeShipping ? 'GRATIS' : formatCLP(summary.shipping)}</strong>
          </div>

          <div class="cart-summary-total-box">
            <div class="cart-summary-total-row">
              <span class="cart-total-label">TOTAL A PAGAR</span>
              <span class="cart-total-value">${formatCLP(summary.total)}</span>
            </div>
          </div>

          <!-- Botón WhatsApp Directo -->
          <button type="button" class="cart-whatsapp-btn" id="page-wsp-btn" style="margin-bottom: 10px;">
            <svg class="whatsapp-icon-svg" viewBox="0 0 24 24">
              <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.582 2.128 2.182-.573c.978.58 1.911.928 3.145.929 3.178 0 5.767-2.587 5.768-5.766.001-3.187-2.575-5.771-5.764-5.771zm3.392 8.244c-.144.405-.837.774-1.17.824-.299.045-.677.063-1.092-.069-.252-.08-.575-.187-.988-.365-1.739-.751-2.874-2.502-2.961-2.617-.087-.116-.708-.94-.708-1.793s.448-1.273.607-1.446c.159-.173.346-.217.462-.217l.332.006c.106.005.249-.04.39.298.144.347.491 1.2.534 1.287.043.087.072.188.014.304-.058.116-.087.188-.173.289l-.26.304c-.087.086-.177.18-.076.354.101.174.449.741.964 1.201.662.591 1.221.774 1.394.86s.275.072.376-.043c.101-.116.433-.506.549-.68.116-.173.231-.145.39-.087s1.011.477 1.184.564.289.13.332.202c.045.072.045.419-.099.824zm-3.423-14.416c-6.627 0-12 5.373-12 12 0 2.121.554 4.112 1.524 5.84l-1.624 5.928 6.096-1.599c1.671.91 3.578 1.431 5.604 1.431 6.627 0 12-5.373 12-12s-5.373-12-12-12z"/>
            </svg>
            PEDIR POR WHATSAPP (1 CLIC)
          </button>

          <button type="button" class="btn btn-primary" id="page-checkout-btn" style="width: 100%; padding: 15px; border-radius: 18px; font-weight: 900; margin-bottom: 10px; font-size: 0.9rem; border: 1px solid var(--accent-primary, #ffffff);">
            PROCEDER AL PAGO EN LÍNEA &rarr;
          </button>

          <button type="button" class="cart-clear-btn" id="page-clear-btn" style="width: 100%; padding: 11px;">
            Vaciar Todo el Carrito
          </button>

          <div class="cart-badges-row" style="margin-top: 18px; flex-wrap: wrap; gap: 10px 14px;">
            <span>🔒 Compra 100% Segura</span>
            <span>✓ Garantía ICONIC</span>
          </div>
        </div>
      `;

      // Eventos
      const pWspBtn = summaryContainer.querySelector('#page-wsp-btn');
      if (pWspBtn) {
        pWspBtn.addEventListener('click', () => sendWhatsAppOrder(cart, summary));
      }

      const pChkBtn = summaryContainer.querySelector('#page-checkout-btn');
      if (pChkBtn) {
        pChkBtn.addEventListener('click', () => openCheckoutModal());
      }

      const pClrBtn = summaryContainer.querySelector('#page-clear-btn');
      if (pClrBtn) {
        pClrBtn.addEventListener('click', () => {
          if (confirm('¿Deseas vaciar completamente tu carrito de compras?')) {
            saveCart([]);
            renderCartDrawer();
            renderDedicatedCartPage();
          }
        });
      }

      const pCouponForm = summaryContainer.querySelector('#page-coupon-form');
      const pCouponInput = summaryContainer.querySelector('#page-coupon-input');
      if (pCouponForm && pCouponInput) {
        pCouponForm.addEventListener('submit', (e) => {
          e.preventDefault();
          applyCouponCode(pCouponInput.value);
          pCouponInput.value = '';
        });
      }

      const pQuickCoupon = summaryContainer.querySelector('#page-quick-coupon-chip');
      if (pQuickCoupon) {
        pQuickCoupon.addEventListener('click', () => {
          applyCouponCode('ICONIC10');
        });
      }

      const pRemCoupon = summaryContainer.querySelector('#page-coupon-remove-btn');
      if (pRemCoupon) {
        pRemCoupon.addEventListener('click', removeCouponCode);
      }
    }
  }



  // =========================================================================
  // 13. FILTRADO DE PRODUCTOS EN CATÁLOGO (CATALOGO.HTML)
  // =========================================================================

  const filterBtns = document.querySelectorAll('.filter-btn');
  const catalogItems = document.querySelectorAll('.catalog-item');

  if (filterBtns.length > 0 && catalogItems.length > 0) {
    filterBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        filterBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        const filter = btn.getAttribute('data-filter');

        catalogItems.forEach(item => {
          const category = item.getAttribute('data-category');
          if (filter === 'all' || category === filter) {
            item.classList.remove('hidden');
          } else {
            item.classList.add('hidden');
          }
        });
      });
    });
  }

  // =========================================================================
  // 14. FORMULARIO DE CONTACTO (CONTACTO.HTML)
  // =========================================================================

  const contactForm = document.getElementById('contact-form');
  const formFeedback = document.getElementById('form-feedback');

  if (contactForm && formFeedback) {
    contactForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const nombre = (document.getElementById('contact-name') || {}).value || '';
      const email = (document.getElementById('contact-email') || {}).value || '';
      const asunto = (document.getElementById('contact-subject') || {}).value || 'consulta';
      const mensaje = (document.getElementById('contact-message') || {}).value || '';

      const savedCloud = await saveContactToSupabase({
        nombre: nombre.trim(),
        email: email.trim(),
        asunto: asunto.trim(),
        mensaje: mensaje.trim()
      });

      formFeedback.textContent = savedCloud
        ? '✓ ¡Mensaje guardado en la nube (Supabase)! Te responderemos pronto.'
        : '¡Mensaje enviado con éxito! Te responderemos pronto.';
      formFeedback.classList.remove('hidden');
      contactForm.reset();
      setTimeout(() => {
        formFeedback.classList.add('hidden');
      }, 4000);
    });
  }

  // =========================================================================
  // 14.1 MIS PEDIDOS & RASTREO DE ENVÍOS (MIS-PEDIDOS.HTML)
  // =========================================================================

  function renderMyOrdersList() {
    const listContainer = document.getElementById('my-orders-list');
    const clearBtn = document.getElementById('clear-orders-history-btn');
    if (!listContainer) return;

    let history = [];
    try {
      const stored = JSON.parse(localStorage.getItem('iconic_orders_history') || '[]');
      if (Array.isArray(stored)) history = stored;
    } catch (_) {}

    if (clearBtn) {
      clearBtn.classList.toggle('hidden', history.length === 0);
    }

    if (history.length === 0) {
      listContainer.innerHTML = `
        <div class="cart-empty-showcase">
          <div class="cart-empty-visual">
            <img src="https://cdn.jsdelivr.net/npm/emoji-datasource-apple@15.0.1/img/apple/64/1f4e6.png" alt="Sin pedidos" class="cart-empty-emoji" />
          </div>
          <h3 class="cart-empty-title">AÚN NO TIENES PEDIDOS REGISTRADOS</h3>
          <p class="cart-empty-desc">
            Cada compra que confirmes o envíes por WhatsApp quedará guardada aquí automáticamente con sus prendas, tallas y código de orden.
          </p>
          <div class="cart-empty-actions">
            <a href="${pageUrl('catalogo.html')}" class="btn btn-primary" style="border-radius: 22px; padding: 14px 32px;">
              EXPLORAR CATÁLOGO &rarr;
            </a>
          </div>
        </div>
      `;
      return;
    }

    const paymentLabels = {
      card: 'Tarjeta / Débito',
      transfer: 'Transferencia Bancaria',
      wsp: 'WhatsApp Directo'
    };

    listContainer.innerHTML = '';
    history.forEach(order => {
      const card = document.createElement('article');
      card.className = 'order-history-card';
      const dateStr = order.created_at ? new Date(order.created_at).toLocaleString('es-DO') : 'Reciente';
      const methodLabel = paymentLabels[order.metodo_pago] || 'Confirmado';
      const estadoLabel = (order.estado || 'confirmado').toUpperCase();
      const itemsHtml = Array.isArray(order.items_detalle) && order.items_detalle.length > 0
        ? order.items_detalle.map(item => `
            <div class="order-history-item-row">
              <img src="${assetUrl(item.img || 'assets/logo.jpg')}" alt="${item.title}" class="order-history-item-img" />
              <div class="order-history-item-info">
                <strong>${item.title}</strong>
                <span>${[item.color ? 'Color: ' + item.color : '', item.size ? 'Talla: ' + item.size : '', 'Cant: ' + (item.qty || 1)].filter(Boolean).join(' • ')}</span>
              </div>
              <span class="order-history-item-price">${formatCLP((item.numericPrice || 0) * (item.qty || 1))}</span>
            </div>
          `).join('')
        : `<p class="order-history-summary-fallback">${order.items_resumen || 'Prendas ICONIC Streetwear'}</p>`;

      card.innerHTML = `
        <div class="order-history-top">
          <div>
            <span class="tracking-code-pill">ORDEN #${order.codigo_orden}</span>
            <span class="tracking-source-pill">${methodLabel}</span>
          </div>
          <span class="tracking-state-badge">✓ ${estadoLabel}</span>
        </div>
        <div class="order-history-meta">
          <span>📅 ${dateStr}</span>
          <span>📍 ${order.ciudad || 'República Dominicana'}</span>
          ${order.cliente_email ? `<span>✉️ ${order.cliente_email}</span>` : ''}
        </div>
        <div class="order-history-items">${itemsHtml}</div>
        <div class="order-history-bottom">
          <span>${order.items_count || 1} ${(order.items_count || 1) === 1 ? 'artículo' : 'artículos'}</span>
          <strong class="order-history-total">Total: ${formatCLP(order.total)}</strong>
        </div>
      `;
      listContainer.appendChild(card);
    });
  }

  function initOrderTracking() {
    renderMyOrdersList();

    const clearHistoryBtn = document.getElementById('clear-orders-history-btn');
    if (clearHistoryBtn && !clearHistoryBtn.dataset.bound) {
      clearHistoryBtn.dataset.bound = 'true';
      clearHistoryBtn.addEventListener('click', () => {
        if (confirm('¿Deseas limpiar el historial local de pedidos en este navegador?')) {
          try { localStorage.removeItem('iconic_orders_history'); } catch (_) {}
          renderMyOrdersList();
          showToast('🗑️ Historial local de pedidos limpiado.');
        }
      });
    }

    const form = document.getElementById('order-tracking-form');
    const input = document.getElementById('tracking-code-input');
    const resultBox = document.getElementById('tracking-result');
    if (!form || !input || !resultBox) return;

    async function runLookup(code) {
      const clean = String(code || '').trim().toUpperCase().replace(/^#/, '');
      if (!clean) {
        resultBox.classList.remove('hidden');
        resultBox.innerHTML = '<p class="tracking-empty">Ingresa un código de orden válido (ejemplo: <code>ICN-1234</code>).</p>';
        input.focus();
        return;
      }

      resultBox.classList.remove('hidden');
      resultBox.innerHTML = '<p class="tracking-loading">Consultando base de datos...</p>';

      const order = await queryOrderTracking(clean);
      if (!order) {
        resultBox.innerHTML = `<p class="tracking-empty">No se encontró la orden <strong>#${clean}</strong>. Verifica el código generado al finalizar tu compra.</p>`;
        return;
      }

      const dateText = order.created_at ? new Date(order.created_at).toLocaleString('es-DO') : 'Reciente';
      const sourceBadge = order.source === 'supabase' ? '☁️ Supabase Cloud' : '💾 Registro Local';

      resultBox.innerHTML = `
        <div class="tracking-status-card">
          <div class="tracking-status-header">
            <div>
              <span class="tracking-code-pill">ORDEN #${order.codigo_orden}</span>
              <span class="tracking-source-pill">${sourceBadge}</span>
            </div>
            <span class="tracking-state-badge">✓ ${(order.estado || 'confirmado').toUpperCase()}</span>
          </div>
          <div class="tracking-status-grid">
            <div><small>Destino</small><strong>${order.ciudad || 'República Dominicana'}</strong></div>
            <div><small>Prendas</small><strong>${order.items_count || 1} artículo(s)</strong></div>
            <div><small>Total</small><strong>${formatCLP(order.total)}</strong></div>
            <div><small>Fecha</small><strong>${dateText}</strong></div>
          </div>
          <p class="tracking-items-line"><strong>Detalle:</strong> ${order.items_resumen || 'Prendas ICONIC Streetwear'}</p>
        </div>
      `;
    }

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      runLookup(input.value);
    });

    try {
      const params = new URLSearchParams(window.location.search);
      const ordenParam = params.get('orden');
      if (ordenParam) {
        input.value = ordenParam;
        runLookup(ordenParam);
      }
    } catch (_) {}
  }

  // =========================================================================
  // 15. FORMULARIO VIP DROPS (DROPS.HTML)
  // =========================================================================

  const vipForm = document.getElementById('vip-form');
  const vipSuccessMsg = document.getElementById('vip-success-msg');

  if (vipForm && vipSuccessMsg) {
    vipForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const emailInput = vipForm.querySelector('input[type="email"]');
      const email = emailInput ? emailInput.value.trim() : '';
      const savedCloud = email ? await saveVipToSupabase(email) : false;

      vipSuccessMsg.textContent = savedCloud
        ? '✓ ¡Correo registrado en Supabase Cloud para el acceso VIP anticipado! 🎉'
        : '¡Te has registrado con éxito para el acceso anticipado! 🎉';
      vipSuccessMsg.classList.remove('hidden');
      vipForm.reset();
      setTimeout(() => {
        vipSuccessMsg.classList.add('hidden');
      }, 4000);
    });
  }

  // =========================================================================
  // 16. MODAL VISTA DETALLADA DE PRENDA (QUICK VIEW EN CATALOGO.HTML)
  // =========================================================================

  const productModal = document.getElementById('product-modal');
  const modalCloseBtn = document.getElementById('modal-close-btn');
  const clickableProducts = document.querySelectorAll('.catalog-item');
  
  const modalImg = document.getElementById('modal-img');
  const modalCategory = document.getElementById('modal-category');
  const modalTitle = document.getElementById('modal-title');
  const modalPrice = document.getElementById('modal-price');
  const modalDesc = document.getElementById('modal-desc');
  const colorContainer = document.getElementById('color-options-container');
  const sizeContainer = document.getElementById('size-options-container');
  const selectedColorName = document.getElementById('selected-color-name');
  const selectedSizeName = document.getElementById('selected-size-name');
  const qtyVal = document.getElementById('qty-val');
  const qtyMinus = document.getElementById('qty-minus');
  const qtyPlus = document.getElementById('qty-plus');
  const modalAddCartBtn = document.getElementById('modal-add-cart-btn');

  // Elementos de la galería interactiva del modal
  const modalGalleryPrev = document.getElementById('modal-gallery-prev');
  const modalGalleryNext = document.getElementById('modal-gallery-next');
  const modalPhotoCounter = document.getElementById('modal-photo-counter');
  const modalPhotoCaption = document.getElementById('modal-photo-caption');
  const modalThumbnailsStrip = document.getElementById('modal-thumbnails-strip');

  let activeProduct = null;
  let activeColor = 'Negro';
  let activeSize = 'M';
  let activeQuantity = 1;
  let currentGallery = [];
  let currentPhotoIndex = 0;

  function setModalPhoto(index) {
    if (!currentGallery || currentGallery.length === 0) return;
    currentPhotoIndex = (index + currentGallery.length) % currentGallery.length;
    const currentItem = currentGallery[currentPhotoIndex];

    if (modalImg) {
      modalImg.style.opacity = '0.35';
      modalImg.style.transform = 'scale(0.96)';
      setTimeout(() => {
        modalImg.src = assetUrl(currentItem.src);
        modalImg.style.opacity = '1';
        modalImg.style.transform = 'scale(1)';
      }, 100);
    }

    if (modalPhotoCounter) {
      modalPhotoCounter.textContent = `${currentPhotoIndex + 1} / ${currentGallery.length}`;
    }

    if (modalPhotoCaption) {
      modalPhotoCaption.textContent = currentItem.label || `Foto ${currentPhotoIndex + 1}`;
    }

    if (modalThumbnailsStrip) {
      modalThumbnailsStrip.querySelectorAll('.modal-thumb-btn').forEach((thumb, idx) => {
        if (idx === currentPhotoIndex) {
          thumb.classList.add('active');
          thumb.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
        } else {
          thumb.classList.remove('active');
        }
      });
    }

    if (activeProduct) {
      activeProduct.imgSrc = currentItem.src;
    }
  }

  if (productModal && clickableProducts.length > 0) {

    // Conectar el Visor Lightbox Multimedia en la imagen del modal
    if (modalImg) {
      modalImg.style.cursor = 'zoom-in';
      modalImg.title = 'Clic para ampliar en Visor Lightbox HD';
      modalImg.addEventListener('click', () => {
        if (typeof window.openLightbox === 'function' && modalImg.src) {
          const title = modalTitle ? modalTitle.textContent : 'Detalle de Prenda';
          window.openLightbox(modalImg.src, `${title} • Visor Multimedia HD`);
        }
      });
    }

    const modalZoomBtn = document.getElementById('modal-zoom-btn');
    if (modalZoomBtn) {
      modalZoomBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (typeof window.openLightbox === 'function' && modalImg && modalImg.src) {
          const title = modalTitle ? modalTitle.textContent : 'Detalle de Prenda';
          window.openLightbox(modalImg.src, `${title} • Visor Multimedia HD`);
        }
      });
    }

    clickableProducts.forEach(card => {
      card.addEventListener('click', (e) => {
        // Evitar apertura si el clic fue en botones de añadir rápido o chips de ángulo de la tarjeta
        if (e.target.closest('.add-to-cart-btn') || e.target.closest('.card-angle-chip')) return;

        const id = card.getAttribute('data-id') || 'prenda-iconic';
        const title = card.getAttribute('data-title') || card.querySelector('.item-title')?.textContent || 'Prenda ICONIC';
        const category = card.getAttribute('data-category-name') || card.getAttribute('data-category') || 'STREETWEAR';
        const price = (card.querySelector('.item-price')?.textContent || card.getAttribute('data-price') || 'RD$ 3,250').trim();
        const imgSrc = canonicalAssetPath(card.getAttribute('data-img') || card.querySelector('img')?.getAttribute('src') || 'assets/logo.jpg');
        const desc = card.getAttribute('data-desc') || card.getAttribute('data-specs') || 'Prenda de alta calidad confeccionada para la cultura urbana.';
        
        let colors = [];
        const rawColors = card.getAttribute('data-colors');
        if (rawColors && rawColors.trim() !== '' && rawColors !== '[]' && rawColors !== 'none') {
          try {
            const parsed = JSON.parse(rawColors);
            if (Array.isArray(parsed) && parsed.length > 0) colors = parsed;
          } catch (err) {
            colors = [];
          }
        }

        let sizes = [];
        const rawSizes = card.getAttribute('data-sizes');
        if (rawSizes && rawSizes.trim() !== '' && rawSizes !== '[]' && rawSizes !== 'none') {
          try {
            const parsed = JSON.parse(rawSizes);
            if (Array.isArray(parsed) && parsed.length > 0) sizes = parsed;
          } catch (err) {
            sizes = [];
          }
        }

        // Cargar galería de imágenes ordenadas (fotos 1 a 6)
        let gallery = [];
        try {
          const rawGallery = card.getAttribute('data-gallery');
          if (rawGallery) {
            const parsed = JSON.parse(rawGallery);
            if (Array.isArray(parsed) && parsed.length > 0) {
              gallery = parsed.map((item, idx) => {
                if (typeof item === 'string') {
                  return { src: item, thumb: item, num: idx + 1, label: `Vista ${idx + 1}` };
                }
                return {
                  src: item.src || imgSrc,
                  thumb: item.thumb || item.src || imgSrc,
                  num: item.num || (idx + 1),
                  label: item.label || `Vista ${idx + 1}`
                };
              });
            }
          }
        } catch (err) {
          gallery = [];
        }

        if (gallery.length === 0) {
          gallery = [{ src: imgSrc, thumb: imgSrc, num: 1, label: title }];
        }

        currentGallery = gallery;
        currentPhotoIndex = 0;

        activeProduct = { id, title, category, price, imgSrc: currentGallery[0].src, desc };
        activeColor = colors.length > 0 ? (colors[0]?.name || '') : '';
        activeSize = sizes.length > 0 ? (sizes[0] || '') : '';
        activeQuantity = 1;

        if (modalImg) modalImg.src = assetUrl(currentGallery[0].src);
        if (modalCategory) modalCategory.textContent = category.toUpperCase();
        if (modalTitle) modalTitle.textContent = title;
        if (modalPrice) modalPrice.textContent = price;
        if (modalDesc) modalDesc.textContent = desc;
        if (qtyVal) qtyVal.textContent = activeQuantity;

        // Configuración de controles de galería en el modal
        if (currentGallery.length > 1) {
          if (modalGalleryPrev) modalGalleryPrev.classList.remove('hidden');
          if (modalGalleryNext) modalGalleryNext.classList.remove('hidden');
          if (modalPhotoCounter) modalPhotoCounter.classList.remove('hidden');
          if (modalPhotoCaption) modalPhotoCaption.classList.remove('hidden');
          
          if (modalThumbnailsStrip) {
            modalThumbnailsStrip.classList.remove('hidden');
            modalThumbnailsStrip.innerHTML = '';
            currentGallery.forEach((item, idx) => {
              const thumbBtn = document.createElement('button');
              thumbBtn.type = 'button';
              thumbBtn.className = `modal-thumb-btn ${idx === 0 ? 'active' : ''}`;
              thumbBtn.title = item.label || `Foto ${idx + 1}`;
              thumbBtn.innerHTML = `
                <span class="thumb-badge">${idx + 1}</span>
                <img src="${assetUrl(item.thumb)}" alt="Foto ${idx + 1}" loading="lazy" />
              `;
              thumbBtn.addEventListener('click', (ev) => {
                ev.stopPropagation();
                setModalPhoto(idx);
              });
              modalThumbnailsStrip.appendChild(thumbBtn);
            });
          }
        } else {
          if (modalGalleryPrev) modalGalleryPrev.classList.add('hidden');
          if (modalGalleryNext) modalGalleryNext.classList.add('hidden');
          if (modalPhotoCounter) modalPhotoCounter.classList.add('hidden');
          if (modalPhotoCaption) modalPhotoCaption.classList.add('hidden');
          if (modalThumbnailsStrip) {
            modalThumbnailsStrip.classList.add('hidden');
            modalThumbnailsStrip.innerHTML = '';
          }
        }

        setModalPhoto(0);

        const colorGroup = colorContainer ? colorContainer.closest('.modal-option-group') : null;
        if (colorGroup) {
          if (colors.length > 0) {
            colorGroup.style.display = '';
            colorContainer.innerHTML = '';
            colors.forEach((c, idx) => {
              const swatch = document.createElement('button');
              swatch.type = 'button';
              swatch.className = `color-swatch ${idx === 0 ? 'active' : ''}`;
              swatch.style.backgroundColor = c.hex;
              swatch.title = c.name;
              swatch.addEventListener('click', () => {
                colorContainer.querySelectorAll('.color-swatch').forEach(s => s.classList.remove('active'));
                swatch.classList.add('active');
                activeColor = c.name;
                if (selectedColorName) selectedColorName.textContent = activeColor;
              });
              colorContainer.appendChild(swatch);
            });
            if (selectedColorName) selectedColorName.textContent = activeColor;
          } else {
            colorGroup.style.display = 'none';
          }
        }

        const sizeGroup = sizeContainer ? sizeContainer.closest('.modal-option-group') : null;
        if (sizeGroup) {
          if (sizes.length > 0) {
            sizeGroup.style.display = '';
            sizeContainer.innerHTML = '';
            sizes.forEach((s, idx) => {
              const sizeBtn = document.createElement('button');
              sizeBtn.type = 'button';
              sizeBtn.className = `size-btn ${idx === 0 ? 'active' : ''}`;
              sizeBtn.textContent = s;
              sizeBtn.addEventListener('click', () => {
                sizeContainer.querySelectorAll('.size-btn').forEach(b => b.classList.remove('active'));
                sizeBtn.classList.add('active');
                activeSize = s;
                if (selectedSizeName) selectedSizeName.textContent = activeSize;
              });
              sizeContainer.appendChild(sizeBtn);
            });
            if (selectedSizeName) selectedSizeName.textContent = activeSize;
          } else {
            sizeGroup.style.display = 'none';
          }
        }

        // Actualizar indicador de Stock dinámico en el Modal
        updateModalStockUI(id);

        productModal.classList.remove('hidden');
        document.body.style.overflow = 'hidden';
      });
    });

    // Flechas de navegación de fotos en el modal
    if (modalGalleryPrev) {
      modalGalleryPrev.addEventListener('click', (e) => {
        e.stopPropagation();
        setModalPhoto(currentPhotoIndex - 1);
      });
    }

    if (modalGalleryNext) {
      modalGalleryNext.addEventListener('click', (e) => {
        e.stopPropagation();
        setModalPhoto(currentPhotoIndex + 1);
      });
    }

    if (qtyMinus) {
      qtyMinus.addEventListener('click', () => {
        if (activeQuantity > 1) {
          activeQuantity--;
          if (qtyVal) qtyVal.textContent = activeQuantity;
        }
      });
    }

    if (qtyPlus) {
      qtyPlus.addEventListener('click', () => {
        const availableStock = activeProduct ? getProductStock(activeProduct.id) : 99;
        if (activeQuantity < availableStock) {
          activeQuantity++;
          if (qtyVal) qtyVal.textContent = activeQuantity;
        } else {
          showToast(`⚠️ Solo quedan ${availableStock} unidades disponibles en inventario`);
        }
      });
    }

    if (modalAddCartBtn) {
      modalAddCartBtn.addEventListener('click', () => {
        if (!activeProduct) return;
        const availableStock = getProductStock(activeProduct.id);
        if (availableStock <= 0) {
          showToast('❌ Lo sentimos, esta prenda se encuentra agotada');
          return;
        }

        addToCart({
          id: activeProduct.id,
          title: activeProduct.title,
          category: activeProduct.category,
          price: activeProduct.price,
          numericPrice: parseCLP(activeProduct.price),
          color: activeColor,
          size: activeSize,
          qty: Math.min(activeQuantity, availableStock),
          img: activeProduct.imgSrc
        });

        closeModal();
      });
    }

    const closeModal = () => {
      productModal.classList.add('hidden');
      document.body.style.overflow = '';
    };

    if (modalCloseBtn) modalCloseBtn.addEventListener('click', closeModal);

    productModal.addEventListener('click', (e) => {
      if (e.target === productModal) closeModal();
    });

    document.addEventListener('keydown', (e) => {
      if (!productModal.classList.contains('hidden')) {
        if (e.key === 'Escape') {
          closeModal();
        } else if (e.key === 'ArrowLeft') {
          setModalPhoto(currentPhotoIndex - 1);
        } else if (e.key === 'ArrowRight') {
          setModalPhoto(currentPhotoIndex + 1);
        }
      }
    });

    // Selector interactivo de ángulos 1 a 6 directo en la tarjeta del catálogo
    const cardAngleChips = document.querySelectorAll('.card-angle-chip');
    cardAngleChips.forEach(chip => {
      const handleSwitch = (ev) => {
        if (ev) ev.stopPropagation();
        const targetSrc = chip.getAttribute('data-src');
        const visualWrapper = chip.closest('.item-visual');
        if (visualWrapper && targetSrc) {
          const img = visualWrapper.querySelector('.catalog-product-img');
          if (img) {
            img.style.opacity = '0.4';
            setTimeout(() => {
              img.src = targetSrc;
              img.style.opacity = '1';
            }, 80);
          }
          visualWrapper.querySelectorAll('.card-angle-chip').forEach(c => c.classList.remove('active'));
          chip.classList.add('active');
        }
      };

      chip.addEventListener('click', handleSwitch);
      chip.addEventListener('mouseenter', handleSwitch);
    });
  }

  // =========================================================================
  // 17. CUENTA REGRESIVA OPTIMIZADA PARA DROPS (DROPS.HTML)
  // =========================================================================

  function initDropsCountdown() {
    const dropHeroImg = document.getElementById('drop-hero-image');
    if (dropHeroImg) {
      dropHeroImg.style.cursor = 'zoom-in';
      dropHeroImg.title = 'Clic para ampliar en Visor Lightbox HD';
      dropHeroImg.addEventListener('click', () => {
        if (typeof window.openLightbox === 'function') {
          window.openLightbox(dropHeroImg.src, 'BITD VINTAGE T-SHIRT • DROP 02 URBAN ARCHIVE');
        }
      });
    }

    const countdownEl = document.getElementById('countdown') || document.querySelector('.countdown-container');
    const daysEl = document.getElementById('days');
    const hoursEl = document.getElementById('hours');
    const minutesEl = document.getElementById('minutes');
    const secondsEl = document.getElementById('seconds');
    const dropLiveMsg = document.getElementById('drop-live-msg');

    if (!countdownEl || !daysEl || !hoursEl || !minutesEl || !secondsEl) return;

    const rawTarget = (countdownEl.getAttribute('data-target') || countdownEl.getAttribute('data-date') || '').trim();
    let targetTime = null;

    if (rawTarget !== '') {
      const parsedDate = new Date(rawTarget.replace(' ', 'T'));
      if (!isNaN(parsedDate.getTime())) targetTime = parsedDate.getTime();
    }

    if (!targetTime) {
      const now = new Date();
      targetTime = new Date(now.getTime() + (5 * 24 * 60 * 60 * 1000) + (14 * 60 * 60 * 1000)).getTime();
    }

    function updateCountdown() {
      // Si la pestaña está oculta, pausar el cálculo para ahorrar RAM/CPU
      if (document.hidden) return;

      const currentTime = new Date().getTime();
      const distance = targetTime - currentTime;

      if (distance <= 0) {
        daysEl.textContent = '00';
        hoursEl.textContent = '00';
        minutesEl.textContent = '00';
        secondsEl.textContent = '00';
        if (dropLiveMsg) dropLiveMsg.classList.remove('hidden');
        clearInterval(timerId);
        return;
      }

      const d = Math.floor(distance / (1000 * 60 * 60 * 24));
      const h = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const m = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
      const s = Math.floor((distance % (1000 * 60)) / 1000);

      daysEl.textContent = String(d).padStart(2, '0');
      hoursEl.textContent = String(h).padStart(2, '0');
      minutesEl.textContent = String(m).padStart(2, '0');
      secondsEl.textContent = String(s).padStart(2, '0');
    }

    updateCountdown();
    const timerId = setInterval(updateCountdown, 1000);
  }

  // =========================================================================
  // 19. COMPLEMENTO DE MÚSICA & MINI REPRODUCTOR (CON CARGA LOCAL DESDE PC)
  // =========================================================================

  function injectMusicPlayer() {
    if (document.getElementById('music-player-widget')) return;

    let playlist = [
      {
        title: 'ICONIC Street Radio',
        artist: 'Urban Lo-Fi Tape #01',
        src: 'https://cdn.pixabay.com/download/audio/2022/05/27/audio_1808fbf07a.mp3?filename=lofi-study-112191.mp3',
        isLocal: false
      }
    ];
    let currentTrackIndex = 0;

    const widget = document.createElement('div');
    widget.id = 'music-player-widget';
    widget.className = 'music-player-widget';
    widget.innerHTML = `
      <input type="file" id="music-file-input" accept="audio/*" multiple style="display:none;" />

      <div class="music-player-main-row">
        <button type="button" class="music-ctrl-btn" id="music-prev-btn" title="Canción anterior">⏮</button>
        <button type="button" class="music-play-btn" id="music-toggle-btn" title="Reproducir / Pausar">▶</button>
        <button type="button" class="music-ctrl-btn" id="music-next-btn" title="Siguiente canción">⏭</button>

        <div class="music-info-col" style="min-width: 135px; max-width: 190px;">
          <span class="music-title" id="music-track-title" title="Pista activa">ICONIC Street Radio</span>
          <span class="music-tagline" id="music-track-tagline">
            <span id="music-artist-name">Urban Lo-Fi Tape #01</span>
            <div class="music-wave-bars">
              <span class="music-bar"></span>
              <span class="music-bar"></span>
              <span class="music-bar"></span>
              <span class="music-bar"></span>
            </div>
          </span>
          <div class="music-progress-bar-container" id="music-progress-container" title="Haz clic para avanzar o retroceder">
            <div class="music-progress-fill" id="music-progress-fill"></div>
          </div>
          <div class="music-time-display">
            <span id="music-curr-time">0:00</span>
            <span id="music-total-time">--:--</span>
          </div>
        </div>

        <button type="button" class="music-load-btn" id="music-upload-btn" title="Cargar canciones descargadas desde tu PC">
          📁 + Canción
        </button>

        <input type="range" class="music-volume-slider" id="music-vol-slider" min="0" max="1" step="0.05" value="0.7" title="Volumen" />
      </div>

      <audio id="ambient-audio-element" preload="none"></audio>
    `;
    document.body.appendChild(widget);

    const toggleBtn = widget.querySelector('#music-toggle-btn');
    const prevBtn = widget.querySelector('#music-prev-btn');
    const nextBtn = widget.querySelector('#music-next-btn');
    const uploadBtn = widget.querySelector('#music-upload-btn');
    const fileInput = widget.querySelector('#music-file-input');
    const volSlider = widget.querySelector('#music-vol-slider');
    const audioEl = widget.querySelector('#ambient-audio-element');

    const titleEl = widget.querySelector('#music-track-title');
    const artistEl = widget.querySelector('#music-artist-name');
    const progressFill = widget.querySelector('#music-progress-fill');
    const progressContainer = widget.querySelector('#music-progress-container');
    const currTimeEl = widget.querySelector('#music-curr-time');
    const totalTimeEl = widget.querySelector('#music-total-time');

    let audioCtx = null;
    let synthInterval = null;
    let isSynthRunning = false;
    let isPlaying = false;

    function formatTime(seconds) {
      if (isNaN(seconds) || seconds < 0) return '0:00';
      const m = Math.floor(seconds / 60);
      const s = Math.floor(seconds % 60);
      return `${m}:${s < 10 ? '0' : ''}${s}`;
    }

    function updateTrackUI() {
      const track = playlist[currentTrackIndex];
      if (!track) return;
      titleEl.textContent = track.title;
      titleEl.title = track.title;
      artistEl.textContent = track.artist;
      if (playlist.length > 1) {
        artistEl.textContent += ` (${currentTrackIndex + 1}/${playlist.length})`;
      }
    }

    function playSyntheticLoFiChord() {
      try {
        if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        if (audioCtx.state === 'suspended') audioCtx.resume();

        const chords = [
          [261.63, 311.13, 392.00, 466.16],
          [220.00, 261.63, 329.63, 392.00],
          [174.61, 220.00, 261.63, 329.63],
          [196.00, 246.94, 293.66, 349.23]
        ];
        const chord = chords[Math.floor(Math.random() * chords.length)];
        chord.forEach(freq => {
          const osc = audioCtx.createOscillator();
          const gain = audioCtx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
          
          const masterVol = parseFloat(volSlider.value) || 0.7;
          gain.gain.setValueAtTime(0.001, audioCtx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.04 * masterVol, audioCtx.currentTime + 0.3);
          gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 2.8);
          
          osc.connect(gain);
          gain.connect(audioCtx.destination);
          osc.start();
          osc.stop(audioCtx.currentTime + 3.0);
        });
      } catch (err) {}
    }

    function loadAndPlayTrack(index) {
      if (index < 0 || index >= playlist.length) return;
      currentTrackIndex = index;
      const track = playlist[currentTrackIndex];

      if (synthInterval) {
        clearInterval(synthInterval);
        synthInterval = null;
      }
      isSynthRunning = false;

      audioEl.src = track.src;
      audioEl.volume = parseFloat(volSlider.value) || 0.7;
      updateTrackUI();

      isPlaying = true;
      widget.classList.add('playing');
      toggleBtn.textContent = '❚❚';

      audioEl.play().catch(() => {
        if (!track.isLocal) {
          isSynthRunning = true;
          playSyntheticLoFiChord();
          synthInterval = setInterval(playSyntheticLoFiChord, 3200);
        }
      });
    }

    function startMusic() {
      const track = playlist[currentTrackIndex];
      if (!audioEl.src || audioEl.src === window.location.href) {
        loadAndPlayTrack(currentTrackIndex);
        return;
      }

      isPlaying = true;
      widget.classList.add('playing');
      toggleBtn.textContent = '❚❚';
      audioEl.volume = parseFloat(volSlider.value) || 0.7;

      audioEl.play().catch(() => {
        if (!track.isLocal) {
          isSynthRunning = true;
          playSyntheticLoFiChord();
          synthInterval = setInterval(playSyntheticLoFiChord, 3200);
        }
      });
    }

    function stopMusic() {
      isPlaying = false;
      widget.classList.remove('playing');
      toggleBtn.textContent = '▶';
      audioEl.pause();
      if (synthInterval) {
        clearInterval(synthInterval);
        synthInterval = null;
      }
      isSynthRunning = false;
    }

    toggleBtn.addEventListener('click', () => {
      if (isPlaying) {
        stopMusic();
      } else {
        startMusic();
      }
    });

    prevBtn.addEventListener('click', () => {
      if (playlist.length <= 1) return;
      const prevIdx = (currentTrackIndex - 1 + playlist.length) % playlist.length;
      loadAndPlayTrack(prevIdx);
    });

    nextBtn.addEventListener('click', () => {
      if (playlist.length <= 1) return;
      const nextIdx = (currentTrackIndex + 1) % playlist.length;
      loadAndPlayTrack(nextIdx);
    });

    // Cargar canciones locales desde la PC
    uploadBtn.addEventListener('click', () => {
      fileInput.click();
    });

    fileInput.addEventListener('change', (e) => {
      const files = Array.from(e.target.files || []);
      if (files.length === 0) return;

      const firstNewIndex = playlist.length;

      files.forEach(file => {
        const fileURL = URL.createObjectURL(file);
        const cleanName = file.name.replace(/\.[^/.]+$/, '');
        playlist.push({
          title: cleanName,
          artist: 'Mi PC • ' + (file.type ? file.type.replace('audio/', '').toUpperCase() : 'Audio Local'),
          src: fileURL,
          isLocal: true,
          fileObj: file
        });
      });

      // Reproducir de inmediato la primera canción agregada
      loadAndPlayTrack(firstNewIndex);

      const addedTitle = playlist[firstNewIndex].title;
      showToast(`🎵 Canción cargada desde PC: <strong>${addedTitle}</strong>`);
      e.target.value = '';
    });

    // Actualización de barra de progreso y tiempos
    audioEl.addEventListener('timeupdate', () => {
      if (!audioEl.duration) return;
      const pct = (audioEl.currentTime / audioEl.duration) * 100;
      progressFill.style.width = `${pct}%`;
      currTimeEl.textContent = formatTime(audioEl.currentTime);
      totalTimeEl.textContent = formatTime(audioEl.duration);
    });

    audioEl.addEventListener('loadedmetadata', () => {
      totalTimeEl.textContent = formatTime(audioEl.duration);
    });

    audioEl.addEventListener('ended', () => {
      if (playlist.length > 1) {
        const nextIdx = (currentTrackIndex + 1) % playlist.length;
        loadAndPlayTrack(nextIdx);
      } else {
        stopMusic();
        progressFill.style.width = '0%';
        currTimeEl.textContent = '0:00';
      }
    });

    // Salto interactivo en la barra de progreso
    progressContainer.addEventListener('click', (e) => {
      if (!audioEl.duration) return;
      const rect = progressContainer.getBoundingClientRect();
      const clickX = e.clientX - rect.left;
      const ratio = Math.max(0, Math.min(1, clickX / rect.width));
      audioEl.currentTime = ratio * audioEl.duration;
    });

    volSlider.addEventListener('input', (e) => {
      audioEl.volume = parseFloat(e.target.value);
    });

    updateTrackUI();
  }

  // =========================================================================
  // 20. COMPLEMENTO DE VIDEO MULTIMEDIA (YOUTUBE EMBED + REPRODUCTOR LOCAL)
  // =========================================================================

  const YOUTUBE_STORAGE_KEY = 'iconic_campaign_youtube_url';

  function parseYouTubeTimestamp(raw) {
    if (!raw) return 0;
    const cleaned = String(raw).trim();
    if (/^\d+$/.test(cleaned)) return parseInt(cleaned, 10);
    const match = cleaned.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/i);
    if (!match) return 0;
    const h = parseInt(match[1] || '0', 10);
    const m = parseInt(match[2] || '0', 10);
    const s = parseInt(match[3] || '0', 10);
    return h * 3600 + m * 60 + s;
  }

  function parseYouTubeVideo(rawInput) {
    const trimmed = String(rawInput || '').trim();
    if (!trimmed) return null;

    let videoId = '';
    let startSeconds = 0;

    if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
      videoId = trimmed;
    } else {
      const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
      try {
        const parsedUrl = new URL(normalized);
        const host = parsedUrl.hostname.replace(/^www\./i, '').toLowerCase();
        const pathParts = parsedUrl.pathname.split('/').filter(Boolean);

        if (host === 'youtu.be') {
          videoId = pathParts[0] || '';
        } else if (
          host === 'youtube.com' ||
          host === 'm.youtube.com' ||
          host === 'music.youtube.com' ||
          host === 'youtube-nocookie.com'
        ) {
          if (parsedUrl.searchParams.has('v')) {
            videoId = parsedUrl.searchParams.get('v') || '';
          } else if (
            pathParts.length >= 2 &&
            ['embed', 'shorts', 'live', 'v'].includes(pathParts[0])
          ) {
            videoId = pathParts[1] || '';
          }
        }

        const timeParam = parsedUrl.searchParams.get('t') || parsedUrl.searchParams.get('start');
        startSeconds = parseYouTubeTimestamp(timeParam);
      } catch (_) {
        return null;
      }
    }

    if (!/^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
      return null;
    }

    const startQuery = startSeconds > 0 ? `&start=${startSeconds}` : '';
    const watchTimeQuery = startSeconds > 0 ? `&t=${startSeconds}s` : '';

    return {
      id: videoId,
      start: startSeconds,
      embedUrl: `https://www.youtube.com/embed/${videoId}?rel=0&modestbranding=1&playsinline=1${startQuery}`,
      watchUrl: `https://www.youtube.com/watch?v=${videoId}${watchTimeQuery}`
    };
  }

  function initVideoPlayer() {
    const playerCard = document.getElementById('video-player-card');
    const videoEl = document.getElementById('campaign-video');
    const youtubeFrame = document.getElementById('campaign-youtube-frame');
    const ytFileFallback = document.getElementById('youtube-file-fallback');
    const ytFallbackThumb = document.getElementById('youtube-fallback-thumb');
    const ytFallbackWatch = document.getElementById('youtube-fallback-watch');
    const ytForceEmbedBtn = document.getElementById('youtube-force-embed-btn');
    const overlayBadge = document.getElementById('video-overlay-badge');
    const customPlayBtn = document.getElementById('video-custom-play-btn');
    const videoUploadBtn = document.getElementById('video-upload-btn');
    const videoFileInput = document.getElementById('video-file-input');
    const ytExternalBtn = document.getElementById('video-yt-external-btn');
    const ytForm = document.getElementById('youtube-url-form');
    const ytInput = document.getElementById('youtube-url-input');
    const ytClearBtn = document.getElementById('youtube-clear-btn');
    const ytResetBtn = document.getElementById('youtube-reset-btn');
    const ytFeedback = document.getElementById('youtube-url-feedback');
    const videoTitle = document.getElementById('video-meta-title') || document.querySelector('.video-info strong');
    const videoDuration = document.getElementById('video-meta-duration') || document.querySelector('.video-duration');

    if (!videoEl && !youtubeFrame) return;

    const defaultTitle = videoTitle ? videoTitle.textContent : 'VISOR DE VIDEOS ICONIC';
    const defaultDuration = videoDuration ? videoDuration.textContent : '0:15 / 4K ProRes';
    const defaultHintHtml = ytFeedback ? ytFeedback.innerHTML : '';
    const defaultYouTubeRaw = playerCard ? (playerCard.dataset.defaultYoutube || '').trim() : '';
    const isFileProtocol = window.location.protocol === 'file:';
    let activeObjectUrl = null;
    let currentYouTubeInfo = null;

    function setFeedback(message, stateClass = '') {
      if (!ytFeedback) return;
      ytFeedback.classList.remove('is-error', 'is-success');
      if (stateClass) ytFeedback.classList.add(stateClass);
      ytFeedback.innerHTML = message;
    }

    function syncClearButton() {
      if (!ytClearBtn || !ytInput) return;
      ytClearBtn.classList.toggle('hidden', ytInput.value.trim().length === 0);
    }

    function mountYouTubeIframe(ytInfo) {
      if (!youtubeFrame || !ytInfo) return;
      if (ytFileFallback) ytFileFallback.classList.add('hidden');
      youtubeFrame.src = ytInfo.embedUrl;
      youtubeFrame.classList.remove('hidden');
    }

    function activateYouTubeMode(ytInfo, options = {}) {
      const { persist = true, silent = false, forceEmbed = false } = options;
      if (!youtubeFrame) return;

      currentYouTubeInfo = ytInfo;

      if (videoEl) {
        videoEl.pause();
        videoEl.classList.add('hidden');
      }
      if (overlayBadge) overlayBadge.classList.add('hidden');

      if (isFileProtocol && !forceEmbed && ytFileFallback) {
        youtubeFrame.src = '';
        youtubeFrame.classList.add('hidden');
        if (ytFallbackThumb) ytFallbackThumb.src = `https://i.ytimg.com/vi/${ytInfo.id}/hqdefault.jpg`;
        if (ytFallbackWatch) ytFallbackWatch.href = ytInfo.watchUrl;
        ytFileFallback.classList.remove('hidden');
      } else {
        mountYouTubeIframe(ytInfo);
      }

      if (customPlayBtn) customPlayBtn.classList.add('hidden');
      if (ytExternalBtn) {
        ytExternalBtn.href = ytInfo.watchUrl;
        ytExternalBtn.classList.remove('hidden');
      }
      if (ytResetBtn) ytResetBtn.classList.remove('hidden');

      if (videoTitle) videoTitle.textContent = `VISOR DE VIDEOS YOUTUBE (${ytInfo.id})`;
      if (videoDuration) videoDuration.textContent = isFileProtocol && !forceEmbed ? 'YouTube • Vista Local (file://)' : 'YouTube • Responsive HD';

      if (ytInput) {
        ytInput.value = ytInfo.watchUrl;
        syncClearButton();
      }

      if (persist) {
        try {
          localStorage.setItem(YOUTUBE_STORAGE_KEY, ytInfo.watchUrl);
        } catch (_) {}
      }

      if (isFileProtocol && !forceEmbed) {
        setFeedback('ℹ️ Video detectado. En modo archivo local (file://) YouTube bloquea el embed con Error 153; usa Live Server (http://localhost) o pulsa "VER VIDEO EN YOUTUBE".', '');
      } else {
        setFeedback('✓ Video de YouTube insertado correctamente y guardado en el visor.', 'is-success');
      }
      if (!silent) {
        showToast('🎬 Video cargado en el Visor de Videos.');
      }
    }

    function restoreOriginalVideo(options = {}) {
      const { clearSaved = true, silent = false } = options;
      currentYouTubeInfo = null;

      if (youtubeFrame) {
        youtubeFrame.src = '';
        youtubeFrame.classList.add('hidden');
      }
      if (ytFileFallback) ytFileFallback.classList.add('hidden');

      if (activeObjectUrl) {
        URL.revokeObjectURL(activeObjectUrl);
        activeObjectUrl = null;
      }

      if (videoEl) {
        videoEl.pause();
        videoEl.removeAttribute('src');
        videoEl.load();
        videoEl.classList.remove('hidden');
      }
      if (overlayBadge) overlayBadge.classList.remove('hidden');

      if (customPlayBtn) {
        customPlayBtn.classList.remove('hidden');
        customPlayBtn.textContent = '▶ REPRODUCIR SPOT';
      }
      if (ytExternalBtn) ytExternalBtn.classList.add('hidden');
      if (ytResetBtn) ytResetBtn.classList.add('hidden');

      if (videoTitle) videoTitle.textContent = defaultTitle;
      if (videoDuration) videoDuration.textContent = defaultDuration;

      if (ytInput) {
        ytInput.value = '';
        syncClearButton();
      }

      if (clearSaved) {
        try {
          localStorage.removeItem(YOUTUBE_STORAGE_KEY);
        } catch (_) {}
      }

      if (ytFeedback) {
        ytFeedback.classList.remove('is-error', 'is-success');
        ytFeedback.innerHTML = defaultHintHtml;
      }

      if (!silent) {
        showToast('↺ Visor restablecido al video original.');
      }
    }

    if (ytForceEmbedBtn) {
      ytForceEmbedBtn.addEventListener('click', () => {
        if (currentYouTubeInfo) {
          activateYouTubeMode(currentYouTubeInfo, { persist: false, silent: true, forceEmbed: true });
        }
      });
    }

    if (ytInput) {
      ytInput.addEventListener('input', () => {
        syncClearButton();
        if (ytFeedback && ytFeedback.classList.contains('is-error')) {
          ytFeedback.classList.remove('is-error');
          ytFeedback.innerHTML = defaultHintHtml;
        }
      });
    }

    if (ytClearBtn && ytInput) {
      ytClearBtn.addEventListener('click', () => {
        ytInput.value = '';
        syncClearButton();
        if (ytFeedback) {
          ytFeedback.classList.remove('is-error', 'is-success');
          ytFeedback.innerHTML = defaultHintHtml;
        }
        ytInput.focus();
      });
    }

    if (ytForm && ytInput) {
      ytForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const rawValue = ytInput.value.trim();

        if (!rawValue) {
          setFeedback('⚠️ Pega primero la URL de un video de YouTube.', 'is-error');
          ytInput.focus();
          return;
        }

        const parsed = parseYouTubeVideo(rawValue);
        if (!parsed) {
          setFeedback('⚠️ Enlace no válido. Usa una URL de YouTube (ej. youtube.com/watch?v=... o youtu.be/...).', 'is-error');
          showToast('⚠️ URL de YouTube no válida.');
          ytInput.focus();
          return;
        }

        activateYouTubeMode(parsed, { persist: true, silent: false });
      });
    }

    if (ytResetBtn) {
      ytResetBtn.addEventListener('click', () => {
        const defaultParsed = defaultYouTubeRaw ? parseYouTubeVideo(defaultYouTubeRaw) : null;
        if (defaultParsed) {
          try {
            localStorage.removeItem(YOUTUBE_STORAGE_KEY);
          } catch (_) {}
          activateYouTubeMode(defaultParsed, { persist: false, silent: false });
        } else {
          restoreOriginalVideo({ clearSaved: true, silent: false });
        }
      });
    }

    if (videoUploadBtn && videoFileInput && videoEl) {
      videoUploadBtn.addEventListener('click', () => {
        videoFileInput.click();
      });

      videoFileInput.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;

        if (youtubeFrame) {
          youtubeFrame.src = '';
          youtubeFrame.classList.add('hidden');
        }
        if (ytFileFallback) ytFileFallback.classList.add('hidden');
        if (ytExternalBtn) ytExternalBtn.classList.add('hidden');
        if (overlayBadge) overlayBadge.classList.remove('hidden');
        if (ytResetBtn) ytResetBtn.classList.remove('hidden');

        if (activeObjectUrl) URL.revokeObjectURL(activeObjectUrl);
        activeObjectUrl = URL.createObjectURL(file);

        videoEl.classList.remove('hidden');
        videoEl.src = activeObjectUrl;
        videoEl.load();
        videoEl.play().then(() => {
          if (customPlayBtn) {
            customPlayBtn.classList.remove('hidden');
            customPlayBtn.textContent = '❚❚ PAUSAR SPOT';
          }
        }).catch(() => {
          if (customPlayBtn) customPlayBtn.classList.remove('hidden');
        });

        if (videoTitle) videoTitle.textContent = `MI VIDEO: ${file.name.toUpperCase()}`;
        if (videoDuration) videoDuration.textContent = 'Archivo Local';
        showToast(`🎬 Video cargado con éxito: <strong>${file.name}</strong>`);
      });
    }

    if (videoEl && customPlayBtn) {
      customPlayBtn.addEventListener('click', () => {
        if (videoEl.paused) {
          videoEl.play();
          customPlayBtn.textContent = '❚❚ PAUSAR SPOT';
        } else {
          videoEl.pause();
          customPlayBtn.textContent = '▶ REPRODUCIR SPOT';
        }
      });

      videoEl.addEventListener('play', () => {
        customPlayBtn.textContent = '❚❚ PAUSAR SPOT';
      });

      videoEl.addEventListener('pause', () => {
        customPlayBtn.textContent = '▶ REPRODUCIR SPOT';
      });
    }

    // Restaurar video de YouTube guardado o configurado por defecto
    let savedUrl = '';
    try {
      savedUrl = localStorage.getItem(YOUTUBE_STORAGE_KEY) || '';
    } catch (_) {}

    const initialYouTube = parseYouTubeVideo(savedUrl) || parseYouTubeVideo(defaultYouTubeRaw);
    if (initialYouTube) {
      activateYouTubeMode(initialYouTube, { persist: false, silent: true });
    }
  }

  // =========================================================================
  // 21. COMPLEMENTO DE IMÁGENES (LIGHTBOX FULLSCREEN CON CARGA LOCAL)
  // =========================================================================

  function initImageLightbox() {
    if (document.getElementById('lightbox-overlay')) return;

    const overlay = document.createElement('div');
    overlay.id = 'lightbox-overlay';
    overlay.className = 'lightbox-overlay';
    overlay.innerHTML = `
      <div class="lightbox-content">
        <div class="lightbox-top-bar">
          <input type="file" id="lightbox-file-input" accept="image/*" style="display: none;" />
          <button type="button" class="lightbox-upload-btn" id="lightbox-upload-btn" title="Cargar y visualizar una foto desde tu PC">
            📁 Cargar Imagen de mi PC
          </button>
          <button type="button" class="lightbox-close-btn" id="lightbox-close" title="Cerrar">&times;</button>
        </div>
        <img src="" alt="Vista previa" class="lightbox-img" id="lightbox-img" />
        <p class="lightbox-caption" id="lightbox-caption"></p>
      </div>
    `;
    document.body.appendChild(overlay);

    const closeBtn = overlay.querySelector('#lightbox-close');
    const imgEl = overlay.querySelector('#lightbox-img');
    const captionEl = overlay.querySelector('#lightbox-caption');
    const uploadBtn = overlay.querySelector('#lightbox-upload-btn');
    const fileInput = overlay.querySelector('#lightbox-file-input');

    if (uploadBtn && fileInput) {
      uploadBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        fileInput.click();
      });

      fileInput.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (file) {
          const objUrl = URL.createObjectURL(file);
          imgEl.src = objUrl;
          captionEl.textContent = `🖼️ Imagen Local: ${file.name}`;
          showToast(`🖼️ Imagen cargada en Visor HD: <strong>${file.name}</strong>`);
        }
      });
    }

    function closeLightbox() {
      overlay.classList.remove('active');
    }

    closeBtn.addEventListener('click', closeLightbox);
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeLightbox();
    });

    window.openLightbox = function(src, caption = '') {
      imgEl.src = assetUrl(src);
      captionEl.textContent = caption;
      overlay.classList.add('active');
    };

    // Permitir abrir el visor de imágenes desde cualquier enlace con .open-lightbox-trigger
    document.addEventListener('click', (e) => {
      const trigger = e.target ? e.target.closest('.open-lightbox-trigger') : null;
      if (trigger) {
        e.preventDefault();
        window.openLightbox(assetUrl('assets/logo.jpg'), 'Visor HD • Usa "📁 Cargar Imagen" para ver tus propias fotos');
      }
    });
  }

  // =========================================================================
  // 22. HERRAMIENTAS Y FUNCIONES DE DEPURACIÓN (CRITERIO RA8.2)
  // =========================================================================

  window.ICONIC_DEBUG = {
    depurarCompatibilidadNavegador: function() {
      const ua = navigator.userAgent;
      let browser = 'Desconocido';
      if (ua.includes('Firefox')) browser = 'Mozilla Firefox';
      else if (ua.includes('Edg')) browser = 'Microsoft Edge';
      else if (ua.includes('OPR') || ua.includes('Opera')) browser = 'Opera';
      else if (ua.includes('Chrome')) browser = 'Google Chrome';
      else if (ua.includes('Safari')) browser = 'Apple Safari';
      else if (ua.includes('MSIE') || ua.includes('Trident')) browser = 'Internet Explorer';

      const audio = document.createElement('audio');
      const video = document.createElement('video');

      const diagnostics = {
        navegador: browser,
        userAgent: ua,
        plataforma: navigator.platform || 'N/A',
        idioma: navigator.language,
        resolucionPantalla: `${window.screen.width}x${window.screen.height}`,
        ventanaVisual: `${window.innerWidth}x${window.innerHeight}`,
        soporteLocalStorage: typeof window.localStorage !== 'undefined',
        soporteSessionStorage: typeof window.sessionStorage !== 'undefined',
        soporteAudioHTML5: !!audio.canPlayType,
        soporteVideoHTML5: !!video.canPlayType,
        soporteCodecsAudio: {
          mp3: !!audio.canPlayType('audio/mpeg;').replace(/^no$/, ''),
          wav: !!audio.canPlayType('audio/wav; codecs="1"').replace(/^no$/, ''),
          ogg: !!audio.canPlayType('audio/ogg; codecs="vorbis"').replace(/^no$/, '')
        },
        soporteCodecsVideo: {
          mp4: !!video.canPlayType('video/mp4; codecs="avc1.42E01E"').replace(/^no$/, ''),
          webm: !!video.canPlayType('video/webm; codecs="vp8, vorbis"').replace(/^no$/, '')
        },
        soporteWebAudio: typeof (window.AudioContext || window.webkitAudioContext) !== 'undefined',
        soporteCSSGrid: typeof CSS !== 'undefined' && CSS.supports('display', 'grid'),
        soporteFlexbox: typeof CSS !== 'undefined' && CSS.supports('display', 'flex')
      };

      console.group('🔧 [ICONIC DEBUG] Compatibilidad del Navegador');
      console.table(diagnostics);
      console.groupEnd();
      return diagnostics;
    },

    depurarMultimedia: function() {
      const audioEl = document.getElementById('ambient-audio-element');
      const videoEl = document.getElementById('campaign-video');
      const youtubeFrame = document.getElementById('campaign-youtube-frame');
      const youtubeActivo = !!(youtubeFrame && !youtubeFrame.classList.contains('hidden') && youtubeFrame.getAttribute('src'));
      const results = {
        audioWidgetPresente: !!document.getElementById('music-player-widget'),
        audioElementoExiste: !!audioEl,
        audioPausado: audioEl ? audioEl.paused : 'N/A',
        audioVolumen: audioEl ? audioEl.volume : 'N/A',
        videoPresente: !!videoEl,
        videoPausado: videoEl ? videoEl.paused : 'N/A',
        videoDuracion: videoEl ? (isNaN(videoEl.duration) ? 'Pendiente' : videoEl.duration + 's') : 'N/A',
        youtubeActivo: youtubeActivo,
        youtubeEmbedSrc: youtubeActivo ? youtubeFrame.getAttribute('src') : 'Ninguno'
      };

      console.group('🎵 [ICONIC DEBUG] Estado Multimedia');
      console.table(results);
      console.groupEnd();
      return results;
    },

    depurarEstadoCarrito: function() {
      const cart = getCart();
      const summary = getCartSummary(cart);
      const report = {
        totalItems: summary.totalItems,
        subtotal: formatCLP(summary.subtotal),
        costoEnvio: formatCLP(summary.shipping),
        envioGratis: summary.isFreeShipping,
        descuentoCupon: formatCLP(summary.discount),
        cuponActivo: summary.coupon ? summary.coupon.code : 'Ninguno',
        totalFinal: formatCLP(summary.total),
        prendas: cart.map(item => `${item.title} (${item.size}, ${item.color}) x${item.qty}`)
      };

      console.group('🛒 [ICONIC DEBUG] Auditoría del Carrito');
      console.log('Detalle del Carrito:', report);
      console.groupEnd();
      return report;
    },

    depurarEnlaces: function() {
      const links = Array.from(document.querySelectorAll('a[href]'));
      const report = links.map(a => ({
        texto: a.innerText.trim().slice(0, 30) || 'Sin texto',
        destino: a.getAttribute('href'),
        externo: (a.getAttribute('href') || '').startsWith('http')
      }));

      console.group('🔗 [ICONIC DEBUG] Auditoría de Enlaces (' + links.length + ' encontrados)');
      console.table(report);
      console.groupEnd();
      return report;
    },

    depurarCalidadYUsabilidad: function() {
      const imgs = Array.from(document.querySelectorAll('img'));
      const imgsSinAlt = imgs.filter(img => !img.getAttribute('alt') || !img.getAttribute('alt').trim()).length;
      const imgsRotas = imgs.filter(img => img.complete && img.naturalWidth === 0).length;
      const sinDesbordamiento = document.documentElement.scrollWidth <= window.innerWidth + 1;
      const metaViewport = !!document.querySelector('meta[name="viewport"]');
      const metaDesc = !!document.querySelector('meta[name="description"]');
      const metaKeywords = !!document.querySelector('meta[name="keywords"]');
      const metaRobots = !!document.querySelector('meta[name="robots"]');
      const protocolos = window.location.protocol;

      const quality = {
        tituloPresente: !!document.title.trim(),
        metaViewport,
        metaDescription: metaDesc,
        metaKeywords,
        metaRobots,
        sinDesbordamientoHorizontal: sinDesbordamiento,
        totalImagenes: imgs.length,
        imagenesSinAlt: imgsSinAlt,
        imagenesRotas: imgsRotas,
        protocoloActual: protocolos,
        publicadoWeb: protocolos === 'http:' || protocolos === 'https:'
      };

      console.group('✅ [ICONIC DEBUG] Verificación de Calidad & Usabilidad (RA8.2)');
      console.table(quality);
      console.groupEnd();
      return quality;
    },

    ejecutarAuditoriaCompleta: function() {
      console.clear();
      console.log('%c======================================================', 'color: #22c55e; font-weight: bold;');
      console.log('%c🚀 ICONIC - AUDITORÍA GENERAL DE CALIDAD & USABILIDAD (RA8.2)', 'color: #3b82f6; font-size: 14px; font-weight: 800;');
      console.log('%c======================================================', 'color: #22c55e; font-weight: bold;');

      const navReport = this.depurarCompatibilidadNavegador();
      const mediaReport = this.depurarMultimedia();
      const cartReport = this.depurarEstadoCarrito();
      const linksReport = this.depurarEnlaces();
      const qualityReport = this.depurarCalidadYUsabilidad();

      console.log('%c✔ Todas las pruebas fueron ejecutadas con éxito.', 'color: #22c55e; font-weight: bold;');
      return { navReport, mediaReport, cartReport, linksReport, qualityReport };
    }
  };

  // =========================================================================
  // 18. INICIALIZACIÓN GLOBAL DE COMPONENTES
  // =========================================================================

  initTheme();
  injectThemeToggle();
  injectMusicPlayer();

  const isSplashPage = !!document.getElementById('welcome-screen') && !document.querySelector('.navbar');
  if (!isSplashPage) {
    injectTopMarquee();
    injectNavSearchButton();
    injectMobileNavigation();
    updateAllCartCounters();
    attachCartIndicatorListeners();
    renderDedicatedCartPage();
    initDropsCountdown();
    initVideoPlayer();
    initImageLightbox();
    initOrderTracking();
    updateDOMStockIndicators();
    syncInventoryFromSupabase(false);
  }

});

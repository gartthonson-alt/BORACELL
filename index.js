const LS_KEY = 'boracell_cars';
const MXN_USD = 0.051;
let lang = 'es';
let wallet = 950000;
let cart = [];
let orders = [];
let picked = {};

const fmtMXN = n => '$' + Math.round(n).toLocaleString('es-MX') + ' MXN';
const fmtUSD = n => '≈ $' + Math.round(n * MXN_USD).toLocaleString('en-US') + ' USD';

function getCars() {
  try { const r = localStorage.getItem(LS_KEY); return r ? JSON.parse(r) : []; }
  catch(e) { return []; }
}

// Language toggle
function setLang(l) {
  lang = l;
  document.getElementById('btn-es').classList.toggle('active', l === 'es');
  document.getElementById('btn-en').classList.toggle('active', l === 'en');
  document.querySelectorAll('[data-es]').forEach(el => {
    const v = el.getAttribute('data-' + l);
    if (!v) return;
    el.innerHTML.includes('<') ? (el.innerHTML = v) : (el.textContent = v);
  });
  renderCars();
}

// Login
document.getElementById('login-form').addEventListener('submit', function(e) {
  e.preventDefault();
  const name  = document.getElementById('l-name').value.trim();
  const email = document.getElementById('l-email').value.trim();
  const priv  = document.getElementById('l-priv').checked;
  let ok = true;
  ['e-name','e-email','e-priv'].forEach(id => document.getElementById(id).classList.remove('show'));
  if (!name)  { document.getElementById('e-name').classList.add('show'); ok = false; }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { document.getElementById('e-email').classList.add('show'); ok = false; }
  if (!priv)  { document.getElementById('e-priv').classList.add('show'); ok = false; }
  if (!ok) return;
  const ls = document.getElementById('login-screen');
  ls.classList.add('hidden');
  setTimeout(() => { ls.style.display = 'none'; document.getElementById('app').classList.add('visible'); }, 500);
  showToast(lang === 'es' ? `Bienvenido, ${name}` : `Welcome, ${name}`,
            lang === 'es' ? 'Tu cartera de $950,000 MXN está lista.' : 'Your $950,000 MXN wallet is ready.');
});

// Render car list
function renderCars() {
  const cars = getCars();
  const t = lang;
  const el = document.getElementById('v-list');
  if (!el) return;

  const cnt = document.getElementById('sec-count');
  if (cnt) cnt.textContent = t === 'es'
    ? `${cars.length} modelo${cars.length !== 1 ? 's' : ''} disponible${cars.length !== 1 ? 's' : ''}`
    : `${cars.length} model${cars.length !== 1 ? 's' : ''} available`;

  if (!cars.length) {
    el.innerHTML = `<div class="catalog-empty">
      <h3>${t === 'es' ? 'Catálogo no disponible' : 'Catalog unavailable'}</h3>
      <p>${t === 'es' ? 'El administrador aún no ha publicado vehículos.' : 'No vehicles published yet.'}</p>
    </div>`;
    return;
  }

  el.innerHTML = cars.map(c => {
    const ok = c.units > 0;
    const sp = (c.specs || []).slice(0, 3);
    return `<div class="vh-card">
      <div class="vh-redbar"></div>
      <div class="vh-img-wrap">
        <img class="vh-img" src="${c.img || ''}" alt="${c.name}" onerror="this.style.display='none'">
        <span class="vh-avail ${ok ? 'avail-y' : 'avail-n'}">${ok ? c.units + (t === 'es' ? ' unid.' : ' units') : (t === 'es' ? 'Sin stock' : 'Out of stock')}</span>
      </div>
      <div class="vh-info">
        <div>
          <div class="vh-brand">BMW · ${c.year || 2024}</div>
          <div class="vh-name">${c.name}</div>
          <div class="vh-engine">${sp[0] ? sp[0].v : ''}</div>
          ${c.description ? `<div class="vh-desc">${c.description}</div>` : ''}
          ${sp.length ? `<div class="vh-specs">${sp.map(s => `<div class="vh-spec"><div class="vh-spec-k">${s.k}</div><div class="vh-spec-v">${s.v}</div></div>`).join('')}</div>` : ''}
          ${c.colors && c.colors.length ? `<div class="vh-colors"><span class="vh-clabel">Color</span>${c.colors.map((col, i) => `<div class="vhcdot ${i === 0 ? 'on' : ''}" style="background:${col.h}" title="${col.n}"></div>`).join('')}</div>` : ''}
        </div>
        <div class="vh-bottom">
          <div class="vh-prices">
            <div><div class="vhp-label">${t === 'es' ? 'Compra' : 'Purchase'}</div><div class="vhp-main">${fmtMXN(c.price)}</div><div class="vhp-usd">${fmtUSD(c.price)}</div></div>
            <div><div class="vhp-label">${t === 'es' ? 'Renta / día' : 'Rental / day'}</div><div class="vhp-main">${fmtMXN(c.rent)}</div><div class="vhp-usd">${fmtUSD(c.rent)}</div></div>
          </div>
          <div class="vh-actions">
            <button class="vh-btn-buy" ${!ok ? 'disabled' : ''} onclick="quickAdd(${c.id},'buy')">${t === 'es' ? 'Comprar' : 'Buy'}</button>
            <button class="vh-btn-rent" ${!ok ? 'disabled' : ''} onclick="quickAdd(${c.id},'rent')">${t === 'es' ? 'Rentar' : 'Rent'}</button>
            <button class="vh-btn-detail" onclick="openModal(${c.id})">${t === 'es' ? 'Ver detalles' : 'Details'}</button>
          </div>
        </div>
      </div>
    </div>`;
  }).join('');
}

// Modal
function openModal(id) {
  const cars = getCars();
  const c = cars.find(x => x.id === id);
  if (!c) return;
  const t = lang;

  document.getElementById('m-photo').innerHTML = `<img src="${c.img || ''}" alt="${c.name}" style="width:100%;height:100%;object-fit:cover;display:block;border-radius:16px 0 0 16px;filter:brightness(.75)" onerror="this.outerHTML='<div class=m-photo-fb>${(c.name || '').split(' ').pop()}</div>'">`;
  document.getElementById('m-title').textContent = c.name;
  document.getElementById('m-subtitle').textContent = (c.year || 2024) + (c.specs && c.specs[0] ? ' — ' + c.specs[0].v : '');
  document.getElementById('m-desc').textContent = c.description || '';
  document.getElementById('m-specs-label').textContent = t === 'es' ? 'Especificaciones' : 'Specifications';
  document.getElementById('m-color-label').textContent = t === 'es' ? 'Color disponible' : 'Available color';
  document.getElementById('m-pbuy').textContent = fmtMXN(c.price);
  document.getElementById('m-pbuy-usd').textContent = fmtUSD(c.price);
  document.getElementById('m-prent').textContent = fmtMXN(c.rent) + (t === 'es' ? '/día' : '/day');
  document.getElementById('m-prent-usd').textContent = fmtUSD(c.rent) + (t === 'es' ? '/día' : '/day');
  document.getElementById('m-label-buy').textContent = t === 'es' ? 'Compra' : 'Purchase';
  document.getElementById('m-label-rent').textContent = t === 'es' ? 'Renta / día' : 'Rental / day';

  document.getElementById('m-specs').innerHTML = (c.specs || []).map(s =>
    `<div class="m-spec"><span class="m-spec-k">${s.k}</span><span class="m-spec-v">${s.v}</span></div>`).join('');

  picked[c.id] = (c.colors || [])[0] || { n: '', h: '#555' };
  document.getElementById('m-colors').innerHTML = (c.colors || []).map((col, i) =>
    `<div class="mc-opt" onclick="pickColor(${c.id},${i})">
      <div class="mc-sw ${i === 0 ? 'sel' : ''}" id="sw-${c.id}-${i}" style="background:${col.h}"></div>
      <div class="mc-nm">${col.n}</div>
    </div>`).join('');

  const ok = c.units > 0;
  const bb = document.getElementById('ma-buy');
  const br = document.getElementById('ma-rent');
  bb.disabled = !ok; br.disabled = !ok;
  bb.textContent = t === 'es' ? 'Comprar' : 'Buy';
  br.textContent = t === 'es' ? 'Rentar' : 'Rent';
  document.getElementById('m-units').innerHTML = ok
    ? `<span class="unit-ok">${c.units} ${t === 'es' ? `unidad${c.units !== 1 ? 'es' : ''} disponible${c.units !== 1 ? 's' : ''}` : `unit${c.units !== 1 ? 's' : ''} available`}</span>`
    : `<span class="unit-no">${t === 'es' ? 'Sin unidades disponibles' : 'No units available'}</span>`;
  bb.onclick = () => addToCart(c.id, 'buy');
  br.onclick = () => addToCart(c.id, 'rent');
  document.getElementById('modal-vehicle').classList.add('open');
}

function closeModal() { document.getElementById('modal-vehicle').classList.remove('open'); }

function pickColor(cid, idx) {
  const c = getCars().find(x => x.id === cid);
  if (!c) return;
  picked[cid] = c.colors[idx];
  c.colors.forEach((_, i) => {
    const el = document.getElementById(`sw-${cid}-${i}`);
    if (el) el.classList.toggle('sel', i === idx);
  });
}

function quickAdd(id, type) {
  const c = getCars().find(x => x.id === id);
  if (!c) return;
  if (!picked[id]) picked[id] = (c.colors || [])[0] || { n: '', h: '' };
  addToCart(id, type);
}

// Cart
function addToCart(id, type) {
  const c = getCars().find(x => x.id === id);
  const color = picked[id] || (c.colors || [])[0] || { n: '', h: '' };
  const price = type === 'buy' ? c.price : c.rent;
  const now = new Date();
  let arrival;
  if (type === 'buy') {
    const d = new Date(now.getTime() + (3 + Math.floor(Math.random() * 3)) * 86400000);
    arrival = (lang === 'es' ? 'Entrega: ' : 'Delivery: ') + d.toLocaleDateString(lang === 'es' ? 'es-MX' : 'en-US', { weekday: 'long', day: 'numeric', month: 'long' });
  } else {
    const s = new Date(now.getTime() + 7200000), e = new Date(s.getTime() + 86400000);
    arrival = (lang === 'es' ? 'Desde ' : 'From ') + s.toLocaleTimeString(lang === 'es' ? 'es-MX' : 'en-US', { hour: '2-digit', minute: '2-digit' }) + ' → ' + e.toLocaleDateString(lang === 'es' ? 'es-MX' : 'en-US', { month: 'short', day: 'numeric' });
  }
  cart.push({ uid: Date.now(), id, name: c.name, type, price, color: color.n, arrival });
  updateBadge(); closeModal();
  showToast(lang === 'es' ? (type === 'buy' ? 'Agregado al carrito' : 'Renta agregada') : (type === 'buy' ? 'Added to cart' : 'Rental added'), `${c.name} — ${color.n} — ${fmtMXN(price)}`);
}

function removeItem(uid) { cart = cart.filter(x => x.uid !== uid); updateBadge(); renderCart(); }
function updateBadge() { document.getElementById('cart-count').textContent = cart.length; }
function openCart() { renderCart(); document.getElementById('modal-cart').classList.add('open'); }
function closeCart() { document.getElementById('modal-cart').classList.remove('open'); }

function renderCart() {
  const t = lang;
  const body = document.getElementById('cart-items');
  const sum  = document.getElementById('cart-summary');
  const title = document.querySelector('.cart-title');
  if (title) title.textContent = t === 'es' ? 'Carrito' : 'Cart';

  if (!cart.length) {
    body.innerHTML = `<div class="cart-empty">${t === 'es' ? 'El carrito está vacío' : 'Your cart is empty'}</div>`;
    sum.innerHTML = ''; return;
  }

  body.innerHTML = cart.map(item => `
    <div class="cart-row">
      <div>
        <div class="cr-name">${item.name}</div>
        <div class="cr-detail">Color: ${item.color}</div>
        <span class="cr-badge ${item.type === 'buy' ? 'crb-buy' : 'crb-rent'}">${item.type === 'buy' ? (t === 'es' ? 'Compra' : 'Purchase') : (t === 'es' ? 'Renta/día' : 'Rental/day')}</span>
        <div class="cr-arrival">${item.arrival}</div>
      </div>
      <div class="cr-right">
        <div class="cr-price">${fmtMXN(item.price)}</div>
        <div class="cr-usd">${fmtUSD(item.price)}</div>
        <button class="cr-remove" onclick="removeItem(${item.uid})">${t === 'es' ? 'Eliminar' : 'Remove'}</button>
      </div>
    </div>`).join('');

  const total = cart.reduce((s, x) => s + x.price, 0);
  const canPay = wallet >= total;
  sum.innerHTML = `
    <div class="cs-row"><span class="cs-label">Total</span><div style="text-align:right"><div class="cs-total">${fmtMXN(total)}</div><div class="cs-total-usd">${fmtUSD(total)}</div></div></div>
    <div class="cs-row" style="margin-bottom:10px"><span class="cs-label">${t === 'es' ? 'Saldo' : 'Balance'}</span><span class="cs-wallet">${fmtMXN(wallet)}</span></div>
    <div class="wallet-status ${canPay ? 'ws-ok' : 'ws-fail'}">${canPay ? (t === 'es' ? 'Saldo suficiente.' : 'Sufficient balance.') : (t === 'es' ? 'Saldo insuficiente.' : 'Insufficient balance.')}</div>
    <button class="btn-confirm" ${!canPay ? 'disabled' : ''} onclick="confirmOrder()">${t === 'es' ? 'Confirmar operación' : 'Confirm order'}</button>`;
}

function confirmOrder() {
  const total = cart.reduce((s, x) => s + x.price, 0);
  wallet -= total;
  document.getElementById('wallet-display').textContent = fmtMXN(wallet);
  const refund = new Date(Date.now() + 3 * 86400000).toLocaleDateString(lang === 'es' ? 'es-MX' : 'en-US', { day: 'numeric', month: 'long', year: 'numeric' });
  cart.forEach(item => orders.push({ ...item, orderId: 'BRC-' + Math.random().toString(36).substr(2, 7).toUpperCase(), confirmedAt: new Date(), status: 'confirmed', refundDeadline: refund }));
  const lastId = orders[orders.length - 1].orderId;
  cart = []; updateBadge(); closeCart();
  showToast(lang === 'es' ? 'Operación confirmada' : 'Order confirmed', lang === 'es' ? 'Abriendo detalle...' : 'Opening details...');
  setTimeout(() => openOrderDetail(lastId), 400);
}

function openOrderDetail(orderId) {
  const order = orders.find(o => o.orderId === orderId);
  if (!order) return;
  const t = lang;
  const steps = t === 'es' ? ['Confirmado', 'Procesando', 'En tránsito', 'Entregado'] : ['Confirmed', 'Processing', 'In transit', 'Delivered'];
  const aStep = order.status === 'cancelled' ? -1 : 1;
  const sLabel = { confirmed: { es: 'Confirmado', en: 'Confirmed', cls: 'bl' }, cancelled: { es: 'Cancelado', en: 'Cancelled', cls: 'rv' } }[order.status];
  const policy = t === 'es' ? 'Las compras pueden cancelarse dentro de 72 horas sin cargo. Las rentas no son reembolsables una vez iniciadas.' : 'Purchases can be cancelled within 72 hours at no charge. Rentals are non-refundable once started.';

  document.getElementById('op-content').innerHTML = `
    <div class="op-header"><div class="op-title">${t === 'es' ? 'Detalle de Orden' : 'Order Details'}</div><button class="modal-close" style="position:static" onclick="closeOrderDetail()">✕</button></div>
    <div class="op-body">
      ${order.status !== 'cancelled'
        ? `<div class="op-status">${steps.map((s, i) => `<div class="op-step ${i < aStep ? 'done' : i === aStep ? 'active' : ''}"><div class="op-dot">${i < aStep ? '✓' : i + 1}</div><div class="op-step-label">${s}</div></div>`).join('')}</div>`
        : `<div style="background:rgba(255,69,58,.08);border:1px solid rgba(255,69,58,.2);border-radius:8px;padding:12px 16px;margin-bottom:24px;color:#ff453a;font-size:12px">${t === 'es' ? 'Orden cancelada y reembolsada.' : 'Order cancelled and refunded.'}</div>`}
      <div class="op-section">
        <div class="op-section-title">${t === 'es' ? 'Orden' : 'Order'}</div>
        <div class="op-row"><span class="op-key">#</span><span class="op-val bl">${order.orderId}</span></div>
        <div class="op-row"><span class="op-key">${t === 'es' ? 'Tipo' : 'Type'}</span><span class="op-val">${order.type === 'buy' ? (t === 'es' ? 'Compra' : 'Purchase') : (t === 'es' ? 'Renta' : 'Rental')}</span></div>
        <div class="op-row"><span class="op-key">${t === 'es' ? 'Estado' : 'Status'}</span><span class="op-val ${sLabel.cls}">${sLabel[t]}</span></div>
        <div class="op-row"><span class="op-key">${t === 'es' ? 'Fecha' : 'Date'}</span><span class="op-val">${order.confirmedAt.toLocaleDateString(t === 'es' ? 'es-MX' : 'en-US', { day: 'numeric', month: 'long', year: 'numeric' })}</span></div>
      </div>
      <div class="op-section">
        <div class="op-section-title">${t === 'es' ? 'Vehículo' : 'Vehicle'}</div>
        <div class="op-row"><span class="op-key">${t === 'es' ? 'Modelo' : 'Model'}</span><span class="op-val">${order.name}</span></div>
        <div class="op-row"><span class="op-key">Color</span><span class="op-val">${order.color}</span></div>
        <div class="op-row"><span class="op-key">${order.type === 'buy' ? (t === 'es' ? 'Entrega' : 'Delivery') : (t === 'es' ? 'Periodo' : 'Period')}</span><span class="op-val">${order.arrival}</span></div>
      </div>
      <div class="op-section">
        <div class="op-section-title">${t === 'es' ? 'Financiero' : 'Financial'}</div>
        <div class="op-row"><span class="op-key">MXN</span><span class="op-val">${fmtMXN(order.price)}</span></div>
        <div class="op-row"><span class="op-key">USD</span><span class="op-val">${fmtUSD(order.price)}</span></div>
        <div class="op-row"><span class="op-key">${t === 'es' ? 'T. cambio' : 'Rate'}</span><span class="op-val">$1 USD = $${(1 / MXN_USD).toFixed(1)} MXN</span></div>
        <div class="op-row"><span class="op-key">${t === 'es' ? 'Método' : 'Payment'}</span><span class="op-val">${t === 'es' ? 'Cartera Boracell' : 'Boracell Wallet'}</span></div>
      </div>
      <div class="op-section">
        <div class="op-section-title">${t === 'es' ? 'Cancelación' : 'Cancellation'}</div>
        <div class="op-policy"><div class="op-policy-title">${t === 'es' ? 'Condiciones' : 'Terms'}</div><p>${policy}</p></div>
        ${order.status === 'confirmed' ? `<div class="op-row"><span class="op-key">${t === 'es' ? 'Gratis hasta' : 'Free until'}</span><span class="op-val yl">${order.refundDeadline}</span></div>` : ''}
      </div>
      <div class="op-actions">
        <button class="op-btn-cancel" ${order.status !== 'confirmed' ? 'disabled' : ''} onclick="cancelOrder('${order.orderId}')">${t === 'es' ? 'Cancelar y reembolsar' : 'Cancel & refund'}</button>
        <button class="op-btn-close" onclick="closeOrderDetail()">${t === 'es' ? 'Cerrar' : 'Close'}</button>
      </div>
    </div>`;
  document.getElementById('modal-order').classList.add('open');
}

function closeOrderDetail() { document.getElementById('modal-order').classList.remove('open'); }

function cancelOrder(orderId) {
  const order = orders.find(o => o.orderId === orderId);
  if (!order || order.status !== 'confirmed') return;
  order.status = 'cancelled'; wallet += order.price;
  document.getElementById('wallet-display').textContent = fmtMXN(wallet);
  closeOrderDetail();
  showToast(lang === 'es' ? 'Orden cancelada' : 'Order cancelled', `${order.name} — ${fmtMXN(order.price)} ${lang === 'es' ? 'reembolsado.' : 'refunded.'}`);
}

function showToast(title, msg) {
  document.getElementById('toast-title').textContent = title;
  document.getElementById('toast-msg').textContent = msg;
  const el = document.getElementById('toast');
  el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 3600);
}

// Close modals on backdrop click
['modal-vehicle', 'modal-cart', 'modal-order'].forEach(id => {
  const el = document.getElementById(id);
  if (el) el.addEventListener('click', e => {
    if (e.target !== e.currentTarget) return;
    if (id === 'modal-vehicle') closeModal();
    else if (id === 'modal-cart') closeCart();
    else closeOrderDetail();
  });
});

// Refresh when admin makes changes in another tab
window.addEventListener('storage', e => { if (e.key === LS_KEY) renderCars(); });

renderCars();

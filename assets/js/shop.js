let cart = JSON.parse(localStorage.getItem('etuku_cart') || '[]');
let appliedDiscount = 0;
let appliedCouponCode = '';
let uniqueCode = Math.floor(100 + Math.random() * 899); // 3 digit: 100 - 998
let activeCategory = 'Semua';
let selectedPaymentMethod = 'QRIS'; // <-- Baru: menyimpan metode bayar pilihan

function switchTab(tab) {
  const isLinks = tab === 'links';
  const linksEl = document.getElementById('section-links');
  const shopEl = document.getElementById('section-shop');
  if (!linksEl || !shopEl) return;

  linksEl.classList.toggle('hidden', !isLinks);
  shopEl.classList.toggle('hidden', isLinks);
  document.getElementById('tab-links').className = isLinks
    ? 'flex-1 py-2 text-sm font-semibold rounded-lg bg-white shadow-sm transition'
    : 'flex-1 py-2 text-sm font-semibold rounded-lg text-slate-600 transition';
  document.getElementById('tab-shop').className = !isLinks
    ? 'flex-1 py-2 text-sm font-semibold rounded-lg bg-white shadow-sm transition'
    : 'flex-1 py-2 text-sm font-semibold rounded-lg text-slate-600 transition';
}

/* Filter Kategori & Pencarian Real-Time */
function setCategory(cat, btn) {
  activeCategory = cat;
  document.querySelectorAll('.cat-btn').forEach(b => {
    b.className = 'cat-btn px-3.5 py-1.5 text-xs font-semibold rounded-full bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 transition';
  });
  if (btn) {
    btn.className = 'cat-btn px-3.5 py-1.5 text-xs font-semibold rounded-full bg-slate-900 text-white transition';
  }
  filterProducts();
}

function filterProducts() {
  const searchEl = document.getElementById('search-input');
  const query = searchEl ? searchEl.value.trim().toLowerCase() : '';
  const cards = document.querySelectorAll('.product-card');
  let visibleCount = 0;

  cards.forEach(card => {
    const title = card.dataset.title || '';
    const cat = card.dataset.category || '';
    const price = Number(card.dataset.price || 0);

    const matchSearch = title.includes(query);
    const matchCat =
      activeCategory === 'Semua' ||
      (activeCategory === 'Gratis' ? price === 0 : cat === activeCategory);

    if (matchSearch && matchCat) {
      card.classList.remove('hidden');
      visibleCount++;
    } else {
      card.classList.add('hidden');
    }
  });

  const noMsg = document.getElementById('no-products-msg');
  if (noMsg) noMsg.classList.toggle('hidden', visibleCount > 0);
}

/* Baru: Logika Pilih Metode Bayar (QRIS / Transfer Bank) */
function switchPaymentMethod(method) {
  selectedPaymentMethod = method;
  const isQris = method === 'QRIS';

  document.getElementById('panel-qris').classList.toggle('hidden', !isQris);
  document.getElementById('panel-transfer').classList.toggle('hidden', isQris);

  document.getElementById('pay-tab-qris').className = isQris
    ? 'flex-1 py-2 text-xs font-bold rounded-lg bg-white text-slate-900 shadow-sm transition'
    : 'flex-1 py-2 text-xs font-bold rounded-lg text-slate-500 transition';
  document.getElementById('pay-tab-transfer').className = !isQris
    ? 'flex-1 py-2 text-xs font-bold rounded-lg bg-white text-slate-900 shadow-sm transition'
    : 'flex-1 py-2 text-xs font-bold rounded-lg text-slate-500 transition';
}

function renderBankAccounts() {
  const listEl = document.getElementById('bank-list');
  if (!listEl) return;
  const accounts = window.SHOP_CONFIG.bankAccounts || [];
  listEl.innerHTML = accounts.map(acc => `
    <div class="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-xl p-3">
      <div>
        <p class="text-xs font-bold text-slate-900">${acc.bank}</p>
        <p class="text-sm font-mono font-semibold text-slate-800 tracking-wide">${acc.number}</p>
        <p class="text-[11px] text-slate-500">a.n. ${acc.holder}</p>
      </div>
      <button type="button" onclick="copyRekening('${acc.number}', this)"
        class="px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-[11px] font-semibold text-slate-700 hover:bg-slate-100 transition">
        Salin
      </button>
    </div>
  `).join('');
}

function copyRekening(num, btn) {
  navigator.clipboard.writeText(num);
  const oldText = btn.textContent;
  btn.textContent = 'Disalin!';
  setTimeout(() => { btn.textContent = oldText; }, 1500);
}

function saveCart() {
  localStorage.setItem('etuku_cart', JSON.stringify(cart));
  renderCart();
}

function addToCart(item) {
  const existing = cart.find(i => i.id === item.id);
  if (existing) {
    if (item.price > 0) existing.qty += 1;
  } else {
    cart.push({ ...item, qty: 1 });
  }
  saveCart();
}

function removeFromCart(id) {
  cart = cart.filter(i => i.id !== id);
  saveCart();
}

function openCart() {
  document.getElementById('cart-modal').classList.remove('hidden');
  backToStep1();
  renderCart();
}

function closeCart() {
  document.getElementById('cart-modal').classList.add('hidden');
}

function applyCoupon() {
  const code = document.getElementById('coupon-input').value.trim().toUpperCase();
  const msgEl = document.getElementById('coupon-msg');
  const coupons = window.SHOP_CONFIG.coupons || {};

  if (coupons[code]) {
    appliedDiscount = coupons[code];
    appliedCouponCode = code;
    msgEl.textContent = `Kupon ${code} berhasil dipakai (-Rp ${appliedDiscount.toLocaleString('id-ID')})`;
    msgEl.className = 'text-xs mb-3 text-emerald-600 font-medium';
  } else {
    appliedDiscount = 0;
    appliedCouponCode = '';
    msgEl.textContent = 'Kode promo tidak valid.';
    msgEl.className = 'text-xs mb-3 text-red-500 font-medium';
  }
  renderCart();
}

function getTotals() {
  const subtotal = cart.reduce((sum, i) => sum + (i.price * i.qty), 0);
  const isFree = cart.length > 0 && subtotal === 0;
  const code = subtotal > 0 ? uniqueCode : 0;
  const total = subtotal === 0 ? 0 : Math.max(0, subtotal - appliedDiscount + code);
  return { subtotal, code, total, isFree };
}

function renderCart() {
  const countEl = document.getElementById('cart-count');
  const itemsEl = document.getElementById('cart-items');
  const subtotalEl = document.getElementById('cart-subtotal');
  const discountRow = document.getElementById('discount-row');
  const discountEl = document.getElementById('cart-discount');
  const uniqueRow = document.getElementById('unique-row');
  const uniqueEl = document.getElementById('cart-unique-code');
  const totalEl = document.getElementById('cart-total');
  const couponSec = document.getElementById('coupon-section');
  const actionBtn = document.getElementById('checkout-action-btn');

  const totalQty = cart.reduce((sum, i) => sum + i.qty, 0);
  const { subtotal, code, total, isFree } = getTotals();

  if (countEl) countEl.textContent = totalQty;
  if (subtotalEl) subtotalEl.textContent = isFree ? 'GRATIS' : 'Rp ' + subtotal.toLocaleString('id-ID');
  if (uniqueEl) uniqueEl.textContent = '+Rp ' + code;
  if (totalEl) totalEl.textContent = isFree ? 'Rp 0 (GRATIS)' : 'Rp ' + total.toLocaleString('id-ID');

  if (couponSec) couponSec.classList.toggle('hidden', isFree);
  if (uniqueRow) uniqueRow.classList.toggle('hidden', isFree);

  if (actionBtn) {
    if (isFree) {
      actionBtn.textContent = 'Kirim Link Gratis ke Email';
      actionBtn.className = 'w-full min-h-[44px] py-3 bg-emerald-600 text-white font-bold rounded-xl text-sm hover:bg-emerald-700 transition';
    } else {
      actionBtn.textContent = 'Lanjut ke Pembayaran';
      actionBtn.className = 'w-full min-h-[44px] py-3 bg-slate-900 text-white font-bold rounded-xl text-sm hover:bg-slate-800 transition';
    }
  }

  if (discountRow && discountEl) {
    discountRow.classList.toggle('hidden', appliedDiscount <= 0 || isFree);
    discountEl.textContent = '-Rp ' + appliedDiscount.toLocaleString('id-ID');
  }

  if (!itemsEl) return;
  if (cart.length === 0) {
    itemsEl.innerHTML = '<p class="text-sm text-slate-400 text-center py-4">Keranjang masih kosong.</p>';
    return;
  }

  itemsEl.innerHTML = cart.map(item => `
    <div class="flex items-center gap-3 bg-slate-50 p-2.5 rounded-xl">
      <img src="${item.image}" class="w-12 h-12 rounded-lg object-cover">
      <div class="flex-1 min-w-0">
        <p class="text-xs font-semibold truncate">${item.title}</p>
        <p class="text-xs ${item.price === 0 ? 'text-emerald-600 font-semibold' : 'text-slate-500'}">
          ${item.price === 0 ? 'GRATIS' : item.qty + ' x Rp ' + item.price.toLocaleString('id-ID')}
        </p>
      </div>
      <button onclick="removeFromCart('${item.id}')" class="text-red-500 text-xs font-bold px-2">Hapus</button>
    </div>
  `).join('');
}

function handleStep1Action() {
  if (cart.length === 0) return alert('Keranjang masih kosong.');
  const name = document.getElementById('buyer-name').value.trim();
  const email = document.getElementById('buyer-email').value.trim();
  if (!name || !email) return alert('Mohon isi Nama dan Email terlebih dahulu.');

  const { total, isFree } = getTotals();

  if (isFree) {
    submitFreeLead(name, email);
  } else {
    document.getElementById('qris-total-display').textContent = 'Rp ' + total.toLocaleString('id-ID');
    document.getElementById('qris-img').src = window.SHOP_CONFIG.qrisImage;
    renderBankAccounts();            // <-- Baru: tampilkan daftar rekening
    switchPaymentMethod('QRIS');     // <-- Baru: default ke tab QRIS
    document.getElementById('checkout-step-1').classList.add('hidden');
    document.getElementById('checkout-step-2').classList.remove('hidden');
  }
}

function backToStep1() {
  document.getElementById('checkout-step-1').classList.remove('hidden');
  document.getElementById('checkout-step-2').classList.add('hidden');
  const freeStep = document.getElementById('checkout-step-free-success');
  if (freeStep) freeStep.classList.add('hidden');
}

async function submitFreeLead(name, email) {
  if (window.SHOP_CONFIG.gasEndpoint && !window.SHOP_CONFIG.gasEndpoint.includes('...')) {
    try {
      fetch(window.SHOP_CONFIG.gasEndpoint, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          cart,
          coupon: 'LEAD-MAGNET',
          uniqueCode: 0,
          total: 0,
          isFree: true,
          timestamp: new Date().toISOString()
        })
      });
    } catch (e) { console.error(e); }
  }

  document.getElementById('checkout-step-1').classList.add('hidden');
  document.getElementById('checkout-step-free-success').classList.remove('hidden');

  cart = [];
  saveCart();
}

async function confirmCheckout() {
  const name = document.getElementById('buyer-name').value.trim();
  const email = document.getElementById('buyer-email').value.trim();
  const { total, code } = getTotals();
  const itemsText = cart.map(i => `- ${i.title} (${i.qty}x)`).join('\n');

  if (window.SHOP_CONFIG.gasEndpoint && !window.SHOP_CONFIG.gasEndpoint.includes('...')) {
    try {
      fetch(window.SHOP_CONFIG.gasEndpoint, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          cart,
          coupon: appliedCouponCode,
          uniqueCode: code,
          total,
          isFree: false,
          timestamp: new Date().toISOString()
        })
      });
    } catch (e) { console.error(e); }
  }

  const msg = encodeURIComponent(
    `Halo e-tuku, saya sudah melakukan pembayaran via ${selectedPaymentMethod} untuk:\n${itemsText}\n\n` +
    `Kode Unik: ${code}\nTotal Transfer: Rp ${total.toLocaleString('id-ID')}\n` +
    `Nama: ${name}\nEmail: ${email}`
  );
  window.open(`https://wa.me/${window.SHOP_CONFIG.waNumber}?text=${msg}`, '_blank');

  cart = [];
  appliedDiscount = 0;
  appliedCouponCode = '';
  uniqueCode = Math.floor(100 + Math.random() * 899);
  saveCart();
  closeCart();
}

document.addEventListener('DOMContentLoaded', renderCart);

let cart = JSON.parse(localStorage.getItem('etuku_cart') || '[]');
let appliedDiscount = 0;
let appliedCouponCode = '';
let uniqueCode = Math.floor(100 + Math.random() * 899); // 3 digit: 100 - 998

function switchTab(tab) {
  const isLinks = tab === 'links';
  document.getElementById('section-links').classList.toggle('hidden', !isLinks);
  document.getElementById('section-shop').classList.toggle('hidden', isLinks);
  document.getElementById('tab-links').className = isLinks
    ? 'flex-1 py-2 text-sm font-semibold rounded-lg bg-white shadow-sm transition'
    : 'flex-1 py-2 text-sm font-semibold rounded-lg text-slate-600 transition';
  document.getElementById('tab-shop').className = !isLinks
    ? 'flex-1 py-2 text-sm font-semibold rounded-lg bg-white shadow-sm transition'
    : 'flex-1 py-2 text-sm font-semibold rounded-lg text-slate-600 transition';
}

function saveCart() {
  localStorage.setItem('etuku_cart', JSON.stringify(cart));
  renderCart();
}

function addToCart(item) {
  const existing = cart.find(i => i.id === item.id);
  if (existing) {
    existing.qty += 1;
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
  const code = subtotal > 0 ? uniqueCode : 0;
  const total = Math.max(0, subtotal - appliedDiscount + code);
  return { subtotal, code, total };
}

function renderCart() {
  const countEl = document.getElementById('cart-count');
  const itemsEl = document.getElementById('cart-items');
  const subtotalEl = document.getElementById('cart-subtotal');
  const discountRow = document.getElementById('discount-row');
  const discountEl = document.getElementById('cart-discount');
  const uniqueEl = document.getElementById('cart-unique-code');
  const totalEl = document.getElementById('cart-total');

  const totalQty = cart.reduce((sum, i) => sum + i.qty, 0);
  const { subtotal, code, total } = getTotals();

  if (countEl) countEl.textContent = totalQty;
  if (subtotalEl) subtotalEl.textContent = 'Rp ' + subtotal.toLocaleString('id-ID');
  if (uniqueEl) uniqueEl.textContent = '+Rp ' + code;
  if (totalEl) totalEl.textContent = 'Rp ' + total.toLocaleString('id-ID');

  if (discountRow && discountEl) {
    discountRow.classList.toggle('hidden', appliedDiscount <= 0);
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
        <p class="text-xs text-slate-500">${item.qty} x Rp ${item.price.toLocaleString('id-ID')}</p>
      </div>
      <button onclick="removeFromCart('${item.id}')" class="text-red-500 text-xs font-bold px-2">Hapus</button>
    </div>
  `).join('');
}

function goToQris() {
  if (cart.length === 0) return alert('Keranjang masih kosong.');
  const name = document.getElementById('buyer-name').value.trim();
  const email = document.getElementById('buyer-email').value.trim();
  if (!name || !email) return alert('Mohon isi Nama dan Email terlebih dahulu.');

  const { total } = getTotals();
  document.getElementById('qris-total-display').textContent = 'Rp ' + total.toLocaleString('id-ID');
  document.getElementById('qris-img').src = window.SHOP_CONFIG.qrisImage;
  document.getElementById('checkout-step-1').classList.add('hidden');
  document.getElementById('checkout-step-2').classList.remove('hidden');
}

function backToStep1() {
  document.getElementById('checkout-step-1').classList.remove('hidden');
  document.getElementById('checkout-step-2').classList.add('hidden');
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
          timestamp: new Date().toISOString()
        })
      });
    } catch (e) { console.error(e); }
  }

  const msg = encodeURIComponent(
    `Halo e-tuku, saya sudah melakukan pembayaran QRIS untuk:\n${itemsText}\n\n` +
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

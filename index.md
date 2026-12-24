---
layout: default
title: Beranda
---

<!-- Header Profil -->
<header class="text-center mb-8">
  <img src="{{ site.data.profile.avatar }}" alt="{{ site.data.profile.name }}"
       class="w-24 h-24 rounded-full mx-auto shadow-md border-4 border-white mb-4 object-cover">
  <h1 class="text-xl font-bold flex items-center justify-center gap-1.5">
    {{ site.data.profile.name }}
    {% if site.data.profile.verified %}
      <svg class="w-5 h-5 text-blue-500" fill="currentColor" viewBox="0 0 20 20">
        <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd"/>
      </svg>
    {% endif %}
  </h1>
  <p class="text-sm text-slate-500 mb-2">{{ site.data.profile.handle }} &bull; {{ site.data.profile.brand }}</p>
  <p class="text-sm text-slate-600 max-w-sm mx-auto">{{ site.data.profile.bio }}</p>

  <!-- Ikon Sosial -->
  <div class="flex justify-center gap-3 mt-4">
    {% for s in site.data.profile.socials %}
      <a href="{{ s.url }}" target="_blank" class="px-3 py-1 bg-white border border-slate-200 rounded-full text-xs font-medium hover:bg-slate-100 transition">
        {{ s.platform }}
      </a>
    {% endfor %}
  </div>
</header>

<!-- Tab Navigasi -->
<div class="flex bg-slate-200/70 p-1 rounded-xl mb-6">
  <button onclick="switchTab('links')" id="tab-links" class="flex-1 py-2 text-sm font-semibold rounded-lg bg-white shadow-sm transition">Tautan</button>
  <button onclick="switchTab('shop')" id="tab-shop" class="flex-1 py-2 text-sm font-semibold rounded-lg text-slate-600 transition">Produk Digital</button>
</div>

<!-- Bagian Tautan (Link-in-Bio) -->
<section id="section-links" class="space-y-3">
  {% for link in site.data.links %}
    <a href="{{ link.url }}" {% if link.url contains 'http' %}target="_blank"{% endif %}
       class="flex items-center justify-between w-full p-4 bg-white border border-slate-200 rounded-2xl shadow-sm hover:border-slate-400 hover:shadow transition">
      <span class="font-medium text-sm">{{ link.title }}</span>
      {% if link.badge != "" %}
        <span class="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 bg-slate-900 text-white rounded-full">{{ link.badge }}</span>
      {% endif %}
    </a>
  {% endfor %}
</section>

<!-- Bagian Produk Digital (E-Commerce) -->
<section id="section-shop" class="hidden space-y-4">
  <!-- Pencarian Real-Time & Filter Kategori -->
  <div class="space-y-3">
    <input type="text" id="search-input" oninput="filterProducts()" placeholder="Cari produk, template, atau e-book..."
           class="w-full min-h-[44px] px-4 py-2 bg-white border border-slate-200 rounded-2xl text-sm shadow-sm focus:outline-none focus:border-slate-400">

    <div class="flex flex-wrap gap-2" id="category-filters">
      <button onclick="setCategory('Semua', this)" class="cat-btn px-3.5 py-1.5 text-xs font-semibold rounded-full bg-slate-900 text-white transition">Semua</button>
      <button onclick="setCategory('Template', this)" class="cat-btn px-3.5 py-1.5 text-xs font-semibold rounded-full bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 transition">Template</button>
      <button onclick="setCategory('Media Interaktif', this)" class="cat-btn px-3.5 py-1.5 text-xs font-semibold rounded-full bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 transition">Media Interaktif</button>
      <button onclick="setCategory('E-Book', this)" class="cat-btn px-3.5 py-1.5 text-xs font-semibold rounded-full bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 transition">E-Book</button>
      <button onclick="setCategory('Gratis', this)" class="cat-btn px-3.5 py-1.5 text-xs font-semibold rounded-full bg-white border border-emerald-200 text-emerald-700 hover:bg-emerald-50 transition">Gratis</button>
    </div>
  </div>

  <!-- Grid Produk -->
  <div class="grid grid-cols-1 sm:grid-cols-2 gap-4" id="products-grid">
    {% for product in site.products %}
      <article class="product-card bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm flex flex-col"
               data-title="{{ product.title | downcase }}"
               data-category="{{ product.category }}"
               data-price="{{ product.price }}">
        <a href="{{ product.url | relative_url }}" class="relative block">
          <img src="{{ product.thumbnail }}" alt="{{ product.title }}" class="w-full h-36 object-cover">
          {% if product.badge %}
            <span class="absolute top-2 left-2 {% if product.price == 0 %}bg-emerald-600{% else %}bg-slate-900/90{% endif %} text-white text-[10px] font-bold px-2 py-0.5 rounded-full">{{ product.badge }}</span>
          {% endif %}
        </a>
        <div class="p-3.5 flex flex-col flex-1">
          <span class="text-[10px] font-semibold uppercase text-slate-400">{{ product.category }}</span>
          <a href="{{ product.url | relative_url }}" class="font-semibold text-sm mt-0.5 mb-2 hover:underline line-clamp-2">{{ product.title }}</a>
          <div class="mt-auto">
            <div class="flex items-baseline gap-2 mb-3">
              {% if product.price == 0 %}
                <span class="font-bold text-emerald-600">GRATIS</span>
              {% else %}
                <span class="font-bold text-slate-900">Rp {{ product.price | round }}</span>
                {% if product.original_price and product.original_price > 0 %}
                  <span class="text-xs text-slate-400 line-through">Rp {{ product.original_price }}</span>
                {% endif %}
              {% endif %}
            </div>
            <button onclick='addToCart({
              id: "{{ product.slug }}",
              title: {{ product.title | jsonify }},
              price: {{ product.price }},
              image: "{{ product.thumbnail }}"
            }){% if product.price == 0 %}; openCart();{% endif %}' class="w-full min-h-[40px] py-2 {% if product.price == 0 %}bg-emerald-600 hover:bg-emerald-700{% else %}bg-slate-900 hover:bg-slate-800{% endif %} text-white text-xs font-semibold rounded-xl transition">
              {% if product.price == 0 %}Unduh Gratis{% else %}+ Keranjang{% endif %}
            </button>
          </div>
        </div>
      </article>
    {% endfor %}
  </div>
  <p id="no-products-msg" class="hidden text-center text-sm text-slate-400 py-8">Produk yang Anda cari tidak ditemukan.</p>
</section>

import {
  fetchCollection,
  fetchProduct,
  fetchCart,
  cartCreate,
  cartLinesAdd,
  cartLinesUpdate,
  cartLinesRemove,
  formatPrice
} from './api.js';

/* ─── State ─────────────────────────────────────────── */
let currentCart = null;
const CART_KEY = 'ashfield_cart_id';

/* ─── Boot ───────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', async () => {
  initUI();
  await restoreCart();

  const page = document.body.dataset.page;
  if (document.getElementById('product-grid'))   await loadFeaturedCollection();
  if (document.getElementById('shop-grid'))       await loadCatalog();
  if (document.getElementById('product-container')) await loadProductDetail();
});

/* ─── Cart persistence ───────────────────────────────── */
async function restoreCart() {
  const savedId = localStorage.getItem(CART_KEY);
  if (!savedId) return;
  try {
    const fetched = await fetchCart(savedId);
    if (fetched) {
      currentCart = fetched;
    } else {
      localStorage.removeItem(CART_KEY);
    }
  } catch {
    localStorage.removeItem(CART_KEY);
  }
  updateCartUI();
}

/* ─── UI setup ───────────────────────────────────────── */
function initUI() {
  /* Mobile menu */
  const menuBtn  = document.getElementById('mobile-menu-btn');
  const mobileNav = document.getElementById('mobile-nav');
  const closeBtn = document.getElementById('mobile-close-btn');

  if (menuBtn) {
    menuBtn.addEventListener('click', () => {
      const open = mobileNav.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', String(open));
      mobileNav.setAttribute('aria-hidden', String(!open));
    });
  }
  if (closeBtn) {
    closeBtn.addEventListener('click', () => {
      mobileNav.classList.remove('open');
      menuBtn.setAttribute('aria-expanded', 'false');
      mobileNav.setAttribute('aria-hidden', 'true');
    });
  }

  /* Cart drawer */
  const cartToggle  = document.getElementById('cart-toggle');
  const cartDrawer  = document.getElementById('cart-drawer');
  const cartOverlay = document.getElementById('cart-drawer-overlay');
  const cartClose   = document.getElementById('cart-close');

  function openCart() {
    cartDrawer.style.transform = 'translateX(0)';
    cartOverlay.style.display  = 'block';
    cartDrawer.setAttribute('aria-hidden', 'false');
    cartOverlay.setAttribute('aria-hidden', 'false');
    cartClose.focus();
  }
  function closeCart() {
    cartDrawer.style.transform = 'translateX(100%)';
    cartOverlay.style.display  = 'none';
    cartDrawer.setAttribute('aria-hidden', 'true');
    cartOverlay.setAttribute('aria-hidden', 'true');
  }

  if (cartToggle) {
    cartToggle.addEventListener('click', openCart);
    cartClose.addEventListener('click', closeCart);
    cartOverlay.addEventListener('click', closeCart);
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && cartDrawer.style.transform === 'translateX(0px)') closeCart();
    });
  }

  /* Expose globals needed for inline handlers */
  window.openCart       = openCart;
  window.addToCart      = addToCart;
  window.updateCartItem = updateCartItem;
  window.removeCartItem = removeCartItem;
}

/* ─── Product card builder ───────────────────────────── */
function buildProductCard(product, isWide = false) {
  const images   = product.images.edges.map(e => e.node);
  const img1     = images[0]?.url || '';
  const img2     = images[1]?.url || img1;
  const img1Alt  = images[0]?.altText || product.title;
  const price    = product.priceRange.minVariantPrice;
  const variant  = product.variants.edges[0]?.node;
  const avail    = variant?.availableForSale;

  return `
    <article class="product-card${isWide ? ' product-card--wide' : ''}">
      <a href="product.html?handle=${product.handle}" class="product-card__link">
        <div class="product-card__image-wrap">
          <img src="${img1}" alt="${img1Alt}" loading="lazy" class="product-card__image product-card__image--primary">
          <img src="${img2}" alt="${product.title} — alternate view" loading="lazy" class="product-card__image product-card__image--alt">
          ${!avail ? '<div class="product-card__badge" aria-label="Sold out">SOLD OUT</div>' : ''}
          <div class="product-card__quick-add" aria-hidden="true">
            <button class="btn btn--clay btn--full"
              onclick="event.preventDefault();window.addToCart('${variant?.id}',this)"
              ${!avail ? 'disabled' : ''}
              tabindex="-1">
              ADD TO CART
            </button>
          </div>
        </div>
        <div class="product-card__info">
          <h3 class="product-card__name">${product.title}</h3>
          <div class="product-card__price">${formatPrice(price.amount, price.currencyCode)}</div>
        </div>
      </a>
    </article>`;
}

/* ─── Homepage: Featured collection ─────────────────── */
async function loadFeaturedCollection() {
  const grid = document.getElementById('product-grid');
  try {
    const col = await fetchCollection('latest-drop', 4);
    if (!col) return;
    const products = col.products.edges.map(e => e.node);
    grid.innerHTML = products.map((p, i) => buildProductCard(p, i === 0)).join('');
  } catch (err) {
    console.error(err);
    grid.innerHTML = '<p style="color:var(--c-stone);padding:2rem 0;">Unable to load products.</p>';
  }
}

/* ─── Catalog page ───────────────────────────────────── */
async function loadCatalog() {
  const grid    = document.getElementById('shop-grid');
  const countEl = document.getElementById('shop-count');
  const titleEl = document.getElementById('collection-title');
  const descEl  = document.getElementById('collection-desc');

  try {
    const col = await fetchCollection('latest-drop', 24);
    if (!col) {
      grid.innerHTML = '<p>Collection not found.</p>';
      return;
    }

    if (titleEl) titleEl.innerText = col.title.toUpperCase();
    if (descEl && col.description) descEl.innerText = col.description;

    const products = col.products.edges.map(e => e.node);
    if (countEl) countEl.innerText = `${products.length} product${products.length !== 1 ? 's' : ''}`;

    // Update page title
    document.title = `${col.title} | ASHFIELD`;

    grid.innerHTML = products.length
      ? products.map((p, i) => buildProductCard(p, false)).join('')
      : '<p style="color:var(--c-stone);padding:2rem 0;">No products found.</p>';
  } catch (err) {
    console.error(err);
    grid.innerHTML = '<p style="color:var(--c-stone);">Unable to load collection.</p>';
  }
}

/* ─── Product detail page ────────────────────────────── */
async function loadProductDetail() {
  const container = document.getElementById('product-container');
  const handle    = new URLSearchParams(window.location.search).get('handle');

  if (!handle) { window.location.href = 'index.html'; return; }

  try {
    const product = await fetchProduct(handle);
    if (!product) {
      container.innerHTML = '<h1>Product not found.</h1><a href="collections.html" class="btn btn--primary" style="margin-top:1.5rem;display:inline-block;">Back to Shop</a>';
      return;
    }

    /* SEO */
    document.title = `${product.seo?.title || product.title} | ASHFIELD`;
    document.querySelector('meta[name="description"]')?.setAttribute('content', product.seo?.description || '');
    const breadcrumb = document.getElementById('breadcrumb-title');
    if (breadcrumb) breadcrumb.innerText = product.title;

    /* JSON-LD */
    const ldScript = document.createElement('script');
    ldScript.type = 'application/ld+json';
    const firstVariant = product.variants.edges[0]?.node;
    ldScript.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: product.title,
      description: product.descriptionHtml?.replace(/<[^>]+>/g, '') || '',
      brand: { '@type': 'Brand', name: 'ASHFIELD' },
      offers: {
        '@type': 'Offer',
        priceCurrency: firstVariant?.price?.currencyCode || 'INR',
        price: firstVariant?.price?.amount || '0',
        availability: firstVariant?.availableForSale
          ? 'https://schema.org/InStock'
          : 'https://schema.org/OutOfStock'
      }
    });
    document.head.appendChild(ldScript);

    /* Data */
    const images   = product.images.edges.map(e => e.node);
    const variants = product.variants.edges.map(e => e.node);
    const isDefault = variants.length === 1 && variants[0].title === 'Default Title';
    let selectedVariant = variants.find(v => v.availableForSale) || variants[0];
    let qty = 1;

    /* Variant selector */
    const variantHTML = isDefault ? '' : `
      <fieldset style="border:none;padding:0;margin:1.5rem 0 0;">
        <legend style="font-size:0.75rem;font-weight:600;letter-spacing:0.1em;text-transform:uppercase;margin-bottom:0.75rem;display:block;">
          Size
        </legend>
        <div style="display:flex;flex-wrap:wrap;gap:0.5rem;" id="variant-selectors">
          ${variants.map(v => {
            const sel  = v.id === selectedVariant.id;
            const dis  = !v.availableForSale;
            return `
              <button type="button" class="variant-btn${sel ? ' selected' : ''}" data-id="${v.id}"
                aria-pressed="${sel}"
                aria-label="${v.title}${dis ? ' (unavailable)' : ''}"
                ${dis ? 'disabled' : ''}
                style="min-width:3.25rem;min-height:3rem;padding:0.75rem 1rem;border:1px solid ${sel?'#1A1817':'#b9b5ae'};background:${sel?'#1A1817':'#f7f4ee'};color:${sel?'#F4F1EC':'#1A1817'};font-size:0.75rem;font-weight:600;letter-spacing:0.06em;text-transform:uppercase;transition:all 0.15s ease;cursor:${dis?'not-allowed':'pointer'};opacity:${dis?'0.38':'1'};text-decoration:${dis?'line-through':'none'};">
                ${v.title}
              </button>`;
          }).join('')}
        </div>
      </fieldset>`;

    /* Quantity */
    const qtyHTML = `
      <div style="margin-top:1.5rem;">
        <div style="font-size:0.75rem;font-weight:600;letter-spacing:0.1em;text-transform:uppercase;margin-bottom:0.75rem;">Quantity</div>
        <div style="display:inline-flex;align-items:stretch;border:1px solid #b9b5ae;" role="group" aria-label="Quantity selector">
          <button type="button" id="qty-minus" aria-label="Decrease quantity" style="width:3rem;font-size:1.25rem;line-height:1;color:var(--c-ink);">&minus;</button>
          <span id="qty-val" style="width:3rem;display:flex;align-items:center;justify-content:center;font-size:0.875rem;font-weight:600;border-left:1px solid #b9b5ae;border-right:1px solid #b9b5ae;" aria-live="polite">1</span>
          <button type="button" id="qty-plus" aria-label="Increase quantity" style="width:3rem;font-size:1.25rem;line-height:1;color:var(--c-ink);">&#43;</button>
        </div>
      </div>`;

    /* Accordions */
    function accordion(label, content, open = false) {
      return `
        <div class="accordion__item">
          <button class="accordion__trigger" aria-expanded="${open}" type="button"
            onclick="const p=this.nextElementSibling;const o=p.classList.toggle('open');this.setAttribute('aria-expanded',o);">
            <span>${label}</span><span class="accordion__icon" aria-hidden="true">+</span>
          </button>
          <div class="accordion__panel${open?' open':''}">
            <div class="accordion__panel-inner">${content}</div>
          </div>
        </div>`;
    }

    const descContent = product.descriptionHtml || '<em style="color:var(--c-stone);">No description provided.</em>';

    const accordionsHTML = `
      <div class="accordion" style="margin-top:2.5rem;border-top:1px solid var(--c-stone);">
        ${accordion('Details', descContent, true)}
        ${accordion('Fit & Sizing', '<p style="color:var(--c-stone);">Cut true to size for a relaxed, modern silhouette. Model is 6\'1" and wears a Medium. If between sizes, size up.</p><p style="color:var(--c-stone);margin-top:0.5rem;font-size:0.8125rem;"><em>MERCHANT: Update with precise fit notes for this garment.</em></p>')}
        ${accordion('Fabric & Care', '<p style="color:var(--c-stone);">Premium construction. Wash cold with like colors, lay flat to dry. Do not bleach or tumble dry.</p><p style="color:var(--c-stone);margin-top:0.5rem;font-size:0.8125rem;"><em>MERCHANT: Replace with actual fabric composition from product labels.</em></p>')}
        ${accordion('Shipping & Returns', '<p style="color:var(--c-stone);">Complimentary standard shipping on all domestic orders. Returns accepted within 14 days of delivery in unworn, original condition.</p><p style="color:var(--c-stone);margin-top:0.5rem;"><a href="returns.html" style="color:var(--c-ink);text-decoration:underline;text-underline-offset:3px;">View full returns policy</a></p>')}
      </div>`;

    /* Gallery */
    const galleryHTML = `
      <div class="product-gallery">
        <div class="product-gallery__main">
          <img id="main-image"
            src="${images[0]?.url || ''}"
            alt="${images[0]?.altText || product.title}"
            style="width:100%;display:block;aspect-ratio:2/3;object-fit:cover;background:#f7f4ee;">
        </div>
        ${images.length > 1 ? `
        <div class="product-gallery__thumbs" role="list">
          ${images.map((img, i) => `
            <button class="product-gallery__thumb${i===0?' active':''}" role="listitem"
              aria-label="View image ${i+1}"
              onclick="
                document.getElementById('main-image').src='${img.url}';
                document.getElementById('main-image').alt='${img.altText || product.title}';
                document.querySelectorAll('.product-gallery__thumb').forEach(t=>t.classList.remove('active'));
                this.classList.add('active');">
              <img src="${img.url}" alt="${img.altText || product.title + ' thumbnail'}" loading="lazy">
            </button>`).join('')}
        </div>` : ''}
      </div>`;

    /* Render */
    const price = selectedVariant.price;
    container.innerHTML = `
      <div class="product-detail">
        ${galleryHTML}
        <div class="product-info">
          <div class="product-info__eyebrow">ESSENTIALS</div>
          <h1 class="product-info__title">${product.title}</h1>
          <div class="product-info__price" id="display-price">${formatPrice(price.amount, price.currencyCode)}</div>
          <hr class="product-info__divider">
          ${variantHTML}
          ${qtyHTML}
          <div style="margin-top:2rem;display:flex;flex-direction:column;gap:0.75rem;">
            <button id="add-to-cart-btn" class="btn btn--primary btn--full" style="padding:1.25rem;font-size:0.8125rem;letter-spacing:0.12em;" ${!selectedVariant.availableForSale?'disabled':''}>
              ${selectedVariant.availableForSale ? 'ADD TO CART' : 'SOLD OUT'}
            </button>
            <button id="buy-now-btn" class="btn btn--clay btn--full" style="padding:1.25rem;font-size:0.8125rem;letter-spacing:0.12em;" ${!selectedVariant.availableForSale?'disabled':''}>
              BUY IT NOW
            </button>
          </div>
          ${accordionsHTML}
        </div>
      </div>`;

    /* Variant interactions */
    container.querySelectorAll('.variant-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.id;
        const v  = variants.find(v => v.id === id);
        if (!v || !v.availableForSale) return;
        selectedVariant = v;

        container.querySelectorAll('.variant-btn').forEach(b => {
          const active = b.dataset.id === id;
          b.classList.toggle('selected', active);
          b.setAttribute('aria-pressed', String(active));
          b.style.background = active ? '#1A1817' : '#f7f4ee';
          b.style.color      = active ? '#F4F1EC' : '#1A1817';
          b.style.border     = active ? '1px solid #1A1817' : '1px solid #b9b5ae';
        });

        document.getElementById('display-price').innerText = formatPrice(v.price.amount, v.price.currencyCode);
        const atc = document.getElementById('add-to-cart-btn');
        atc.disabled = false;
        atc.innerText = 'ADD TO CART';
        document.getElementById('buy-now-btn').disabled = false;
      });
    });

    /* Qty interactions */
    const qtyMinus = document.getElementById('qty-minus');
    const qtyPlus  = document.getElementById('qty-plus');
    const qtyVal   = document.getElementById('qty-val');
    qtyMinus.addEventListener('click', () => { if (qty > 1) { qty--; qtyVal.innerText = qty; } });
    qtyPlus.addEventListener('click',  () => { qty++; qtyVal.innerText = qty; });

    /* Add to cart */
    document.getElementById('add-to-cart-btn').addEventListener('click', async () => {
      const btn = document.getElementById('add-to-cart-btn');
      const orig = btn.innerText;
      btn.innerText = 'ADDING...';
      btn.disabled = true;
      await addToCart(selectedVariant.id, null, qty);
      btn.innerText = orig;
      btn.disabled = false;
    });

    /* Buy now */
    document.getElementById('buy-now-btn').addEventListener('click', async () => {
      const btn = document.getElementById('buy-now-btn');
      btn.innerText = 'PLEASE WAIT...';
      btn.disabled = true;
      try {
        const data = await cartCreate([{ merchandiseId: selectedVariant.id, quantity: qty }]);
        window.location.href = data.cart.checkoutUrl;
      } catch {
        btn.innerText = 'BUY IT NOW';
        btn.disabled = false;
      }
    });

  } catch (err) {
    console.error(err);
    container.innerHTML = '<p style="color:var(--c-stone);">Unable to load product. <a href="collections.html">Return to shop</a></p>';
  }
}

/* ─── Add to cart ────────────────────────────────────── */
async function addToCart(variantId, btnEl = null, quantity = 1) {
  try {
    const lines = [{ merchandiseId: variantId, quantity }];
    if (!currentCart) {
      const result = await cartCreate(lines);
      currentCart = result.cart;
      localStorage.setItem(CART_KEY, currentCart.id);
    } else {
      const result = await cartLinesAdd(currentCart.id, lines);
      currentCart = result.cart;
    }
    updateCartUI();
    window.openCart();
  } catch (err) {
    console.error(err);
  }
  if (btnEl) { btnEl.innerText = 'ADD TO CART'; btnEl.disabled = false; }
}

/* ─── Update cart item quantity ──────────────────────── */
async function updateCartItem(lineId, quantity) {
  if (!currentCart) return;
  if (quantity < 1) {
    await removeCartItem(lineId);
    return;
  }
  try {
    const result = await cartLinesUpdate(currentCart.id, [{ id: lineId, quantity }]);
    currentCart = result.cart;
    updateCartUI();
  } catch (err) { console.error(err); }
}

/* ─── Remove cart item ───────────────────────────────── */
async function removeCartItem(lineId) {
  if (!currentCart) return;
  try {
    const result = await cartLinesRemove(currentCart.id, [lineId]);
    currentCart = result.cart;
    updateCartUI();
  } catch (err) { console.error(err); }
}

/* ─── Cart UI renderer ───────────────────────────────── */
function updateCartUI() {
  const countEl    = document.getElementById('cart-count');
  const itemsEl    = document.getElementById('cart-items');
  const subtotalEl = document.getElementById('cart-subtotal');
  const checkoutEl = document.getElementById('checkout-btn');
  const emptyEl    = document.getElementById('cart-empty-msg');

  if (!currentCart) {
    if (countEl) { countEl.innerText = '0'; countEl.classList.remove('visible'); }
    return;
  }

  const qty = currentCart.totalQuantity;
  if (countEl) {
    countEl.innerText = qty;
    countEl.classList.toggle('visible', qty > 0);
  }

  const lines = currentCart.lines.edges.map(e => e.node);

  if (lines.length === 0) {
    if (emptyEl) { emptyEl.style.display = 'block'; }
    if (itemsEl) { itemsEl.innerHTML = ''; itemsEl.appendChild(emptyEl); }
    if (checkoutEl) { checkoutEl.style.opacity = '0.5'; checkoutEl.style.pointerEvents = 'none'; checkoutEl.href = '#'; }
    if (subtotalEl) subtotalEl.innerText = '₹0';
    return;
  }

  if (emptyEl) emptyEl.style.display = 'none';

  if (itemsEl) {
    itemsEl.innerHTML = lines.map(line => {
      const product  = line.merchandise.product;
      const img      = product.images.edges[0]?.node;
      const lineAmt  = line.cost.totalAmount;
      const varTitle = line.merchandise.title !== 'Default Title' ? line.merchandise.title : '';
      return `
        <div style="display:flex;gap:1rem;padding-bottom:1.5rem;border-bottom:1px solid #e9e6df;">
          <a href="product.html?handle=${product.handle}" style="flex-shrink:0;">
            <img src="${img?.url||''}" alt="${img?.altText||product.title}" style="width:80px;height:100px;object-fit:cover;background:#f7f4ee;display:block;">
          </a>
          <div style="flex:1;display:flex;flex-direction:column;gap:0.5rem;min-width:0;">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:0.5rem;">
              <a href="product.html?handle=${product.handle}" style="font-size:0.75rem;font-weight:600;text-transform:uppercase;color:var(--c-ink);text-decoration:none;flex:1;">${product.title}</a>
              <button type="button" onclick="window.removeCartItem('${line.id}')" aria-label="Remove ${product.title}" style="flex-shrink:0;color:var(--c-stone);font-size:1.1rem;line-height:1;">&times;</button>
            </div>
            ${varTitle ? `<div style="font-size:0.75rem;color:var(--c-stone);">${varTitle}</div>` : ''}
            <div style="display:flex;justify-content:space-between;align-items:center;margin-top:auto;">
              <div style="display:inline-flex;align-items:stretch;border:1px solid #b9b5ae;" role="group">
                <button type="button" onclick="window.updateCartItem('${line.id}',${line.quantity-1})" aria-label="Decrease" style="width:2.25rem;font-size:1rem;">&minus;</button>
                <span style="width:2.25rem;display:flex;align-items:center;justify-content:center;font-size:0.75rem;font-weight:600;border-left:1px solid #b9b5ae;border-right:1px solid #b9b5ae;">${line.quantity}</span>
                <button type="button" onclick="window.updateCartItem('${line.id}',${line.quantity+1})" aria-label="Increase" style="width:2.25rem;font-size:1rem;">&#43;</button>
              </div>
              <span style="font-size:0.875rem;font-weight:600;">${formatPrice(lineAmt.amount, lineAmt.currencyCode)}</span>
            </div>
          </div>
        </div>`;
    }).join('');
  }

  if (checkoutEl) {
    checkoutEl.style.opacity      = '1';
    checkoutEl.style.pointerEvents = 'auto';
    checkoutEl.href               = currentCart.checkoutUrl;
  }

  if (subtotalEl && currentCart.cost?.subtotalAmount) {
    const sub = currentCart.cost.subtotalAmount;
    subtotalEl.innerText = formatPrice(sub.amount, sub.currencyCode);
  }
}

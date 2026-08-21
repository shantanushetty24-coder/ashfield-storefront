import { fetchProducts, fetchProduct, cartCreate, cartLinesAdd, formatPrice } from './api.js';

let currentCart = null;

document.addEventListener('DOMContentLoaded', async () => {
  initUI();
  
  if (document.getElementById('product-grid')) {
    await loadProducts(); // Homepage
  }
  
  if (document.getElementById('shop-grid')) {
    await loadShop(); // Collections page
  }
  
  if (document.getElementById('product-container')) {
    await loadProductDetail(); // Product details
  }
});

function initUI() {
  const mobileMenuBtn = document.getElementById('mobile-menu-btn');
  const mobileNav = document.getElementById('mobile-nav');
  const mobileCloseBtn = document.getElementById('mobile-close-btn');

  if(mobileMenuBtn) {
    mobileMenuBtn.addEventListener('click', () => mobileNav.classList.add('open'));
    mobileCloseBtn.addEventListener('click', () => mobileNav.classList.remove('open'));
  }

  const cartToggle = document.getElementById('cart-toggle');
  const cartDrawer = document.getElementById('cart-drawer');
  const cartOverlay = document.getElementById('cart-drawer-overlay');
  const cartClose = document.getElementById('cart-close');

  function openCart() {
    cartDrawer.style.transform = 'translateX(0)';
    cartOverlay.style.display = 'block';
  }
  function closeCart() {
    cartDrawer.style.transform = 'translateX(100%)';
    cartOverlay.style.display = 'none';
  }

  if(cartToggle) {
    cartToggle.addEventListener('click', openCart);
    cartClose.addEventListener('click', closeCart);
    cartOverlay.addEventListener('click', closeCart);
  }
  
  window.openCart = openCart;
  window.addToCart = addToCart;

  // Mobile filters toggle
  const filterBtn = document.createElement('button');
  filterBtn.className = 'btn btn--outline';
  filterBtn.style.marginBottom = '1rem';
  filterBtn.style.display = 'none'; // Only show on mobile via CSS if needed, or JS
  filterBtn.innerText = 'Filters';
  filterBtn.onclick = () => document.getElementById('shop-filters')?.classList.toggle('mobile-open');
  
  const sortBar = document.querySelector('.sort-bar');
  if(sortBar && window.innerWidth < 900) {
    sortBar.parentNode.insertBefore(filterBtn, sortBar);
    filterBtn.style.display = 'inline-flex';
  }
}

function createProductCardHTML(product, isWide = false) {
  const img1 = product.images.edges[0]?.node?.url || '';
  const img2 = product.images.edges[1]?.node?.url || img1;
  const price = product.priceRange.minVariantPrice;
  const firstVariant = product.variants.edges[0]?.node;

  return `
    <div class="product-card ${isWide ? 'product-card--wide' : ''}">
      <a href="product.html?handle=${product.handle}" style="display:block;">
        <div class="product-card__image-wrap">
          <img src="${img1}" alt="${product.title}" class="product-card__image product-card__image--primary">
          <img src="${img2}" alt="${product.title} alt" class="product-card__image product-card__image--alt">
          ${firstVariant?.availableForSale ? '' : '<div class="product-card__badge" style="background:#131211;">SOLD OUT</div>'}
          
          <div class="product-card__quick-add">
            <button class="btn btn--clay btn--full" onclick="event.preventDefault(); window.addToCart('${firstVariant?.id}', this)" ${!firstVariant?.availableForSale ? 'disabled' : ''}>
              ${firstVariant?.availableForSale ? 'ADD TO CART' : 'SOLD OUT'}
            </button>
          </div>
        </div>
        <div class="product-card__info">
          <h3 class="product-card__name">${product.title}</h3>
          <div class="product-card__price">${formatPrice(price.amount, price.currencyCode)}</div>
        </div>
      </a>
    </div>
  `;
}

async function loadProducts() {
  const grid = document.getElementById('product-grid');
  try {
    const productsData = await fetchProducts(4);
    const products = productsData.edges.map(e => e.node);
    grid.innerHTML = ''; 
    products.forEach((product, index) => {
      grid.innerHTML += createProductCardHTML(product, index === 0);
    });
  } catch (error) {
    console.error('Error loading products:', error);
  }
}

async function loadShop() {
  const grid = document.getElementById('shop-grid');
  const countEl = document.getElementById('shop-count');
  try {
    const productsData = await fetchProducts(20);
    const products = productsData.edges.map(e => e.node);
    grid.innerHTML = ''; 
    countEl.innerText = `${products.length} Products`;
    products.forEach((product, index) => {
      // Create some visual rhythm in the grid
      const isWide = index === 2 || index === 7;
      grid.innerHTML += createProductCardHTML(product, isWide);
    });
  } catch (error) {
    console.error('Error loading shop:', error);
    grid.innerHTML = '<p>Error loading products.</p>';
  }
}

async function loadProductDetail() {
  const container = document.getElementById('product-container');
  const urlParams = new URLSearchParams(window.location.search);
  const handle = urlParams.get('handle');
  
  if (!handle) {
    window.location.href = 'index.html';
    return;
  }

  try {
    const product = await fetchProduct(handle);
    if(!product) {
      container.innerHTML = '<p>Product not found.</p>';
      return;
    }

    const price = product.priceRange.minVariantPrice;
    const images = product.images.edges.map(e => e.node.url);
    const variants = product.variants.edges.map(e => e.node);
    
    let selectedVariant = variants.find(v => v.availableForSale) || variants[0];

    let variantSelectorHtml = '';
    if (variants.length > 1) {
      variantSelectorHtml = `
        <div style="margin-top: 1rem;">
          <label style="font-size:0.75rem; font-weight:600; letter-spacing:0.08em; text-transform:uppercase; margin-bottom:0.5rem; display:block;">Select Size</label>
          <div style="display:flex; flex-wrap:wrap; gap:0.5rem;" id="variant-selectors">
            ${variants.map(v => {
              const isSelected = v.id === selectedVariant.id;
              const disabled = !v.availableForSale;
              const bg = isSelected ? '#1A1817' : '#f7f4ee';
              const color = isSelected ? '#F4F1EC' : '#1A1817';
              const border = isSelected ? '#1A1817' : '#b9b5ae';
              const opacity = disabled ? '0.42' : '1';
              const textDec = disabled ? 'line-through' : 'none';
              
              return `
                <button type="button" class="variant-btn" data-id="${v.id}" 
                  style="min-width:3rem; min-height:2.75rem; padding:0.75rem 1rem; border:1px solid ${border}; background:${bg}; color:${color}; font-size:0.6875rem; font-weight:600; letter-spacing:0.06em; text-transform:uppercase; opacity:${opacity}; text-decoration:${textDec}; cursor:${disabled ? 'not-allowed' : 'pointer'};">
                  ${v.title}
                </button>
              `;
            }).join('')}
          </div>
        </div>
      `;
    }

    const accordionsHtml = `
      <div class="accordion" style="margin-top: 2rem;">
        <div class="accordion__item">
          <button class="accordion__trigger" onclick="this.nextElementSibling.classList.toggle('open'); this.setAttribute('aria-expanded', this.getAttribute('aria-expanded') === 'true' ? 'false' : 'true');">
            <span>Details</span>
            <span class="accordion__icon">+</span>
          </button>
          <div class="accordion__panel"><div class="accordion__panel-inner">${product.descriptionHtml || 'Essential wardrobe piece crafted with care.'}</div></div>
        </div>
        <div class="accordion__item">
          <button class="accordion__trigger" onclick="this.nextElementSibling.classList.toggle('open'); this.setAttribute('aria-expanded', this.getAttribute('aria-expanded') === 'true' ? 'false' : 'true');">
            <span>Fit & Sizing</span>
            <span class="accordion__icon">+</span>
          </button>
          <div class="accordion__panel"><div class="accordion__panel-inner">Cut true to size for a relaxed, modern silhouette. We recommend taking your normal size. Model is 6'1" and wears a Medium.</div></div>
        </div>
        <div class="accordion__item">
          <button class="accordion__trigger" onclick="this.nextElementSibling.classList.toggle('open'); this.setAttribute('aria-expanded', this.getAttribute('aria-expanded') === 'true' ? 'false' : 'true');">
            <span>Fabric & Care</span>
            <span class="accordion__icon">+</span>
          </button>
          <div class="accordion__panel"><div class="accordion__panel-inner">Premium construction. Wash cold with like colors, lay flat to dry. Do not bleach.</div></div>
        </div>
        <div class="accordion__item">
          <button class="accordion__trigger" onclick="this.nextElementSibling.classList.toggle('open'); this.setAttribute('aria-expanded', this.getAttribute('aria-expanded') === 'true' ? 'false' : 'true');">
            <span>Shipping & Returns</span>
            <span class="accordion__icon">+</span>
          </button>
          <div class="accordion__panel"><div class="accordion__panel-inner">Complimentary standard shipping on all domestic orders. Returns accepted within 14 days of delivery in unworn condition.</div></div>
        </div>
      </div>
    `;

    container.innerHTML = `
      <div class="product-detail">
        <div class="product-gallery">
          ${images.length > 0 ? `<div class="product-gallery__main"><img id="main-image" src="${images[0]}" alt="${product.title}"></div>` : ''}
          <div class="product-gallery__thumbs">
            ${images.map((img, i) => `<div class="product-gallery__thumb ${i===0?'active':''}" onclick="document.getElementById('main-image').src='${img}'; document.querySelectorAll('.product-gallery__thumb').forEach(t=>t.classList.remove('active')); this.classList.add('active');"><img src="${img}" alt="Thumbnail"></div>`).join('')}
          </div>
        </div>
        
        <div class="product-info">
          <div>
            <div class="product-info__eyebrow">ESSENTIALS</div>
            <h1 class="product-info__title">${product.title}</h1>
            <div class="product-info__price">${formatPrice(price.amount, price.currencyCode)}</div>
          </div>
          <hr class="product-info__divider">
          ${variantSelectorHtml}
          <div class="product-info__actions" style="margin-top:1.5rem;">
            <button id="add-to-cart-btn" class="btn btn--primary btn--full" ${!selectedVariant.availableForSale ? 'disabled' : ''}>
              ${selectedVariant.availableForSale ? 'ADD TO CART' : 'SOLD OUT'}
            </button>
          </div>
          ${accordionsHtml}
        </div>
      </div>
    `;

    const variantBtns = container.querySelectorAll('.variant-btn');
    const addToCartBtn = document.getElementById('add-to-cart-btn');
    
    variantBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        const variant = variants.find(v => v.id === id);
        if (!variant.availableForSale) return;
        selectedVariant = variant;
        variantBtns.forEach(b => {
          b.style.background = '#f7f4ee'; b.style.color = '#1A1817'; b.style.border = '1px solid #b9b5ae';
        });
        btn.style.background = '#1A1817'; btn.style.color = '#F4F1EC'; btn.style.border = '1px solid #1A1817';
        addToCartBtn.disabled = false;
        addToCartBtn.innerText = 'ADD TO CART';
      });
    });

    if (addToCartBtn) {
      addToCartBtn.addEventListener('click', async () => {
        const origText = addToCartBtn.innerText;
        addToCartBtn.innerText = 'ADDING...';
        addToCartBtn.disabled = true;
        await addToCart(selectedVariant.id);
        addToCartBtn.innerText = origText;
        addToCartBtn.disabled = false;
      });
    }

  } catch (error) {
    console.error('Error loading product detail:', error);
    container.innerHTML = '<p>Error loading product details.</p>';
  }
}

async function addToCart(variantId, btnElement = null) {
  try {
    const lines = [{ merchandiseId: variantId, quantity: 1 }];
    if (!currentCart) {
      const data = await cartCreate(lines);
      currentCart = data.cart;
    } else {
      const data = await cartLinesAdd(currentCart.id, lines);
      currentCart = data.cart;
    }
    updateCartUI();
    window.openCart();
    if(btnElement) { btnElement.innerText = 'ADD TO CART'; btnElement.disabled = false; }
  } catch (error) {
    console.error('Error adding to cart:', error);
    if(btnElement) { btnElement.innerText = 'ADD TO CART'; btnElement.disabled = false; }
  }
}

function updateCartUI() {
  if (!currentCart) return;
  const countEl = document.getElementById('cart-count');
  const itemsContainer = document.getElementById('cart-items');
  const subtotalEl = document.getElementById('cart-subtotal');
  const checkoutBtn = document.getElementById('checkout-btn');
  const emptyMsg = document.getElementById('cart-empty-msg');

  const totalQty = currentCart.totalQuantity;
  if(countEl) {
    countEl.innerText = totalQty;
    if (totalQty > 0) countEl.classList.add('visible');
    else countEl.classList.remove('visible');
  }

  const lines = currentCart.lines.edges.map(e => e.node);
  if (lines.length > 0) {
    if(emptyMsg) emptyMsg.style.display = 'none';
    if(itemsContainer) {
      itemsContainer.innerHTML = lines.map(line => {
        const p = line.merchandise.product;
        const img = p.images.edges[0]?.node?.url || '';
        const price = line.cost.totalAmount;
        return `
          <div style="display:flex; gap:1rem;">
            <img src="${img}" alt="${p.title}" style="width:80px; height:100px; object-fit:cover; background:var(--c-white);">
            <div style="flex:1; display:flex; flex-direction:column; justify-content:space-between;">
              <div>
                <div style="font-size:0.75rem; font-weight:600; text-transform:uppercase; margin-bottom:0.25rem;">${p.title}</div>
                <div style="font-size:0.75rem; color:var(--c-stone);">${line.merchandise.title !== 'Default Title' ? line.merchandise.title : ''}</div>
              </div>
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <div style="font-size:0.75rem; color:var(--c-stone);">Qty: ${line.quantity}</div>
                <div style="font-size:0.875rem; font-weight:600;">${formatPrice(price.amount, price.currencyCode)}</div>
              </div>
            </div>
          </div>
        `;
      }).join('');
    }
    
    if(checkoutBtn) {
      checkoutBtn.style.opacity = '1';
      checkoutBtn.style.pointerEvents = 'auto';
      checkoutBtn.href = currentCart.checkoutUrl;
    }
  } else {
    if(itemsContainer && emptyMsg) {
      itemsContainer.innerHTML = '';
      itemsContainer.appendChild(emptyMsg);
      emptyMsg.style.display = 'block';
    }
    if(checkoutBtn) {
      checkoutBtn.style.opacity = '0.5';
      checkoutBtn.style.pointerEvents = 'none';
      checkoutBtn.href = '#';
    }
  }
  if (currentCart.cost && currentCart.cost.subtotalAmount && subtotalEl) {
    subtotalEl.innerText = formatPrice(currentCart.cost.subtotalAmount.amount, currentCart.cost.subtotalAmount.currencyCode);
  }
}

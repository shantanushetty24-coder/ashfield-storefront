import { fetchProducts, cartCreate, cartLinesAdd, formatPrice } from './api.js';

let currentCart = null;

document.addEventListener('DOMContentLoaded', async () => {
  initUI();
  await loadProducts();
});

function initUI() {
  // Mobile Menu
  const mobileMenuBtn = document.getElementById('mobile-menu-btn');
  const mobileNav = document.getElementById('mobile-nav');
  const mobileCloseBtn = document.getElementById('mobile-close-btn');

  mobileMenuBtn.addEventListener('click', () => {
    mobileNav.classList.add('open');
  });
  mobileCloseBtn.addEventListener('click', () => {
    mobileNav.classList.remove('open');
  });

  // Cart Drawer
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

  cartToggle.addEventListener('click', openCart);
  cartClose.addEventListener('click', closeCart);
  cartOverlay.addEventListener('click', closeCart);
  
  // Expose openCart for external use if needed
  window.openCart = openCart;
}

async function loadProducts() {
  const grid = document.getElementById('product-grid');
  try {
    const productsData = await fetchProducts(4); // Fetch first 4
    const products = productsData.edges.map(e => e.node);
    
    grid.innerHTML = ''; // clear skeletons

    products.forEach((product, index) => {
      // Determine if it should be wide based on editorial layout
      const isWide = index === 0; // First item is wide for asymmetry
      const img1 = product.images.edges[0]?.node?.url || '';
      const img2 = product.images.edges[1]?.node?.url || img1;
      const price = product.priceRange.minVariantPrice;
      const firstVariant = product.variants.edges[0]?.node;

      const card = document.createElement('div');
      card.className = `product-card ${isWide ? 'product-card--wide' : ''}`;
      card.innerHTML = `
        <div class="product-card__image-wrap">
          <img src="${img1}" alt="${product.title}" class="product-card__image product-card__image--primary">
          <img src="${img2}" alt="${product.title} alt" class="product-card__image product-card__image--alt">
          ${firstVariant?.availableForSale ? '' : '<div class="product-card__badge" style="background:#131211;">SOLD OUT</div>'}
          
          <div class="product-card__quick-add">
            <button class="btn btn--clay btn--full" data-variant-id="${firstVariant?.id}" ${!firstVariant?.availableForSale ? 'disabled' : ''}>
              ${firstVariant?.availableForSale ? 'ADD TO CART' : 'SOLD OUT'}
            </button>
          </div>
        </div>
        <div class="product-card__info">
          <h3 class="product-card__name">${product.title}</h3>
          <div class="product-card__price">${formatPrice(price.amount, price.currencyCode)}</div>
        </div>
      `;

      // Add to cart event
      const addBtn = card.querySelector('.product-card__quick-add button');
      if (addBtn && firstVariant?.availableForSale) {
        addBtn.addEventListener('click', async (e) => {
          e.preventDefault();
          const origText = addBtn.innerText;
          addBtn.innerText = 'ADDING...';
          addBtn.disabled = true;
          await addToCart(firstVariant.id);
          addBtn.innerText = origText;
          addBtn.disabled = false;
        });
      }

      grid.appendChild(card);
    });

  } catch (error) {
    console.error('Error loading products:', error);
    grid.innerHTML = '<p>Error loading products. Please try again later.</p>';
  }
}

async function addToCart(variantId) {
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
  } catch (error) {
    console.error('Error adding to cart:', error);
    alert('Could not add item to cart.');
  }
}

function updateCartUI() {
  if (!currentCart) return;

  const countEl = document.getElementById('cart-count');
  const itemsContainer = document.getElementById('cart-items');
  const subtotalEl = document.getElementById('cart-subtotal');
  const checkoutBtn = document.getElementById('checkout-btn');
  const emptyMsg = document.getElementById('cart-empty-msg');

  // Update count
  const totalQty = currentCart.totalQuantity;
  countEl.innerText = totalQty;
  if (totalQty > 0) {
    countEl.classList.add('visible');
  } else {
    countEl.classList.remove('visible');
  }

  // Update Items
  const lines = currentCart.lines.edges.map(e => e.node);
  if (lines.length > 0) {
    emptyMsg.style.display = 'none';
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
    
    // Enable checkout
    checkoutBtn.style.opacity = '1';
    checkoutBtn.style.pointerEvents = 'auto';
    checkoutBtn.href = currentCart.checkoutUrl;
    
  } else {
    itemsContainer.innerHTML = '';
    itemsContainer.appendChild(emptyMsg);
    emptyMsg.style.display = 'block';
    
    // Disable checkout
    checkoutBtn.style.opacity = '0.5';
    checkoutBtn.style.pointerEvents = 'none';
    checkoutBtn.href = '#';
  }

  // Update Subtotal
  if (currentCart.cost && currentCart.cost.subtotalAmount) {
    subtotalEl.innerText = formatPrice(currentCart.cost.subtotalAmount.amount, currentCart.cost.subtotalAmount.currencyCode);
  }
}

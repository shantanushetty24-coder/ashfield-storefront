/* ============================================================
   ASHFIELD — Shopify Storefront API Client
   Domain:  ashfield-sdtkgk2b.myshopify.com
   Token:   db0af6d0d1914551c0933c9cfeef76e7
   ============================================================ */

const SHOPIFY_DOMAIN   = 'ashfield-sdtkgk2b.myshopify.com';
const STOREFRONT_TOKEN = 'db0af6d0d1914551c0933c9cfeef76e7';
const API_URL          = `https://${SHOPIFY_DOMAIN}/api/2024-01/graphql.json`;

async function storefrontFetch(query, variables = {}) {
  const res = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Shopify-Storefront-Access-Token': STOREFRONT_TOKEN,
    },
    body: JSON.stringify({ query, variables }),
  });
  if (!res.ok) throw new Error(`Storefront API error: ${res.status}`);
  const json = await res.json();
  if (json.errors) throw new Error(json.errors[0].message);
  return json.data;
}

/* ---------- Queries ---------- */
const PRODUCTS_QUERY = `
  query Products($first: Int!, $after: String) {
    products(first: $first, after: $after) {
      pageInfo { hasNextPage endCursor }
      edges {
        node {
          id handle title descriptionHtml tags productType
          priceRange {
            minVariantPrice { amount currencyCode }
            maxVariantPrice { amount currencyCode }
          }
          images(first: 6) {
            edges { node { url altText width height } }
          }
          variants(first: 20) {
            edges {
              node {
                id title sku availableForSale
                price { amount currencyCode }
                selectedOptions { name value }
              }
            }
          }
        }
      }
    }
  }
`;

const COLLECTION_QUERY = `
  query Collection($handle: String!, $first: Int!) {
    collection(handle: $handle) {
      id title handle description
      image { url altText }
      products(first: $first) {
        pageInfo { hasNextPage endCursor }
        edges {
          node {
            id handle title descriptionHtml tags productType
            priceRange { minVariantPrice { amount currencyCode } }
            images(first: 6) { edges { node { url altText } } }
            variants(first: 20) {
              edges {
                node {
                  id title sku availableForSale
                  price { amount currencyCode }
                  selectedOptions { name value }
                }
              }
            }
          }
        }
      }
    }
  }
`;

const PRODUCT_QUERY = `
  query Product($handle: String!) {
    product(handle: $handle) {
      id handle title descriptionHtml tags productType
      priceRange { minVariantPrice { amount currencyCode } }
      images(first: 10) { edges { node { url altText } } }
      variants(first: 30) {
        edges {
          node {
            id title sku availableForSale
            price { amount currencyCode }
            selectedOptions { name value }
          }
        }
      }
      options { name values }
    }
  }
`;

const COLLECTIONS_QUERY = `
  query Collections {
    collections(first: 20) {
      edges {
        node {
          id title handle description
          image { url altText }
          products(first: 4) {
            edges {
              node {
                handle title
                priceRange { minVariantPrice { amount currencyCode } }
                images(first: 1) { edges { node { url altText } } }
              }
            }
          }
        }
      }
    }
  }
`;

const CART_CREATE = `
  mutation CartCreate($lines: [CartLineInput!]) {
    cartCreate(input: { lines: $lines }) {
      cart {
        id checkoutUrl totalQuantity
        cost { totalAmount { amount currencyCode } subtotalAmount { amount currencyCode } }
        lines(first: 50) {
          edges {
            node {
              id quantity
              cost { totalAmount { amount currencyCode } }
              merchandise {
                ... on ProductVariant {
                  id title availableForSale
                  price { amount currencyCode }
                  selectedOptions { name value }
                  product { title handle images(first: 1) { edges { node { url altText } } } }
                }
              }
            }
          }
        }
      }
      userErrors { field message }
    }
  }
`;

const CART_LINES_ADD = `
  mutation CartLinesAdd($cartId: ID!, $lines: [CartLineInput!]!) {
    cartLinesAdd(cartId: $cartId, lines: $lines) {
      cart {
        id checkoutUrl totalQuantity
        cost { totalAmount { amount currencyCode } subtotalAmount { amount currencyCode } }
        lines(first: 50) {
          edges {
            node {
              id quantity
              cost { totalAmount { amount currencyCode } }
              merchandise {
                ... on ProductVariant {
                  id title availableForSale
                  price { amount currencyCode }
                  selectedOptions { name value }
                  product { title handle images(first: 1) { edges { node { url altText } } } }
                }
              }
            }
          }
        }
      }
      userErrors { field message }
    }
  }
`;

const CART_LINES_UPDATE = `
  mutation CartLinesUpdate($cartId: ID!, $lines: [CartLineUpdateInput!]!) {
    cartLinesUpdate(cartId: $cartId, lines: $lines) {
      cart {
        id checkoutUrl totalQuantity
        cost { totalAmount { amount currencyCode } subtotalAmount { amount currencyCode } }
        lines(first: 50) {
          edges {
            node {
              id quantity
              cost { totalAmount { amount currencyCode } }
              merchandise {
                ... on ProductVariant {
                  id title availableForSale
                  price { amount currencyCode }
                  selectedOptions { name value }
                  product { title handle images(first: 1) { edges { node { url altText } } } }
                }
              }
            }
          }
        }
      }
      userErrors { field message }
    }
  }
`;

const CART_LINES_REMOVE = `
  mutation CartLinesRemove($cartId: ID!, $lineIds: [ID!]!) {
    cartLinesRemove(cartId: $cartId, lineIds: $lineIds) {
      cart {
        id checkoutUrl totalQuantity
        cost { totalAmount { amount currencyCode } subtotalAmount { amount currencyCode } }
        lines(first: 50) {
          edges {
            node {
              id quantity
              cost { totalAmount { amount currencyCode } }
              merchandise {
                ... on ProductVariant {
                  id title availableForSale
                  price { amount currencyCode }
                  selectedOptions { name value }
                  product { title handle images(first: 1) { edges { node { url altText } } } }
                }
              }
            }
          }
        }
      }
      userErrors { field message }
    }
  }
`;

/* ---------- API helpers ---------- */
export async function fetchProducts(first = 12, after = null) {
  const data = await storefrontFetch(PRODUCTS_QUERY, { first, after });
  return data.products;
}

export async function fetchCollection(handle, first = 24) {
  const data = await storefrontFetch(COLLECTION_QUERY, { handle, first });
  return data.collection;
}

export async function fetchProduct(handle) {
  const data = await storefrontFetch(PRODUCT_QUERY, { handle });
  return data.product;
}

export async function fetchCollections() {
  const data = await storefrontFetch(COLLECTIONS_QUERY);
  return data.collections;
}

export async function cartCreate(lines) {
  const data = await storefrontFetch(CART_CREATE, { lines });
  return data.cartCreate;
}

export async function cartLinesAdd(cartId, lines) {
  const data = await storefrontFetch(CART_LINES_ADD, { cartId, lines });
  return data.cartLinesAdd;
}

export async function cartLinesUpdate(cartId, lines) {
  const data = await storefrontFetch(CART_LINES_UPDATE, { cartId, lines });
  return data.cartLinesUpdate;
}

export async function cartLinesRemove(cartId, lineIds) {
  const data = await storefrontFetch(CART_LINES_REMOVE, { cartId, lineIds });
  return data.cartLinesRemove;
}

/* ---------- Formatters ---------- */
export function formatPrice(amount, currencyCode = 'INR') {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: currencyCode,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(parseFloat(amount));
}

export function getProductImages(product) {
  return product.images.edges.map(e => e.node);
}

export function getProductVariants(product) {
  return product.variants.edges.map(e => e.node);
}

export function getFirstAvailableVariant(product) {
  return getProductVariants(product).find(v => v.availableForSale)
    || getProductVariants(product)[0];
}

export function getCartLines(cart) {
  return cart.lines.edges.map(e => e.node);
}

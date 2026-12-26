
(() => {
  "use strict";

  /* =========================================
     UDAY KIRANA & GENERAL STORES
     CUSTOMER WEBSITE - FINAL APP.JS
     Backend: Cloudflare Workers + D1
  ========================================= */

  const WHATSAPP_NUMBER = "919701492950";

  const API_URL =
    "https://uday-store-api.udaymahankali10.workers.dev";

  const CATEGORIES = [
    "Rice & Staples",
    "Pulses & Dals",
    "Cooking Oils & Ghee",
    "Masalas & Spices",
    "Snacks & Biscuits",
    "Beverages",
    "Personal Care",
    "Home Cleaning",
    "Household Essentials",
    "Other Grocery Products"
  ];

  /* =========================================
     PRODUCT DATA
  ========================================= */

  let products = [];
  let byId = new Map();
  let catalogueError = "";

  const $ = id => document.getElementById(id);
  const safeText = value => String(value ?? "");

  let activeCategory = "All";
  let cart = loadCart();

  /* =========================================
     LOAD PRODUCTS FROM CLOUDFLARE API
  ========================================= */

  async function loadProductsFromAPI() {
    const grid = $("productGrid");

    if (grid) {
      grid.innerHTML = `
        <div class="empty-catalogue">
          <span>🛍️</span>
          <h3>Loading products...</h3>
          <p>Please wait while we load the store catalogue.</p>
        </div>
      `;
    }

    try {
      const response = await fetch(`${API_URL}/products`, {
        method: "GET",
        cache: "no-store"
      });

      if (!response.ok) {
        throw new Error("Unable to connect to the store.");
      }

      const data = await response.json();

      if (
        !data.success ||
        !Array.isArray(data.products)
      ) {
        throw new Error("Invalid product data received.");
      }

      products = data.products
        .filter(product =>
          Number(product.active) === 1 ||
          product.active === true
        )
        .map(product => ({
          ...product,

          id: String(product.id),

          name: product.name || "",

          brand: product.brand || "",

          category: product.category || "Other Grocery Products",

          price:
            product.price === null ||
              product.price === ""
              ? null
              : Number(product.price),

          stock: Number(product.stock || 0),

          image:
            product.image_url ||
            product.image ||
            "",

          quantity: product.quantity || "",

          emoji: product.emoji || "🛍️"
        }));

      byId = new Map(
        products.map(product => [
          String(product.id),
          product
        ])
      );

      catalogueError = "";

    } catch (error) {
      console.error("Cloudflare API Error:", error);

      products = [];
      byId = new Map();

      catalogueError =
        "Products could not be loaded. Please refresh the page or contact the store.";
    }

    renderFilterChips();
    syncCategoryState();
    renderProducts();
    updateCart();
  }

  /* =========================================
     CART STORAGE
  ========================================= */

  function loadCart() {
    try {
      const saved = JSON.parse(
        localStorage.getItem("uday-kirana-cart") || "[]"
      );

      return Array.isArray(saved)
        ? saved.filter(
          item =>
            item &&
            typeof item.id === "string" &&
            Number.isInteger(item.qty) &&
            item.qty > 0
        )
        : [];

    } catch {
      return [];
    }
  }

  function saveCart() {
    try {
      localStorage.setItem(
        "uday-kirana-cart",
        JSON.stringify(cart)
      );
    } catch (error) {
      console.error("Cart storage error:", error);
    }
  }

  /* =========================================
     PRICE FUNCTIONS
  ========================================= */

  function productPrice(product) {
    if (!product) return null;

    return Number.isFinite(Number(product.price)) &&
      product.price !== null &&
      product.price !== ""
      ? Number(product.price)
      : null;
  }

  function money(value) {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2
    }).format(value);
  }

  /* =========================================
     PRODUCT IMAGE
  ========================================= */

  function createProductImage(
    product,
    className = "product-image"
  ) {
    const container = document.createElement("div");

    container.className = className;

    if (product.image) {
      const img = document.createElement("img");

      img.src = product.image;
      img.alt = product.name;
      img.loading = "lazy";

      img.onerror = () => {
        img.remove();
        container.textContent =
          product.emoji || "🛍️";
      };

      container.appendChild(img);

    } else {
      container.textContent =
        product.emoji || "🛍️";
    }

    return container;
  }

  /* =========================================
     CATEGORY FILTER CHIPS
  ========================================= */

  function renderFilterChips() {
    const host = $("filterChips");

    host.innerHTML = "";

    ["All", ...CATEGORIES].forEach(category => {
      const button = document.createElement("button");

      button.className =
        "filter-chip" +
        (
          activeCategory === category
            ? " active"
            : ""
        );

      button.type = "button";
      button.dataset.filter = category;

      button.textContent =
        category === "All"
          ? "All products"
          : category;

      button.addEventListener("click", () => {
        activeCategory = category;

        syncCategoryState();
        renderFilterChips();
        renderProducts();
      });

      host.appendChild(button);
    });
  }

  /* =========================================
     CATEGORY CARD STATE
  ========================================= */

  function syncCategoryState() {
    document
      .querySelectorAll(".category-card")
      .forEach(card => {
        card.classList.toggle(
          "selected",
          card.dataset.category === activeCategory
        );
      });
  }

  /* =========================================
     RENDER PRODUCTS
  ========================================= */

  function renderProducts() {
    const query = $("productSearch")
      .value
      .trim()
      .toLowerCase();

    const sort = $("sortProducts").value;

    let list = products.filter(product => {
      const matchesCategory =
        activeCategory === "All" ||
        product.category === activeCategory;

      const haystack = [
        product.name,
        product.brand,
        product.category,
        product.quantity
      ]
        .map(safeText)
        .join(" ")
        .toLowerCase();

      return (
        matchesCategory &&
        haystack.includes(query)
      );
    });

    if (sort === "name-asc") {
      list.sort((a, b) =>
        safeText(a.name).localeCompare(
          safeText(b.name)
        )
      );
    }

    if (sort === "price-asc") {
      list.sort(
        (a, b) =>
          (productPrice(a) ?? Infinity) -
          (productPrice(b) ?? Infinity)
      );
    }

    if (sort === "price-desc") {
      list.sort(
        (a, b) =>
          (productPrice(b) ?? -Infinity) -
          (productPrice(a) ?? -Infinity)
      );
    }

    $("resultCount").textContent =
      `${list.length} ${list.length === 1 ? "item" : "items"
      }`;

    const grid = $("productGrid");

    grid.innerHTML = "";

    /* EMPTY CATALOGUE */

    if (!list.length) {
      const empty = document.createElement("div");

      empty.className = "empty-catalogue";

      const heading = products.length
        ? "No matching products"
        : catalogueError
          ? "Catalogue unavailable"
          : "Your catalogue is being prepared";

      const description = products.length
        ? "Try another search or category."
        : catalogueError ||
        "The shop's verified product list has not been added yet. Message the store to check an item, its current price and availability.";

      empty.innerHTML = `
        <span>🛒</span>

        <h3>${heading}</h3>

        <p>${description}</p>

        <a
          class="button button-dark"
          href="https://wa.me/${WHATSAPP_NUMBER}?text=Hello%20Uday%20Kirana%2C%20I%20would%20like%20to%20ask%20about%20your%20products."
          target="_blank"
          rel="noopener"
        >
          Ask on WhatsApp ↗
        </a>
      `;

      grid.appendChild(empty);

      return;
    }

    /* PRODUCT CARDS */

    list.forEach(product => {
      const card = document.createElement("article");

      card.className = "product-card";

      const image = createProductImage(product);

      const category = document.createElement("div");

      category.className = "product-category";
      category.textContent =
        product.category || "Grocery";

      const title = document.createElement("h3");

      title.textContent = product.name;

      const brand = document.createElement("p");

      brand.className = "product-brand";

      brand.textContent =
        [product.brand, product.quantity]
          .filter(Boolean)
          .join(" · ") || "Ask for details";

      const bottom = document.createElement("div");

      bottom.className = "product-bottom";

      const price = document.createElement("span");

      price.className = "product-price";

      price.textContent =
        productPrice(product) === null
          ? "Ask for price"
          : money(productPrice(product));

      const add = document.createElement("button");

      add.type = "button";
      add.className = "add-button";
      add.textContent = "＋ Add";

      add.addEventListener("click", () => {
        addToCart(product.id);
      });

      bottom.append(price, add);

      card.append(
        image,
        category,
        title,
        brand,
        bottom
      );

      grid.appendChild(card);
    });
  }

  /* =========================================
     ADD TO CART
  ========================================= */

  function addToCart(id) {
    id = String(id);

    if (!byId.has(id)) return;

    const existing = cart.find(
      item => item.id === id
    );

    if (existing) {
      existing.qty += 1;

    } else {
      cart.push({
        id,
        qty: 1
      });
    }

    updateCart();
    openCart();
  }

  /* =========================================
     CHANGE QUANTITY
  ========================================= */

  function changeQty(id, delta) {
    const item = cart.find(
      cartItem => cartItem.id === id
    );

    if (!item) return;

    item.qty += delta;

    if (item.qty <= 0) {
      cart = cart.filter(
        cartItem => cartItem.id !== id
      );
    }

    updateCart();
  }

  /* =========================================
     UPDATE CART
  ========================================= */

  function updateCart() {
    cart = cart.filter(item =>
      byId.has(item.id)
    );

    saveCart();

    const count = cart.reduce(
      (sum, item) => sum + item.qty,
      0
    );

    $("navCartCount").textContent = count;

    $("cartTotal").textContent =
      cart.length &&
        cart.every(
          item =>
            productPrice(byId.get(item.id)) !== null
        )
        ? money(
          cart.reduce(
            (sum, item) =>
              sum +
              productPrice(byId.get(item.id)) *
              item.qty,
            0
          )
        )
        : "To be confirmed";

    const host = $("cartItems");

    host.innerHTML = "";

    /* EMPTY CART */

    if (!cart.length) {
      const empty = document.createElement("div");

      empty.className = "cart-empty";

      empty.innerHTML = `
        <span>🛍️</span>

        <h3>Your list is empty</h3>

        <p>
          Explore the catalogue and add items you need.
        </p>
      `;

      host.appendChild(empty);

    } else {

      /* CART ITEMS */

      cart.forEach(item => {
        const product = byId.get(item.id);

        if (!product) return;

        const row = document.createElement("div");

        row.className = "cart-line";

        const icon = createProductImage(
          product,
          "cart-line-icon"
        );

        const info = document.createElement("div");

        const title = document.createElement("h4");

        title.textContent = product.name;

        const detail = document.createElement("small");

        detail.textContent =
          `${product.quantity || "Quantity to confirm"
          } · ${productPrice(product) === null
            ? "Price to confirm"
            : money(productPrice(product))
          }`;

        const remove = document.createElement("button");

        remove.className = "remove-line";
        remove.textContent = "Remove";

        remove.addEventListener("click", () => {
          cart = cart.filter(
            cartItem => cartItem.id !== item.id
          );

          updateCart();
        });

        info.append(
          title,
          detail,
          document.createElement("br"),
          remove
        );

        const qty = document.createElement("div");

        qty.className = "quantity-control";

        const minus = document.createElement("button");

        minus.textContent = "−";

        minus.setAttribute(
          "aria-label",
          `Decrease ${product.name}`
        );

        minus.addEventListener("click", () => {
          changeQty(item.id, -1);
        });

        const number = document.createElement("b");

        number.textContent = item.qty;

        const plus = document.createElement("button");

        plus.textContent = "+";

        plus.setAttribute(
          "aria-label",
          `Increase ${product.name}`
        );

        plus.addEventListener("click", () => {
          changeQty(item.id, 1);
        });

        qty.append(minus, number, plus);

        row.append(icon, info, qty);

        host.appendChild(row);
      });
    }

    $("checkoutButton").disabled =
      cart.length === 0;

    $("checkoutButton").style.opacity =
      cart.length ? "1" : ".5";
  }

  /* =========================================
     CART DRAWER
  ========================================= */

  function openCart() {
    $("cartDrawer").classList.add("open");

    $("drawerBackdrop").classList.add("open");

    $("cartDrawer").setAttribute(
      "aria-hidden",
      "false"
    );

    document.body.classList.add("no-scroll");
  }

  function closeCart() {
    $("cartDrawer").classList.remove("open");

    $("drawerBackdrop").classList.remove("open");

    $("cartDrawer").setAttribute(
      "aria-hidden",
      "true"
    );

    if (
      !$("checkoutModal").classList.contains("open")
    ) {
      document.body.classList.remove("no-scroll");
    }
  }

  /* =========================================
     CHECKOUT MODAL
  ========================================= */

  function openModal() {
    if (!cart.length) return;

    closeCart();

    $("checkoutModal").classList.add("open");

    $("checkoutModal").setAttribute(
      "aria-hidden",
      "false"
    );

    document.body.classList.add("no-scroll");
  }

  function closeModal() {
    $("checkoutModal").classList.remove("open");

    $("checkoutModal").setAttribute(
      "aria-hidden",
      "true"
    );

    document.body.classList.remove("no-scroll");
  }

  /* =========================================
     WHATSAPP ORDER ENQUIRY
  ========================================= */

  function submitWhatsApp(event) {
    event.preventDefault();

    if (!cart.length) return;

    const lines = cart.map(item => {
      const product = byId.get(item.id);

      if (!product) return "";

      const price = productPrice(product);

      return (
        `• ${product.name}` +
        `${product.brand ? ` (${product.brand})` : ""}` +
        `${product.quantity ? ` — ${product.quantity}` : ""}` +
        ` × ${item.qty}` +
        `${price === null
          ? " — price to confirm"
          : ` — ${money(price)} each`
        }`
      );
    }).filter(Boolean);

    const totalKnown = cart.every(
      item =>
        productPrice(byId.get(item.id)) !== null
    );

    const total = totalKnown
      ? money(
        cart.reduce(
          (sum, item) =>
            sum +
            productPrice(byId.get(item.id)) *
            item.qty,
          0
        )
      )
      : "To be confirmed by store";

    const name = $("customerName").value.trim();

    const address = $("customerAddress").value.trim();

    const fulfilment = $("fulfilment").value;

    const message = [
      "Hello UDAY KIRANA & GENERAL STORES!",

      "I would like to enquire about this order:",

      "",

      ...lines,

      "",

      `Total: ${total}`,

      `Name: ${name || "Not provided"}`,

      `Preference: ${fulfilment}`,

      `Address: ${address || "Not provided"}`,

      "",

      "Please confirm product availability, final prices and whether this order can be accepted. I understand this message is an enquiry and not a confirmed order."

    ].join("\n");

    window.open(
      `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`,
      "_blank",
      "noopener"
    );

    closeModal();
  }

  /* =========================================
     SEARCH
  ========================================= */

  $("productSearch").addEventListener(
    "input",
    renderProducts
  );

  /* =========================================
     SORTING
  ========================================= */

  $("sortProducts").addEventListener(
    "change",
    renderProducts
  );

  /* =========================================
     CATEGORY CARD CLICK
  ========================================= */

  $("categoryGrid").addEventListener(
    "click",
    event => {
      const card = event.target.closest(
        ".category-card"
      );

      if (!card) return;

      activeCategory = card.dataset.category;

      syncCategoryState();

      renderFilterChips();

      renderProducts();

      document
        .getElementById("products")
        .scrollIntoView({
          behavior: "smooth"
        });
    }
  );

  /* =========================================
     CART BUTTON EVENTS
  ========================================= */

  $("openCart").addEventListener(
    "click",
    openCart
  );

  $("closeCart").addEventListener(
    "click",
    closeCart
  );

  $("drawerBackdrop").addEventListener(
    "click",
    closeCart
  );

  /* =========================================
     CHECKOUT EVENTS
  ========================================= */

  $("checkoutButton").addEventListener(
    "click",
    openModal
  );

  $("clearCart").addEventListener(
    "click",
    () => {
      cart = [];
      updateCart();
    }
  );

  $("closeModal").addEventListener(
    "click",
    closeModal
  );

  $("checkoutModal").addEventListener(
    "click",
    event => {
      if (event.target === $("checkoutModal")) {
        closeModal();
      }
    }
  );

  $("checkoutForm").addEventListener(
    "submit",
    submitWhatsApp
  );

  /* =========================================
     MOBILE NAVIGATION
  ========================================= */

  $("menuToggle").addEventListener(
    "click",
    () => {
      const open =
        $("navLinks").classList.toggle("open");

      $("menuToggle").setAttribute(
        "aria-expanded",
        String(open)
      );

      $("menuToggle").setAttribute(
        "aria-label",
        open
          ? "Close navigation menu"
          : "Open navigation menu"
      );
    }
  );

  $("navLinks")
    .querySelectorAll("a")
    .forEach(link => {
      link.addEventListener("click", () => {
        $("navLinks").classList.remove("open");

        $("menuToggle").setAttribute(
          "aria-expanded",
          "false"
        );
      });
    });

  /* =========================================
     ESCAPE KEY
  ========================================= */

  document.addEventListener(
    "keydown",
    event => {
      if (event.key === "Escape") {
        closeModal();
        closeCart();
      }
    }
  );

  /* =========================================
     FOOTER YEAR
  ========================================= */

  $("year").textContent =
    new Date().getFullYear();

  /* =========================================
     INITIALISE WEBSITE
  ========================================= */

  renderFilterChips();

  syncCategoryState();

  renderProducts();

  updateCart();

  loadProductsFromAPI();

})();

# Uday Kirana & General Stores — complete static website

A mobile-first grocery catalogue and WhatsApp enquiry/order-list website for:

**UDAY KIRANA & GENERAL STORES**  
Main Road, Iravendi, Opposite Government School, Sarapaka, Telangana – 507128, India  
WhatsApp / Phone: **9701492950**

## Included
- Responsive premium green-and-cream storefront
- 10 grocery category filters
- Product search by name, brand, category and quantity
- Sorting by name and price
- Shopping list/cart with quantity controls, remove and clear
- Cart persistence using localStorage
- WhatsApp order message with selected products, quantities, optional name/address and pickup/delivery enquiry
- Google Maps directions and contact links
- LocalBusiness/GroceryStore structured data, SEO title and description, social metadata
- No login, payment gateway, paid API or backend required

## Important before publishing
The shop has not supplied its actual product catalogue, prices, brands, product quantities or stock status. To avoid publishing inaccurate information, `products.js` starts with an empty array. The website shows a clear catalogue-preparation message and lets customers enquire on WhatsApp.

### Add verified products
Open `products.js` and add entries to `window.STORE_PRODUCTS`. Example format (replace with real shop information):

```js
window.STORE_PRODUCTS = [
  {
    id: "unique-product-id",
    name: "Actual product name",
    brand: "Actual brand",
    category: "Rice & Staples",
    quantity: "1 kg",
    price: 0,
    originalPrice: null,
    available: true,
    emoji: "🌾"
  }
];
```

- Use only a real selling price for `price`; leave it `null` or omit it until confirmed.
- Add `originalPrice` only for a genuine discount. The current design does not advertise discount prices.
- `available` should only be set when stock is verified.
- Categories must match one of the 10 category names in `app.js`.
- The emoji is a temporary visual. Replace with a product image feature when real image files are available.

## WhatsApp order flow
Customers add items, adjust quantities, open the cart, optionally enter their name/address and choose pickup or a delivery enquiry. WhatsApp opens with a prefilled message. The customer reviews and sends it. **Opening WhatsApp does not confirm an order**; the store must confirm prices, stock and acceptance.

No delivery availability, business hours, ratings, reviews or discounts are claimed because these details were not provided.

## Run locally
Open `index.html` in a browser. No build command or package installation is needed.

## Deploy free on Cloudflare Pages
1. Create a GitHub repository and upload `index.html`, `styles.css`, `app.js`, `products.js`.
2. In Cloudflare Dashboard, open **Workers & Pages → Create → Pages → Connect to Git**.
3. Select the repository.
4. Framework preset: **None**.
5. Build command: leave blank.
6. Build output directory: `/` (root).
7. Deploy.

Alternatively, use Cloudflare Pages Direct Upload and upload the four website files. Keep the files together in the same root directory.

## Maintenance
- Update product details only in `products.js`.
- Update design in `styles.css`.
- Update behaviour in `app.js`.
- The first version is static. It does not contain a shared admin dashboard or shared inventory. A real multi-user admin system will require authenticated backend/database services in a future phase.

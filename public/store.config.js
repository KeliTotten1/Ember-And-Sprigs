/* =====================================================================
   EMBER & SPRIGS STORE SETTINGS
   ---------------------------------------------------------------------
   This is the ONE file you edit to change products, prices, the bundle
   discount, shipping, and pickup details. Both the website and the
   checkout server read from here, so a change here updates everything.

   Tips:
   - Prices are in dollars (10 means $10.00, 8.5 means $8.50).
   - Keep the quotes and commas exactly as they are.
   - Anything marked PLACEHOLDER is waiting for real details.
   - After editing, refresh the site (or redeploy) to see the change.
   ===================================================================== */

const storeConfig = {
  storeName: "Ember & Sprigs",
  currency: "usd",

  /* ---------- Simmer pot sizes and prices ---------- */
  sizes: {
    large: { label: "Large", price: 10, bundlePrice: 8.5 },
    mini: { label: "Mini", price: 5, bundlePrice: 4 },
  },

  /* ---------- The bundle discount rule ----------
     Each size counts on its own: with at least `minPots` Larges (any mix
     of scents), every Large switches to its `bundlePrice`; same for Minis.
     Mixing sizes doesn't count (2 Large + 1 Mini stays full price).
     Gift sets never count toward this and are never discounted. */
  bundle: {
    enabled: true,
    minPots: 3,
  },

  /* ---------- Simmer pot scents ----------
     `id` is used in links and must stay lowercase-with-dashes and unique.
     `blurb` (optional) shows under the name on the product card.
     `image` is a photo path inside /public (leave "" to show the
     illustrated placeholder). `ingredients` show as little tags. */
  scents: [
    {
      id: "sweater-weather",
      name: "Sweater Weather",
      tagline: "Like pulling on your favorite knit.",
      blurb: "Cozy sweaters, warm blankets, and something wonderful simmering on the stove, Sweater Weather feels like your favorite cozy day wrapped up in a bag!",
      description:
        "Orange and apple slices with ginger, cloves, cinnamon sticks and star anise, finished with pumpkin pie spice and nutmeg.",
      ingredients: ["Orange slices", "Apple slices", "Ginger", "Cloves", "Cinnamon sticks", "Star anise", "Pumpkin pie spice", "Nutmeg"],
      image: "/images/products/sweater-weather.jpg",
      art: ["orange", "apple", "ginger", "cinnamon", "anise"],
    },
    {
      id: "winter-bourbon-wassail",
      name: "Winter Bourbon Wassail",
      tagline: "A merry mug by the fire.",
      blurb: "A little bourbon, a little spice, and a whole lot of holiday warmth. Winter Bourbon Wassail is our richest, coziest simmer pot blend, perfect with a crackling fireplace, holiday cocktails, and cozy evenings by the Christmas tree.",
      description:
        "Bourbon-soaked apple slices with orange, lemon, ginger and warm mulling spices like allspice, star anise and cloves.",
      ingredients: ["Bourbon-soaked apple slices", "Orange slices", "Lemon slice", "Cinnamon sticks", "Cinnamon", "Ginger", "Nutmeg", "Allspice", "Star anise", "Cranberries", "Cloves", "Sea salt"],
      image: "/images/products/winter-bourbon-wassail.jpg",
      art: ["orange", "apple", "cranberry", "anise", "cinnamon"],
    },
    {
      id: "christmas-tree-farm",
      name: "Christmas Tree Farm",
      tagline: "Fresh-cut evergreen, right at home.",
      blurb: "There's nothing quite like the scent of fresh evergreens during the holidays. Christmas Tree Farm is a woodsy, festive simmer pot blend inspired by crisp winter air, freshly cut Christmas trees, and the magic of the season.",
      description:
        "Cedar sprigs and balsam fir with juniper, cardamom and pink peppercorns, brightened by apple, orange and cranberries.",
      ingredients: ["Dried apple", "Dried orange", "Cedar sprigs", "Balsam fir", "Juniper berries", "Cardamom", "Allspice berries", "Cloves", "Cinnamon sticks", "Cranberries", "Pink peppercorns"],
      image: "/images/products/christmas-tree-farm.jpg",
      art: ["pine", "cranberry", "orange", "apple", "cinnamon"],
    },
    {
      id: "gingerbread-kisses",
      name: "Gingerbread Kisses",
      tagline: "The kitchen on baking day.",
      blurb: "Sugar, spice, and everything Christmas nice. Gingerbread Kisses is a sweet and spicy simmer pot blend that brings all the nostalgia of holiday baking into your home.",
      description:
        "Ginger and orange slices with cinnamon sticks, cranberries, nutmeg and a sweet touch of vanilla.",
      ingredients: ["Ginger", "Orange slices", "Cinnamon sticks", "Cranberries", "Nutmeg", "Vanilla"],
      image: "/images/products/gingerbread-kisses.jpg",
      art: ["ginger", "orange", "cinnamon", "cranberry"],
    },
    {
      id: "spiced-apple-pie",
      name: "Spiced Apple Pie",
      tagline: "A slice of autumn, still warm.",
      blurb: "Who needs to bake when your whole house can smell like fresh apple pie? Spiced Apple Pie is a warm and comforting simmer pot blend inspired by everyone's favorite homemade holiday dessert.",
      description:
        "Dried apple with cinnamon, cloves, star anise, vanilla, apple pie spice and nutmeg for that just-baked pie smell.",
      ingredients: ["Dried apple", "Cinnamon", "Cloves", "Star anise", "Vanilla", "Apple pie spice", "Nutmeg"],
      image: "/images/products/spiced-apple-pie.jpg",
      art: ["apple", "cinnamon", "anise", "clove"],
    },
  ],

  /* ---------- Gift sets ----------
     Gift sets have one fixed price. They never count toward the bundle
     and are never discounted. `includes` (optional) lists what's inside.
     `styles` (optional) lets the customer choose a style or color.
     `trackStock: true` puts it on the owner's inventory page (/admin.html). */
  giftSets: [
    {
      id: "gift-set-mini",
      name: "The Holiday Scent Collection",
      price: 20,
      description:
        "All five holiday blends as minis in one festive sampler. Just add water and simmer. Great for gifts, stocking stuffers or finding your favorite. A $25 value for $20.",
      includes: [
        "Christmas Tree Farm: evergreen, citrus and spice",
        "Spiced Apple Pie: apple, cinnamon and bakery spice",
        "Gingerbread Kisses: ginger, vanilla and holiday spice",
        "Sweater Weather: citrus, apple and warm spice",
        "Winter Bourbon Wassail: apple, citrus and mulling spice",
      ],
      image: "/images/products/gift-set-mini.jpg",
      imageShape: "wide", // landscape photo: shows the whole picture instead of a tall crop
      art: ["orange", "pine", "cinnamon"],
    },
    {
      id: "crocpot-gift-set",
      trackStock: true, // owner sets how many are ready on /admin.html
      name: "Crockpot Gift Set",
      price: 48,
      description:
        "A little luxury, a little warmth and a whole lot of cozy! Give someone special the ultimate cozy home experience with this beautifully assembled holiday gift set. Handcrafted and packaged with care in Syracuse, Utah.",
      includes: ["Electric mini crockpot", "Two full-size handcrafted simmer pot blends", "One mini simmer pot blend", "Wooden spoon", "Decorative ribbon and festive botanical accents", "Beautiful, ready-to-gift packaging"],
      image: "/images/products/crocpot-gift-set-both.jpg",
      // Styles the customer picks from. Each needs a unique lowercase `id`.
      styles: [
        { id: "woodland-green", label: "Forest Green", image: "/images/products/crocpot-gift-set-green.jpg" },
        { id: "comfort-white", label: "Winter White", image: "/images/products/crocpot-gift-set-white.jpg" },
        { id: "silent-night", label: "Silent Night", image: "/images/products/crocpot-gift-set-black.jpg" },
      ],
      art: ["apple", "anise", "cranberry"],
    },
    {
      id: "glasspot-gift-set",
      trackStock: true, // owner sets how many are ready on /admin.html
      name: "Glass Simmer Pot Gift Set",
      price: 36,
      description:
        "Give the gift of cozy this Christmas! Handcrafted simmer pot blends made with real dried fruits, fragrant spices and natural botanicals, beautifully packaged and ready to give. Perfect for teachers, coworkers, neighbors, hostess gifts or anyone who loves a cozy home.",
      includes: ["Glass simmer pot", "Three mini simmer pot blends", "Decorative ribbon and festive botanical accents", "Beautiful, ready-to-gift packaging"],
      image: "/images/products/glasspot-gift-set-2.jpg",
      art: ["pine", "orange", "rosemary"],
    },
  ],

  /* ---------- Getting the order to the customer ---------- */
  fulfillment: {
    pickup: {
      enabled: true,
      label: "Local pickup (free)",
      location: "Syracuse, UT",
      instructions: "We'll email you to arrange a pickup time.",
    },
    shipping: {
      enabled: true,
      label: "Standard shipping",
      flatRate: 12, // flat shipping price in dollars
      freeOver: 0, // Free shipping when the order is at least this much. 0 = never free.
      allowedCountries: ["US"],
      deliveryEstimate: { min: 3, max: 7 }, // business days
    },
  },

  /* ---------- Thank-you email ----------
     Sent automatically from your Gmail to each website customer right
     after they pay. It greets them by first name, lists what they ordered,
     and says "picked up" or "shipped" to match their choice.
     Set enabled: false to stop sending. (Setup: README, section 7.) */
  thankYouEmail: {
    enabled: true,
    fromName: "Keli at Ember & Sprigs",
    replyTo: "info@emberandsprigs.com",
    subject: "Thank you for your order from Ember & Sprigs!",
    processingTime: "5-7 days",
    website: "https://emberandsprigs.com",
    signature: ["Keli", "Ember & Sprigs"],
  },

  /* ---------- Made to order ----------
     Your processing time, shown on the shop page, in the cart and on
     Stripe's payment page. Change the wording or days any time. */
  madeToOrder: {
    note: "Handmade in small batches. Orders are ready in 5 to 7 days, often sooner if your blend is in stock.",
  },

  /* ---------- Social media ----------
     Paste the full link to each page. Leave "" to hide one. */
  /* ---------- Stripe ----------
     Your Stripe PUBLISHABLE key (starts with pk_live_). It's public and safe
     to keep here. With it, checkout happens on your own site; leave it ""
     to send shoppers to Stripe's checkout page instead. Never put the
     secret key (sk_...) in this file. */
  stripe: {
    publishableKey: "pk_live_51Ug7TlEC9PGj9eFL6x8h5aMv6aRXLhet7GcQGbmzw6GJfO4wftVMr4RCo5k8mmelG6la3691S6NhHv7riM6z0can00Q7JldSqF",
  },

  social: {
    instagram: "https://www.instagram.com/emberandsprigs/",
    facebook: "https://www.facebook.com/profile.php?id=61597032923398",
  },

  /* ---------- Checkout extras ---------- */
  giftNote: {
    enabled: true,
    maxLength: 255, // Stripe allows up to 255 characters
  },
};

export default storeConfig;

/* ==========================================================
   SAMPLE PRODUCTS — edit this file to change the sample catalogue
   ----------------------------------------------------------
   HOW TO EDIT
   * Change a name, price or description: just edit the text/number.
   * Add a product: copy a whole  { ... },  block and change the details.
   * Remove a product: delete its block, or set  active: false  to hide it.
   * Prices are plain numbers in Naira (28500 = ₦28,500).

   OPTION CARDS (the cards shown in "View Details")
   * variantLabel = heading above the colour/design cards  (e.g. "Colour / Design")
   * sizeLabel    = heading above the size cards           (e.g. "Size")
   * Each entry in  variants  is ONE colour/design card. Add or delete lines
     to change how many cards appear. Rename them with  name.
   * Each entry in  options  is ONE size card.  Add or delete lines to change
     how many sizes appear. Rename with  label  (S, M, "34", "One size" ...).
   * stock: 0 shows the card as sold out.
   * hideSoldOut: true  hides sold-out sizes completely instead of greying them.

   Images are sample photos from Unsplash. Replace each URL with your own
   image path later, e.g. "assets/products/amina-espresso-1.jpg".
   ========================================================== */

window.CHEEBEST = window.CHEEBEST || {};

CHEEBEST.categories = [
  "Basic tops",
  "Trousers",
  "Shirts",
  "Polos",
  "Two-piece sets",
  "Hoodies",
  "Joggers",
];

/* Shared sample photos (so each URL is written once) */
CHEEBEST.sampleImages = {
  hero:        "https://images.unsplash.com/photo-1715559522419-db7face19c1c?auto=format&fit=crop&w=1800&q=85",
  blackDress:  "https://images.unsplash.com/photo-1631002724711-d1ae3cf651b0?auto=format&fit=crop&w=900&q=85",
  blackDress2: "https://images.unsplash.com/photo-1603189343302-e603f7add05a?auto=format&fit=crop&w=900&q=85",
  green:       "https://images.unsplash.com/photo-1684283377169-e3dcfec7790c?auto=format&fit=crop&w=900&q=85",
  white:       "https://images.unsplash.com/photo-1659522761084-79196b64abe4?auto=format&fit=crop&w=900&q=85",
  denim:       "https://images.unsplash.com/photo-1756451182421-d2a1961638c9?auto=format&fit=crop&w=900&q=85",
  suit:        "https://images.unsplash.com/photo-1731505583021-16c3a17339cd?auto=format&fit=crop&w=900&q=85",
  brown:       "https://images.unsplash.com/photo-1621788454959-4bdde3fe86ea?auto=format&fit=crop&w=900&q=85",
  brown2:      "https://images.unsplash.com/photo-1621788455812-83eddfd06621?auto=format&fit=crop&w=900&q=85",
  street:      "https://images.unsplash.com/photo-1532332248682-206cc786359f?auto=format&fit=crop&w=900&q=85",
  editorial:   "https://images.unsplash.com/photo-1697924293303-34488b60bf36?auto=format&fit=crop&w=1400&q=85",
  leather:     "https://images.unsplash.com/photo-1682101785505-89e6faf5c41d?auto=format&fit=crop&w=900&q=85",
  trousers:    "https://images.unsplash.com/photo-1598444358294-6c51149c8348?auto=format&fit=crop&w=900&q=85",
};

(function () {
  var I = CHEEBEST.sampleImages;

  CHEEBEST.sampleProducts = [
    /* ------------------------------------------------------------ */
    {
      id: "amina-two-piece",
      name: "The Amina Two-Piece",
      category: "Two-piece sets",
      price: 28500,
      description: "A relaxed matching set with a softly structured silhouette, designed for effortless day-to-evening dressing.",
      isNew: true,
      featured: true,
      active: true,
      variantLabel: "Colour / Design",
      sizeLabel: "Size",
      hideSoldOut: false,
      variants: [
        {
          name: "Espresso", swatch: "#302820", images: [I.blackDress, I.blackDress2],
          options: [
            { label: "S", stock: 4 }, { label: "M", stock: 7 }, { label: "L", stock: 5 },
            { label: "XL", stock: 2 }, { label: "XXL", stock: 0 },
          ],
        },
        {
          name: "Ivory", swatch: "#E8DFD0", images: [I.white, I.hero],
          options: [
            { label: "S", stock: 3 }, { label: "M", stock: 2 }, { label: "L", stock: 4 },
            { label: "XL", stock: 1 }, { label: "XXL", stock: 0 },
          ],
        },
      ],
    },

    /* ------------------------------------------------------------ */
    {
      id: "zuri-relaxed-shirt",
      name: "Zuri Relaxed Shirt",
      category: "Shirts",
      price: 16800,
      description: "An easy, oversized shirt cut for fluid movement and understated polish.",
      isNew: true,
      featured: false,
      active: true,
      variantLabel: "Colour / Design",
      sizeLabel: "Size",
      hideSoldOut: false,
      variants: [
        {
          name: "Olive", swatch: "#67715A", images: [I.green, I.street],
          options: [
            { label: "S", stock: 5 }, { label: "M", stock: 6 }, { label: "L", stock: 2 }, { label: "XL", stock: 0 },
          ],
        },
        {
          name: "Cloud", swatch: "#EAE7E0", images: [I.white, I.trousers],
          options: [
            { label: "S", stock: 2 }, { label: "M", stock: 4 }, { label: "L", stock: 4 }, { label: "XL", stock: 2 },
          ],
        },
      ],
    },

    /* ------------------------------------------------------------ */
    {
      id: "ada-wide-leg-trouser",
      name: "Ada Wide-Leg Trouser",
      category: "Trousers",
      price: 19500,
      description: "A flattering high-rise trouser with a long, softly tailored line.",
      isNew: false,
      featured: true,
      active: true,
      variantLabel: "Colour / Design",
      sizeLabel: "Size",
      hideSoldOut: false,
      variants: [
        {
          name: "Black", swatch: "#1E1D1B", images: [I.trousers, I.blackDress2],
          options: [
            { label: "S", stock: 3 }, { label: "M", stock: 5 }, { label: "L", stock: 5 },
            { label: "XL", stock: 2 }, { label: "XXL", stock: 1 },
          ],
        },
      ],
    },

    /* ------------------------------------------------------------ */
    {
      id: "kano-knit-polo",
      name: "Kano Knit Polo",
      category: "Polos",
      price: 14500,
      description: "A refined knit polo with a clean open collar and comfortable hand feel.",
      isNew: false,
      featured: true,
      active: true,
      variantLabel: "Colour / Design",
      sizeLabel: "Size",
      hideSoldOut: false,
      variants: [
        {
          name: "Sand", swatch: "#C7AA83", images: [I.suit, I.brown],
          options: [
            { label: "M", stock: 7 }, { label: "L", stock: 6 }, { label: "XL", stock: 3 }, { label: "XXL", stock: 2 },
          ],
        },
      ],
    },

    /* ------------------------------------------------------------ */
    {
      id: "ola-essential-hoodie",
      name: "Ola Essential Hoodie",
      category: "Hoodies",
      price: 22000,
      description: "A clean everyday hoodie in a substantial cotton blend with a relaxed fit.",
      isNew: true,
      featured: false,
      active: true,
      variantLabel: "Colour / Design",
      sizeLabel: "Size",
      hideSoldOut: false,
      variants: [
        {
          name: "Denim Blue", swatch: "#4E6473", images: [I.denim, I.street],
          options: [
            { label: "S", stock: 4 }, { label: "M", stock: 8 }, { label: "L", stock: 3 },
            { label: "XL", stock: 1 }, { label: "XXL", stock: 0 },
          ],
        },
        {
          name: "Cocoa", swatch: "#745B45", images: [I.brown2, I.brown],
          options: [
            { label: "S", stock: 2 }, { label: "M", stock: 4 }, { label: "L", stock: 1 }, { label: "XL", stock: 0 },
          ],
        },
      ],
    },

    /* ------------------------------------------------------------ */
    {
      id: "nia-everyday-top",
      name: "Nia Everyday Top",
      category: "Basic tops",
      price: 9800,
      description: "A versatile fitted staple made for layering or wearing simply on its own.",
      isNew: false,
      featured: true,
      active: true,
      variantLabel: "Colour / Design",
      sizeLabel: "Size",
      hideSoldOut: false,
      variants: [
        {
          name: "Noir", swatch: "#24211F", images: [I.editorial, I.blackDress],
          options: [
            { label: "S", stock: 6 }, { label: "M", stock: 8 }, { label: "L", stock: 5 }, { label: "XL", stock: 3 },
          ],
        },
      ],
    },

    /* ------------------------------------------------------------ */
    {
      id: "lagos-leisure-jogger",
      name: "Lagos Leisure Jogger",
      category: "Joggers",
      price: 17500,
      description: "A tapered leisure trouser balancing soft comfort with a considered silhouette.",
      isNew: false,
      featured: false,
      active: true,
      variantLabel: "Colour / Design",
      sizeLabel: "Size",
      hideSoldOut: false,
      variants: [
        {
          name: "Graphite", swatch: "#4A4946", images: [I.leather, I.street],
          options: [
            { label: "M", stock: 5 }, { label: "L", stock: 6 }, { label: "XL", stock: 2 }, { label: "XXL", stock: 1 },
          ],
        },
      ],
    },
  ];
})();

/* ==========================================================
   CHEE-BEST COLLECTIONS — SITE SETTINGS
   This is the ONE file to edit when the client sends real details.
   Everything marked  >>> REPLACE  is a placeholder.
   ========================================================== */

window.CHEEBEST = window.CHEEBEST || {};

/* Turns { 3000: ["Ikeja", ...] } into [{ name: "Ikeja", fee: 3000 }, ...] */
function expandZones(zones) {
  var list = [];
  Object.keys(zones).forEach(function (fee) {
    zones[fee].forEach(function (name) { list.push({ name: name, fee: Number(fee) }); });
  });
  return list;
}

CHEEBEST.config = {
  /* ---------- Store ---------- */
  storeName: "Chee-Best Collections",
  slogan: "Your satisfaction is our priority.",
  currency: "₦",

  /* ---------- Announcement bar (top of every page). Several lines rotate; use [] to hide it ---------- */
  announcements: [
    "Your satisfaction is our priority.",
    "Delivery across Lagos from ₦3,000",
    "Order support on WhatsApp",
  ],

  /* ---------- Bank transfer details shown at checkout ---------- */
  bank: {
    bankName: "First Bank of Nigeria",
    accountName: "Chee Best Collection Global Enterprise",
    accountNumber: "2047557433",
  },

  /* ---------- "Why shop with us" (home page) ----------
     Add, remove or reword items here. Icons: truck, bank, star, chat, tag, lock, heart, check. */
  whyUs: [
    { icon: "truck", title: "Delivery across Lagos", text: "We bring your order to your door. The fee depends on your area and shows before you pay." },
    { icon: "bank", title: "Safe bank transfer", text: "Pay by transfer to our business account. You never enter card details on our site." },
    { icon: "star", title: "Quality you can feel", text: "Clean cuts and fabrics picked to last, checked before every order leaves us." },
    { icon: "chat", title: "Real people to help", text: "Message us on WhatsApp for sizes, stock or an update on your order." },
  ],

  /* ---------- WhatsApp ----------
     International format, digits only, no "+" or spaces.
     Nigeria example: 2348012345678  */
  whatsappNumber: "2349056910692",
  whatsappGreeting: "Hello Chee-Best Collections, I'd like to make an enquiry.",

  /* ---------- Contact details (footer and contact page) ---------- */
  contact: {
    phone: "+234 905 691 0692",
    email: "hello@example.com",            // >>> REPLACE (public contact email)
    facebook: "https://www.facebook.com/share/1EcLmV1Qy/?mibextid=wwXlfr",
    tiktok: "https://www.tiktok.com/@polovendorinlagos1",
    instagram: "",                         // >>> optional, e.g. "https://instagram.com/yourhandle"
  },

  /* ---------- Delivery (Lagos only) ----------
     Locations grouped by fee. This list is used only if dataSource is "sample";
     the live list is managed in the admin dashboard and stored in the database. */
  deliveryLocations: expandZones({
    3000: ["Ikeja", "Ogba", "Agege", "Faagba", "Iju", "Ishaga", "Abule egba", "Command", "Kola", "Meiran", "Alukuko", "Iyana ipaja", "Egbeda", "Baruwa", "Oshodi", "Isolo", "Ajao estate", "Anthony", "GRA"],
    4000: ["Ijegun", "Ikotun", "Ejigbo", "Mushin", "Surulere", "Yaba", "Somolu", "Bariga", "Ojota", "Berger", "Secretariat", "Magogo"],
    5000: ["Ikorodu", "Victoria Island", "Lekki", "Ikoyi", "Festac", "Satellite town", "Opic", "Ago palace"],
    6000: ["Agunji", "Chevron", "VGC", "Osapa"],
    6500: ["Ajah", "Sangotedo", "Okota"],
  }),

  /* ---------- Supabase (filled in at Stage 4) ----------
     The publishable (anon) key is safe to put here.
     NEVER put the service_role key in any file. */
  supabase: {
    url: "https://pvfrnicwahjftbzbnacd.supabase.co",
    publishableKey: "sb_publishable_Z8mDKDpi9uk6jVvoiJOl7A_Lo0L9_tl",
  },

  /* ---------- Data source ----------
     "sample"   = products come from products.js
     "supabase" = products come from the live database (Stage 4 onward) */
  dataSource: "supabase",

  /* ---------- Accounts ----------
     false = no sign-in, sign-up or account pages anywhere (while the site is being reviewed).
               Checkout then runs in TEST MODE: nothing is saved and no real order is created.
     true  = customers sign in to check out (switched back on in Stage 6). */
  accountsEnabled: true,

  /* ---------- Sign-in ----------
     true  = visitors must sign in before they can use the shop, product and bag pages.
     false = everyone can browse freely (TEMPORARY while the site is being built).
     Switch back to true in Stage 12, before launch. */
  requireSignIn: true,

  /* ---------- Admin ----------
     Signing in with this email on the sign-in page sends the owner straight to the admin dashboard. */
  adminEmail: "chideborah321@gmail.com",
  adminName: "Chidinma",

  /* ---------- Google sign-in ----------
     Set to true only after Google is switched on in Supabase (Authentication > Providers > Google). */
  googleSignIn: false,

  /* ---------- Checkout ----------
     On since Stage 7. */
  checkoutReady: true,
};

/* Format a number as Naira, e.g. 28500 -> ₦28,500 */
CHEEBEST.money = function (amount) {
  return CHEEBEST.config.currency + Number(amount).toLocaleString("en-NG");
};

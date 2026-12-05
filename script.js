/* ==========================================================
   CHEE-BEST COLLECTIONS — SHARED SCRIPT
   Runs on every page. Sections:
   1. Helpers      2. Products      3. Sign-in      4. Bag
   5. Page shell (header, search, bag drawer, footer)
   6. Cards        7. Pages (home, shop, product, bag, account, wholesale, help)
   ========================================================== */
(function () {
  "use strict";

  var cfg = CHEEBEST.config;
  var money = CHEEBEST.money;
  var page = document.body.getAttribute("data-page");

  /* ---------- 1. HELPERS ---------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(text) {
    return String(text).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  var store = {
    get: function (key, fallback) {
      try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; }
    },
    set: function (key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {} }
  };
  /* Sign-in sessions: "Keep me logged in" ticked -> saved on this device (localStorage);
     unticked -> kept only until the browser is closed (sessionStorage). */
  var DUAL = { cb_session: 1, cb_admin_session: 1 };
  function keepOn() { try { return localStorage.getItem("cb_keep") !== "0"; } catch (e) { return true; } }
  var _get = store.get, _set = store.set;
  store.get = function (key, fallback) {
    if (DUAL[key]) { try { var v = sessionStorage.getItem(key); if (v) return JSON.parse(v); } catch (e) {} }
    return _get(key, fallback);
  };
  store.set = function (key, value) {
    if (!DUAL[key]) return _set(key, value);
    try {
      if (value === null) { localStorage.removeItem(key); sessionStorage.removeItem(key); return; }
      var keep = keepOn(); (keep ? localStorage : sessionStorage).setItem(key, JSON.stringify(value)); (keep ? sessionStorage : localStorage).removeItem(key);
    } catch (e) {}
  };
  var ICONS = {
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    bag: '<path d="M5 8h14l-1 13H6L5 8Z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/>',
    menu: '<path d="M3 9h18M9 15h12"/>',
    close: '<path d="m5 5 14 14M19 5 5 19"/>',
    arrow: '<path d="M5 12h14m-5-5 5 5-5 5"/>',
    back: '<path d="M19 12H5m5 5-5-5 5-5"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    truck: '<path d="M3 6h11v10H3zM14 9h4l3 3v4h-7"/><circle cx="7" cy="18" r="1.8"/><circle cx="17" cy="18" r="1.8"/>',
    bank: '<path d="M3 10 12 4l9 6H3Z"/><path d="M5 10v8m4-8v8m6-8v8m4-8v8M3 20h18"/>',
    chat: '<path d="M4 5h16v11H9l-5 4V5Z"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="2.5"/>',
    eyeoff: '<path d="M3 3l18 18"/><path d="M10.6 6.1A9.8 9.8 0 0 1 12 6c6 0 10 6 10 6a17 17 0 0 1-3.2 3.7M6.3 7.7A17 17 0 0 0 2 12s4 7 10 7c1.6 0 3-.4 4.2-1"/>',
    left: '<path d="m15 18-6-6 6-6"/>',
    right: '<path d="m9 18 6-6-6-6"/>',
    heart: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.3a4.3 4.3 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20Z"/>',
    up: '<path d="m6 14 6-6 6 6"/>',
    star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.500l6.1-.9L12 3Z"/>',
    tag: '<path d="M3 12V4h8l10 10-8 8L3 12Z"/><circle cx="7.500" cy="8.500" r="1.200"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    out: '<path d="M9 4H5v16h4M16 8l4 4-4 4M20 12H9"/>',
    sliders: '<path d="M4 6h10M18 6h2M4 12h2M10 12h10M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="8" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>'
  };
  function ico(name) {
    return '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">' + ICONS[name] + "</svg>";
  }
  function isPlaceholder(value) { return !value || /X{3}|example\.com/i.test(value); }
  var WA_GLYPH = '<svg class="wa-glyph" viewBox="0 0 32 32" aria-hidden="true"><path d="M16 4C9.4 4 4 9.100 4 15.400c0 2.300.7 4.400 2 6.200L4.800 27l5.600-1.700c1.700.8 3.600 1.200 5.600 1.200 6.600 0 12-5.100 12-11.400S22.600 4 16 4Z"/><path transform="translate(9.4 8.700) scale(.55)" d="M22 16.920v3a2 2 0 0 1-2.180 2 19.790 19.790 0 0 1-8.630-3.070 19.500 19.500 0 0 1-6-6 19.790 19.790 0 0 1-3.070-8.670A2 2 0 0 1 4.110 2h3a2 2 0 0 1 2 1.720c.127.960.361 1.903.700 2.810a2 2 0 0 1-.450 2.110L8.090 9.910a16 16 0 0 0 6 6l1.270-1.270a2 2 0 0 1 2.110-.450c.907.339 1.850.573 2.810.700A2 2 0 0 1 22 16.920Z"/></svg>';
  function waLink(text) {
    return "https://wa.me/" + cfg.whatsappNumber + "?text=" + encodeURIComponent(text || cfg.whatsappGreeting || "Hello");
  }
  function waReady() { return !isPlaceholder(cfg.whatsappNumber); }
  var wish = {
    ids: store.get("cb_wish", []),
    has: function (id) { return this.ids.indexOf(id) > -1; },
    toggle: function (id) {
      var i = this.ids.indexOf(id);
      if (i > -1) this.ids.splice(i, 1); else this.ids.push(id);
      store.set("cb_wish", this.ids);
      return i < 0;
    }
  };
  function heartBtn(id, extra) {
    var on = wish.has(id);
    return '<button type="button" class="heart' + (on ? " on" : "") + (extra ? " " + extra : "") + '" data-wish="' + esc(id) + '" aria-pressed="' + on + '" aria-label="' + (on ? "Remove from saved" : "Save for later") + '">' + ico("heart") + "</button>";
  }
  function currentFile() {
    return (location.pathname.split("/").pop() || "index.html") + location.search;
  }

  var toastTimer;
  function toast(message, ms) {
    var el = $("#toast");
    el.innerHTML = ico("check") + "<span>" + esc(message) + "</span>";
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("show"); }, ms || 2600);
  }

  /* ---------- 2. PRODUCTS ----------
     Everything reads products through these functions. In Stage 4 they
     switch from the sample file to the live database. */
  var PRODUCTS = [];
  function allProducts() { return PRODUCTS.filter(function (p) { return p.active; }); }
  function priceOf(p, v) { return v && v.price != null ? v.price : p.price; }
  function getProduct(id) { return allProducts().filter(function (p) { return p.id === id; })[0]; }
  function variantStock(v) { return v.options.reduce(function (sum, o) { return sum + o.stock; }, 0); }
  function totalStock(p) { return p.variants.reduce(function (sum, v) { return sum + variantStock(v); }, 0); }

  /* ---------- 2b. DATABASE (Supabase REST, no extra library needed) ---------- */
  var PLACEHOLDER_IMG = "data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800"><rect width="600" height="800" fill="#efe5d2"/></svg>');
  var api = {
    call: function (path, options) {
      options = options || {};
      var useAuth = options.auth; delete options.auth;
      return (useAuth ? auth.token() : Promise.resolve(null)).then(function (token) {
        var extra = { apikey: cfg.supabase.publishableKey };
        if (token) extra.Authorization = "Bearer " + token;
        options.headers = Object.assign(extra, options.headers || {});
        return fetch(cfg.supabase.url + "/rest/v1/" + path, options);
      }).then(function (res) {
        if (!res.ok) {
          return res.text().then(function (t) {
            var detail = ""; try { detail = JSON.parse(t).message || ""; } catch (e) {}
            var err = new Error("Database request failed (" + res.status + ")");
            err.status = res.status; err.detail = detail; throw err;
          });
        }
        return res.status === 204 ? null : res.text().then(function (t) { return t ? JSON.parse(t) : null; });
      });
    },
    get: function (path) { return api.call(path); },
    rpc: function (name, args, useAuth) {
      return api.call("rpc/" + name, { method: "POST", auth: !!useAuth, headers: { "Content-Type": "application/json" }, body: JSON.stringify(args || {}) });
    },
    insert: function (table, row) {
      return api.call(table, { method: "POST", headers: { "Content-Type": "application/json", Prefer: "return=minimal" }, body: JSON.stringify(row) });
    }
  };

  function imageUrl(path) {
    return /^(https?:\/\/|assets\/)/.test(path) ? path : cfg.supabase.url + "/storage/v1/object/public/product-images/" + path;
  }
  function bySort(a, b) { return (a.sort_order || 0) - (b.sort_order || 0); }

  /* Turns database rows into the same shape products.js uses, so every page works with either source */
  function normalizeProducts(rows, stockRows) {
    var stock = {};
    stockRows.forEach(function (r) { stock[r.variant_id + "|" + r.size_id] = r.quantity; });
    return rows.map(function (r) {
      var sizes = (r.product_sizes || []).slice().sort(bySort);
      var variants = (r.product_variants || []).filter(function (v) { return v.is_active; }).sort(bySort).map(function (v) {
        var options = [];
        sizes.forEach(function (s) {
          var key = v.id + "|" + s.id;
          if (key in stock) options.push({ id: s.id, label: s.label, stock: stock[key] });
        });
        var images = (v.variant_images || []).slice().sort(bySort).map(function (i) { return imageUrl(i.storage_path); });
        return {
          id: v.id, name: v.name, swatch: v.colour_hex || "#d8c6a5",
          images: images.length ? images : [PLACEHOLDER_IMG], options: options,
          price: v.price_override_ngn != null ? v.price_override_ngn : r.price_ngn
        };
      });
      return {
        id: r.slug, name: r.name, category: r.categories ? r.categories.name : "", price: r.price_ngn,
        description: r.description || "", isNew: r.is_new_arrival, featured: r.is_featured, active: true,
        variantLabel: r.variant_label, sizeLabel: r.size_label, hideSoldOut: r.hide_sold_out, variants: variants
      };
    }).filter(function (p) { return p.variants.length; });
  }

  function loadCatalog() { return fetchCatalog(); }
  function fetchCatalog() {
    if (cfg.dataSource !== "supabase") {
      return Promise.resolve({ products: CHEEBEST.sampleProducts, categories: CHEEBEST.categories, delivery: cfg.deliveryLocations });
    }
    var productQuery = "products?select=slug,name,description,price_ngn,is_new_arrival,is_featured,variant_label,size_label,hide_sold_out," +
      "categories(name),product_variants(id,name,colour_hex,sort_order,price_override_ngn,is_active,variant_images(storage_path,sort_order))," +
      "product_sizes(id,label,sort_order)&status=eq.active&order=created_at.desc,name.asc";
    return Promise.all([
      api.get(productQuery),
      api.rpc("storefront_stock"),
      api.get("categories?select=name&is_active=eq.true&order=sort_order"),
      api.get("delivery_locations?select=id,name,fee_ngn&is_active=eq.true&order=sort_order")
    ]).then(function (r) {
      return {
        products: normalizeProducts(r[0], r[1]),
        categories: r[2].map(function (c) { return c.name; }),
        delivery: r[3].map(function (d) { return { id: d.id, name: d.name, fee: d.fee_ngn }; })
      };
    });
  }

  /* ---------- 3. SIGN-IN ----------
     Stored only in this browser for now (no passwords kept).
     Stage 6 replaces the inside of these functions with Supabase. */
  var liveAuth = cfg.dataSource === "supabase";
  function authRequest(path, body, method, token) {
    var hdr = { apikey: cfg.supabase.publishableKey, "Content-Type": "application/json" };
    if (token) hdr.Authorization = "Bearer " + token;
    return fetch(cfg.supabase.url + "/auth/v1/" + path, {
      method: method || "POST", headers: hdr, body: body ? JSON.stringify(body) : undefined
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (d) {
        if (!res.ok) throw new Error(authMessage(d));
        return d;
      });
    }, function () { throw new Error("We couldn’t reach the store. Please check your connection and try again."); });
  }
  function authMessage(d) {
    var m = String(d.msg || d.message || d.error_description || d.error || "").toLowerCase();
    if (/invalid login|invalid credentials/.test(m)) return "That email and password don’t match. Please try again.";
    if (/already (been )?registered|already exists/.test(m)) return "An account with this email already exists. Please sign in instead.";
    if (/not confirmed/.test(m)) return "Please confirm your email first. Check your inbox for our link.";
    if (/password/.test(m)) return "Please choose a stronger password (at least 6 characters).";
    if (/rate|too many|seconds/.test(m)) return "Too many attempts. Please wait a moment and try again.";
    return "Something went wrong. Please try again.";
  }
  function saveSession(d) {
    var meta = d.user.user_metadata || {};
    var session = {
      access_token: d.access_token, refresh_token: d.refresh_token,
      expires_at: Math.floor(Date.now() / 1000) + (d.expires_in || 3600),
      user: { id: d.user.id, email: d.user.email, name: meta.full_name || meta.name || d.user.email.split("@")[0], phone: meta.phone || "" }
    };
    store.set("cb_session", session);
    return session;
  }
  var devAuth = {
    user: function () { return store.get("cb_user", null); },
    token: function () { return Promise.resolve(null); },
    signUp: function (name, email) {
      var accounts = store.get("cb_accounts", {}), key = email.toLowerCase();
      if (accounts[key]) return Promise.resolve({ error: "An account with this email already exists. Please sign in instead." });
      accounts[key] = { name: name, email: email };
      store.set("cb_accounts", accounts); store.set("cb_user", accounts[key]);
      return Promise.resolve({ ok: true });
    },
    signIn: function (email) {
      var account = store.get("cb_accounts", {})[email.toLowerCase()];
      if (!account) return Promise.resolve({ error: "We couldn’t find an account with that email. Please create one to continue." });
      store.set("cb_user", account);
      return Promise.resolve({ ok: true });
    },
    signOut: function () { store.set("cb_user", null); }
  };
  /* Real accounts through Supabase Auth (email + password) */
  var liveAuthApi = {
    user: function () { var s = store.get("cb_session", null); return s ? s.user : null; },
    token: function () {
      var s = store.get("cb_session", null);
      if (!s) return Promise.resolve(null);
      if (s.expires_at - 60 > Date.now() / 1000) return Promise.resolve(s.access_token);
      return authRequest("token?grant_type=refresh_token", { refresh_token: s.refresh_token })
        .then(function (d) { return saveSession(d).access_token; })
        .catch(function () { store.set("cb_session", null); return null; });
    },
    signUp: function (name, email, password, phone) {
      try { localStorage.setItem("cb_keep", "1"); } catch (e) {}
      return authRequest("signup?redirect_to=" + encodeURIComponent(location.origin + "/account.html"), { email: email, password: password, data: { full_name: name, phone: phone || "" } }).then(function (d) {
        if (d.access_token) { saveSession(d); return { ok: true }; }
        return { ok: true, confirm: true };
      }).catch(function (e) { return { error: e.message }; });
    },
    signIn: function (email, password, keep) {
      try { localStorage.setItem("cb_keep", keep === false ? "0" : "1"); } catch (e) {}
      return authRequest("token?grant_type=password", { email: email, password: password })
        .then(function (d) { saveSession(d); return { ok: true }; })
        .catch(function (e) { return { error: e.message }; });
    },
    signOut: function () { store.set("cb_session", null); store.set("cb_profile", null); store.set("cb_admin_session", null); },
    recover: function (email) {
      return authRequest("recover?redirect_to=" + encodeURIComponent(location.origin + "/account.html"), { email: email }).then(function () { return { ok: true }; }).catch(function (e) { return { error: e.message }; });
    },
    setPassword: function (password, token) {
      return authRequest("user", { password: password }, "PUT", token).then(function () { return { ok: true }; }).catch(function (e) { return { error: e.message }; });
    },
    /* Finishes a sign-in that arrives in the page address (Google sign-in or a password-reset link) */
    fromHash: function () {
      var h = new URLSearchParams(location.hash.replace(/^#/, ""));
      var at = h.get("access_token");
      if (!at) return Promise.resolve(null);
      var type = h.get("type") || "oauth";
      history.replaceState(null, "", location.pathname + location.search);
      return fetch(cfg.supabase.url + "/auth/v1/user", { headers: { apikey: cfg.supabase.publishableKey, Authorization: "Bearer " + at } })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (u) {
          if (!u) return null;
          var d = { access_token: at, refresh_token: h.get("refresh_token"), expires_in: Number(h.get("expires_in")) || 3600, user: u };
          saveSession(d);
          return { type: type, token: at };
        }).catch(function () { return null; });
    },
    googleUrl: function (next) {
      return cfg.supabase.url + "/auth/v1/authorize?provider=google&redirect_to=" + encodeURIComponent(location.origin + "/account.html" + (next ? "?next=" + encodeURIComponent(next) : ""));
    }
  };
  function displayName(u) { return isAdminEmail(u.email) ? (cfg.adminName || "Chidinma") : u.name; }
  function isAdminEmail(email) { return !!cfg.adminEmail && String(email || "").toLowerCase() === cfg.adminEmail.toLowerCase(); }
  /* The owner signs in once here and lands in the admin dashboard */
  function adminHandoff(target) {
    var sess = store.get("cb_session", null);
    if (!sess || !isAdminEmail(sess.user.email)) return false;
    store.set("cb_admin_session", { access_token: sess.access_token, refresh_token: sess.refresh_token, expires_at: sess.expires_at, user: { id: sess.user.id, email: sess.user.email } });
    location.replace("admin.html" + (target && target.indexOf("#") > -1 ? target.slice(target.indexOf("#")) : ""));
    return true;
  }
  /* The customer's own record: name, phone and their unique customer code */
  function getProfile(force) {
    var cached = store.get("cb_profile", null), u = auth.user();
    if (!force && cached && u && cached.id === u.id) return Promise.resolve(cached);
    if (!u) return Promise.resolve(null);
    return api.call("profiles?select=id,full_name,phone,customer_code&id=eq." + encodeURIComponent(u.id), { auth: true })
      .then(function (rows) { var p = rows && rows[0]; if (p) store.set("cb_profile", p); return p || null; })
      .catch(function () { return cached || null; });
  }
  var auth = liveAuth ? liveAuthApi : devAuth;

  /* Visitors must sign in to use these pages */
  var PROTECTED = ["bag"];
  if (cfg.requireSignIn && PROTECTED.indexOf(page) > -1 && !auth.user()) {
    location.replace("account.html?next=" + encodeURIComponent(currentFile()));
    return;
  }

  /* ---------- 4. BAG ---------- */
  var cart = {
    items: store.get("cb_cart", []),
    save: function () { store.set("cb_cart", this.items); updateBadge(); },
    key: function (it) { return it.pid + "|" + it.v + "|" + it.size; },
    find: function (key) { return this.items.filter(function (it) { return cart.key(it) === key; })[0]; },
    stockFor: function (it) {
      var p = getProduct(it.pid);
      var v = p && p.variants[it.v];
      var o = v && v.options.filter(function (x) { return x.label === it.size; })[0];
      return o ? o.stock : 0;
    },
    clean: function () {
      this.items = this.items.filter(function (it) { return cart.stockFor(it) > 0; });
      this.items.forEach(function (it) { it.qty = Math.min(it.qty, cart.stockFor(it)); });
    },
    add: function (pid, v, size, qty) {
      if (cfg.accountsEnabled && cfg.requireSignIn && !auth.user()) {
        store.set("cb_pending_add", { pid: pid, v: v, size: size, qty: qty });
        location.href = "account.html?order=1&next=" + encodeURIComponent(currentFile());
        return;
      }
      var item = { pid: pid, v: v, size: size, qty: qty };
      var existing = this.find(this.key(item));
      var max = this.stockFor(item);
      if (existing) existing.qty = Math.min(existing.qty + qty, max);
      else this.items.push({ pid: pid, v: v, size: size, qty: Math.min(qty, max) });
      this.save();
    },
    change: function (key, delta) {
      var it = this.find(key);
      if (!it) return;
      it.qty = Math.max(1, Math.min(it.qty + delta, this.stockFor(it)));
      this.save();
    },
    remove: function (key) {
      this.items = this.items.filter(function (it) { return cart.key(it) !== key; });
      this.save();
    },
    count: function () { return this.items.reduce(function (n, it) { return n + it.qty; }, 0); },
    subtotal: function () {
      return this.items.reduce(function (sum, it) { var p = getProduct(it.pid);
        return sum + priceOf(p, p.variants[it.v]) * it.qty; }, 0);
    }
  };
  /* Chosen delivery location (remembered in this browser) */
  var delivery = {
    get: function () {
      var name = store.get("cb_delivery", null);
      return cfg.deliveryLocations.filter(function (l) { return l.name === name; })[0] || null;
    },
    set: function (name) { store.set("cb_delivery", name || null); },
    options: function () {
      var groups = {};
      cfg.deliveryLocations.forEach(function (l) { (groups[l.fee] = groups[l.fee] || []).push(l.name); });
      var chosen = delivery.get();
      return '<option value="">Choose your area</option>' + Object.keys(groups).sort(function (a, b) { return a - b; }).map(function (fee) {
        return '<optgroup label="' + money(fee) + '">' + groups[fee].map(function (n) {
          return '<option value="' + esc(n) + '"' + (chosen && chosen.name === n ? " selected" : "") + ">" + esc(n) + "</option>";
        }).join("") + "</optgroup>";
      }).join("");
    }
  };
  function totals() {
    var sub = cart.subtotal(), place = delivery.get();
    return { subtotal: sub, place: place, fee: place ? place.fee : 0, total: sub + (place ? place.fee : 0) };
  }

  function lineHTML(it) {
    var p = getProduct(it.pid);
    var v = p.variants[it.v];
    var key = esc(cart.key(it));
    var atMax = it.qty >= cart.stockFor(it);
    return '<div class="line">' +
      '<a href="product.html?id=' + esc(p.id) + '"><img src="' + esc(v.images[0]) + '" alt="' + esc(p.name) + '"></a>' +
      "<div>" +
        '<a class="line__name" href="product.html?id=' + esc(p.id) + '">' + esc(p.name) + "</a>" +
        '<div class="line__meta">' + esc(v.name) + " · " + esc(p.sizeLabel || "Size") + " " + esc(it.size) + "</div>" +
        "<div>" + money(priceOf(p, v)) + "</div>" +
        '<div class="line__row">' +
          '<div class="qty"><button data-action="dec" data-key="' + key + '" aria-label="Decrease quantity"' + (it.qty <= 1 ? " disabled" : "") + '>−</button>' +
          "<span>" + it.qty + "</span>" +
          '<button data-action="inc" data-key="' + key + '" aria-label="Increase quantity"' + (atMax ? " disabled" : "") + ">+</button></div>" +
          '<button class="remove-btn" data-action="remove" data-key="' + key + '">Remove</button>' +
        "</div>" +
      "</div></div>";
  }

  function updateBadge() {
    var n = cart.count();
    $$(".cart-badge").forEach(function (b) {
      b.textContent = n;
      b.classList.toggle("show", n > 0);
    });
  }

  function renderDrawer() {
    var body = $("#drawerBody"), foot = $("#drawerFoot");
    $("#drawerCount").textContent = cart.count() ? "(" + cart.count() + ")" : "";
    if (!cart.items.length) {
      body.innerHTML = '<div class="drawer__empty"><h3>Your bag is empty</h3><p class="muted">Items you add will show up here.</p><a class="btn btn-primary" href="shop.html">Start shopping</a></div>';
      foot.classList.add("hidden");
      return;
    }
    foot.classList.remove("hidden");
    body.innerHTML = cart.items.map(lineHTML).join("");
    var t = totals();
    foot.innerHTML =
      (t.place
        ? '<div class="sum-row"><span>Subtotal</span><span>' + money(t.subtotal) + '</span></div>' +
          '<div class="sum-row"><span>Delivery · ' + esc(t.place.name) + '</span><span>' + money(t.fee) + '</span></div>' +
          '<div class="sum-row"><b>Total</b><b>' + money(t.total) + "</b></div>"
        : '<div class="sum-row"><div>Subtotal<small>Choose your delivery area in your bag</small></div><b>' + money(t.subtotal) + "</b></div>") +
      '<button class="btn btn-primary btn-block" data-action="checkout">Continue to checkout ' + ico("arrow") + "</button>" +
      '<a class="link-quiet" style="text-align:center;justify-self:center" href="bag.html">View full bag</a>';
  }

  function focusDelivery() {
    var field = $("#deliveryField");
    if (!field) return;
    closeAll();
    field.classList.add("invalid");
    field.scrollIntoView({ behavior: "smooth", block: "center" });
    $("#deliverySelect").focus();
    toast("Please choose your delivery area first.");
  }

  function refreshBagViews() {
    updateBadge();
    renderDrawer();
    if (page === "bag") renderBagPage();
  }

  function goCheckout() {
    if (!cart.items.length) return;
    if (!delivery.get()) {
      if (page === "bag") { focusDelivery(); }
      else { location.href = "bag.html?choose=delivery"; }
      return;
    }
    if (cfg.accountsEnabled && !auth.user()) { location.href = "account.html?next=checkout.html"; return; }
    if (cfg.checkoutReady) location.href = "checkout.html";
    else toast("Checkout opens in the next update.");
  }

  /* ---------- 5. PAGE SHELL ---------- */
  var NAV = [
    { label: "Home", href: "index.html", on: page === "home" },
    { label: "Shop", href: "shop.html", on: page === "shop" && !/new=1/.test(location.search) },
    { label: "New arrivals", href: "shop.html?new=1", on: page === "shop" && /new=1/.test(location.search) },
    { label: "Categories", href: "index.html#categories", on: false },
    { label: "Wholesale", href: "wholesale.html", on: page === "wholesale" },
    { label: "Our story", href: "story.html", on: page === "story" }
  ];

  /* Slide-in menu (opens from the left) */
  function menuHTML() {
    var u = cfg.accountsEnabled ? auth.user() : null;
    var head = u
      ? '<div class="drawer-user"><span class="drawer-user__av">' + esc(displayName(u).charAt(0).toUpperCase()) + '</span><div><small>Welcome back</small><b>' + esc(displayName(u).split(" ")[0]) + "</b></div></div>"
      : '<div class="drawer-user"><span class="drawer-user__av">' + ico("user") + '</span><div><b>Welcome to Chee-Best</b><small>Sign in to order and track deliveries</small></div></div>' +
        (cfg.accountsEnabled ? '<div class="drawer-auth"><a class="btn btn-gold" href="account.html">Sign in</a><a class="btn btn-ghost" href="account.html?mode=signup">Create account</a></div>' : "");
    function row(href, label, icon, on) { return '<a href="' + href + '"' + (on ? ' class="active"' : "") + ">" + ico(icon) + "<span>" + label + "</span></a>"; }
    var cats = CHEEBEST.categories.map(function (c) { return '<a href="shop.html?cat=' + encodeURIComponent(c) + '"><span>' + esc(c) + "</span></a>"; }).join("");
    return '<div class="drawer-top">' + head + '<button class="icon-btn" data-action="close-all" aria-label="Close menu">' + ico("close") + "</button></div>" +
      '<div class="drawer-scroll">' +
      '<nav class="drawer-sec" aria-label="Shop"><h4>Shop</h4>' +
        row("index.html", "Home", "arrow", page === "home") + row("shop.html", "All pieces", "arrow", page === "shop" && !/new=1|saved=1/.test(location.search)) +
        row("shop.html?new=1", "New arrivals", "arrow", /new=1/.test(location.search)) + row("shop.html?saved=1", "Saved pieces", "heart", /saved=1/.test(location.search)) + "</nav>" +
      '<nav class="drawer-sec drawer-sec--cats" aria-label="Categories"><h4>Categories</h4>' + cats + "</nav>" +
      '<nav class="drawer-sec" aria-label="More"><h4>More</h4>' +
        (cfg.accountsEnabled ? row("account.html", "My account and orders", "user", page === "account") : "") +
        row("wholesale.html", "Wholesale", "arrow", page === "wholesale") + row("story.html", "Our story", "arrow", page === "story") + row("help.html", "Delivery and help", "truck", page === "help") + "</nav>" +
      (waReady() ? '<a class="drawer-wa" href="' + waLink(cfg.whatsappGreeting) + '" target="_blank" rel="noopener">' + WA_GLYPH + "<span>Chat with us on WhatsApp</span></a>" : "") +
      (u ? '<button class="drawer-out" data-action="signout">Sign out</button>' : "") +
      "</div>";
  }

  function renderChrome() {
    var navLinks = NAV.map(function (n) {
      return '<a href="' + n.href + '"' + (n.on ? ' class="active"' : "") + ">" + n.label + "</a>";
    }).join("");

    $("#chrome").innerHTML =
      '<a class="skip" href="#main">Skip to content</a>' +
      '<header class="site-header" id="siteHeader"><div class="container site-header__inner">' +
        '<button class="icon-btn menu-btn" data-action="open-menu" aria-label="Open menu">' + ico("menu") + "</button>" +
        '<a class="brand" href="index.html" aria-label="Chee-Best Collections home"><span class="brand__name">CHEE-BEST</span><span class="brand__sub">Collections</span></a>' +
        '<nav class="nav" aria-label="Main">' + navLinks + "</nav>" +
        '<div class="header-actions">' +
          '<button class="icon-btn search-ico" data-action="open-search" aria-label="Search">' + ico("search") + "</button>" +
          '<a class="icon-btn" href="shop.html?saved=1" aria-label="Saved pieces">' + ico("heart") + '<span class="badge-count wish-badge"></span></a>' +
          (cfg.accountsEnabled ? '<a class="icon-btn acct-link" href="account.html" aria-label="' + (auth.user() ? "My account" : "Sign in") + '">' + ico("user") + (auth.user() ? '<span class="acct-link__name">Hi, ' + esc(displayName(auth.user()).split(" ")[0]) + "</span>" : "") + "</a>" : "") +
          '<button class="icon-btn" data-action="open-cart" aria-label="Open bag">' + ico("bag") + '<span class="badge-count cart-badge"></span></button>' +
        "</div>" +
      '</div></header>' +
      '<div class="msearch"><div class="container"><button class="msearch__btn" data-action="open-search" aria-label="Search">' + ico("search") + "<span>Search for pieces, colours, categories</span></button></div></div>";

    document.body.insertAdjacentHTML("beforeend",
      '<div class="overlay" id="overlay" data-action="close-all"></div>' +
      '<div class="toast" id="toast" role="status" aria-live="polite"></div>' +

      '<div class="search-panel" id="searchPanel" aria-hidden="true"><div class="container search-panel__inner">' +
        '<form class="search-form" id="searchForm">' + ico("search") +
          '<input id="searchInput" type="search" placeholder="Search for a piece or category" autocomplete="off" aria-label="Search">' +
          '<button type="button" class="search-close" data-action="close-all" aria-label="Close search">Cancel</button></form>' +
        '<div class="search-results" id="searchResults"></div>' +
      "</div></div>" +

      '<aside class="mobile-menu" id="mobileMenu" aria-hidden="true" aria-label="Menu">' + menuHTML() + "</aside>" +

      '<aside class="drawer" id="drawer" aria-label="Your bag" aria-hidden="true">' +
        '<div class="drawer__head"><h3>Your bag<small id="drawerCount"></small></h3><button class="icon-btn" data-action="close-all" aria-label="Close bag">' + ico("close") + "</button></div>" +
        '<div class="drawer__body" id="drawerBody"></div><div class="drawer__foot" id="drawerFoot"></div></aside>');

    var floats = '<button class="to-top" id="toTop" aria-label="Back to top">' + ico("up") + "</button>";
    if (waReady()) floats += '<a class="wa-float" id="waFloat" href="' + esc(waLink()) + '" target="_blank" rel="noopener" aria-label="Chat with us on WhatsApp">' +
      '<span class="wa-float__label">' + ({ product: "Ask about this piece", bag: "Need help ordering?", checkout: "Need help paying?" }[page] || "Chat with us") + '</span><span class="wa-float__icon">' + WA_GLYPH + "</span></a>";
    document.body.insertAdjacentHTML("beforeend", floats);
    setupExtras();
    renderFooter();
  }

  function setWaText(text) { var a = $("#waFloat"); if (a) a.href = waLink(text); }
  function updateWishBadge() {
    var n = wish.ids.length;
    $$(".wish-badge").forEach(function (b) { b.textContent = n; b.classList.toggle("show", n > 0); });
  }
  /* ---------- SEO: canonical link, social preview tags, product structured data ---------- */
  function setMeta(attr, key, val) {
    var el = document.head.querySelector("meta[" + attr + '="' + key + '"]');
    if (!el) { el = document.createElement("meta"); el.setAttribute(attr, key); document.head.appendChild(el); }
    el.setAttribute("content", val);
  }
  function setCanonical(url) {
    var el = document.head.querySelector('link[rel="canonical"]');
    if (!el) { el = document.createElement("link"); el.rel = "canonical"; document.head.appendChild(el); }
    el.href = url; setMeta("property", "og:url", url);
  }
  function addJsonLd(id, data) {
    var el = document.getElementById(id);
    if (!el) { el = document.createElement("script"); el.type = "application/ld+json"; el.id = id; document.head.appendChild(el); }
    el.textContent = JSON.stringify(data);
  }
  function seoBase() {
    var page = document.body.getAttribute("data-page"), origin = location.origin;
    if (!/^https?:/.test(origin)) return;
    var path = location.pathname.replace(/index\.html$/, "");
    setCanonical(origin + path + (page === "product" ? location.search.replace(/[^?]*?(\?id=[^&]*).*/, "$1") : ""));
    if (page === "home") {
      var same = []; if (cfg.contact.instagram) same.push(cfg.contact.instagram);
      addJsonLd("ld-org", { "@context": "https://schema.org", "@type": "Organization", name: cfg.storeName, slogan: cfg.slogan, url: origin + "/", logo: origin + "/favicon.svg",
        areaServed: "Lagos, Nigeria", sameAs: same, contactPoint: [{ "@type": "ContactPoint", contactType: "customer service", telephone: cfg.contact.phone, availableLanguage: "English" }] });
      addJsonLd("ld-site", { "@context": "https://schema.org", "@type": "WebSite", name: cfg.storeName, url: origin + "/" });
    }
  }
  function seoProduct(p) {
    var v0 = p.variants[0], img = v0.images[0] && !/placeholder/i.test(v0.images[0]) ? v0.images[0] : "";
    var inStock = p.variants.some(function (v) { return v.options.some(function (o) { return o.stock > 0; }); });
    var desc = (p.description || (p.name + " from " + cfg.storeName + ". Delivery across Lagos.")).replace(/\s+/g, " ").slice(0, 155);
    setMeta("name", "description", desc);
    setMeta("property", "og:title", p.name + " — " + cfg.storeName);
    setMeta("property", "og:description", desc);
    setMeta("property", "og:type", "product");
    if (img) { setMeta("property", "og:image", img); setMeta("name", "twitter:image", img); }
    if (!/^https?:/.test(location.origin)) return;
    var prices = p.variants.map(function (v) { return v.price; });
    addJsonLd("ld-product", { "@context": "https://schema.org", "@type": "Product", name: p.name, description: desc, category: p.category || undefined,
      image: img ? p.variants.reduce(function (a, v) { return a.concat(v.images); }, []).slice(0, 6) : undefined,
      brand: { "@type": "Brand", name: cfg.storeName },
      offers: { "@type": "AggregateOffer", priceCurrency: "NGN", lowPrice: Math.min.apply(null, prices), highPrice: Math.max.apply(null, prices), offerCount: p.variants.length,
        availability: inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock", url: location.origin + location.pathname + "?id=" + encodeURIComponent(p.id) } });
  }

  function setupExtras() {
    seoBase();
    var lines = $$("#announce .announcement__line");
    if (lines.length > 1) {
      var k = 0;
      setInterval(function () {
        lines[k].classList.remove("on"); k = (k + 1) % lines.length; lines[k].classList.add("on");
      }, 4200);
    }
    var up = $("#toTop"), wa = $("#waFloat");
    up.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: "smooth" }); });
    window.addEventListener("scroll", function () { up.classList.toggle("show", window.scrollY > 700); }, { passive: true });
    if (wa) {
      /* Label slides out every 10s, but never while hovered, the tab is hidden or a panel is open */
      var peek = function () {
        if (document.hidden || openPanel || wa.matches(":hover")) return;
        wa.classList.add("peek");
        setTimeout(function () { wa.classList.remove("peek"); }, 3600);
      };
      setTimeout(peek, 2000);
      setInterval(peek, 10000);
    }
    updateWishBadge();
  }

  function renderFooter() {
    var cats = CHEEBEST.categories.map(function (c) {
      return '<li><a href="shop.html?cat=' + encodeURIComponent(c) + '">' + esc(c) + "</a></li>";
    }).join("");
    var hasContact = !isPlaceholder(cfg.contact.phone) || !isPlaceholder(cfg.contact.email) || !isPlaceholder(cfg.whatsappNumber);
    var ct = cfg.contact, soc = "";
    var FB = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.8 1.4-3.8 3.9v2.3H7.9v3h2.6V21z"/></svg>';
    var TT = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M16.6 3c.3 2.3 1.6 3.7 3.9 3.9v3c-1.4.1-2.700-.3-3.900-1.100v5.300c0 6.600-7.200 8.700-10.100 4-1.900-3.100-.7-8.100 4.400-8.600v3.100c-.4.100-.800.200-1.100.400-1.400.800-1.300 2.700-.4 3.500 1.200 1.100 3.500.300 3.500-1.800V3h3.700Z"/></svg>';
    var IG = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r=".8" fill="currentColor"/></svg>';
    if (ct.facebook) soc += '<a href="' + esc(ct.facebook) + '" target="_blank" rel="noopener" aria-label="Chee-Best on Facebook">' + FB + "</a>";
    if (ct.tiktok) soc += '<a href="' + esc(ct.tiktok) + '" target="_blank" rel="noopener" aria-label="Chee-Best on TikTok">' + TT + "</a>";
    if (ct.instagram) soc += '<a href="' + esc(ct.instagram) + '" target="_blank" rel="noopener" aria-label="Chee-Best on Instagram">' + IG + "</a>";
    var lines = "";
    if (!isPlaceholder(ct.phone)) lines += '<li><span>Call</span><a href="tel:' + esc(ct.phone.replace(/[^+\d]/g, "")) + '">' + esc(ct.phone) + "</a></li>";
    if (waReady()) lines += '<li><span>WhatsApp</span><a href="' + esc(waLink()) + '" target="_blank" rel="noopener">Chat with us</a></li>';
    if (!isPlaceholder(ct.email)) lines += '<li><span>Email</span><a href="mailto:' + esc(ct.email) + '">' + esc(ct.email) + "</a></li>";
    lines += "<li><span>Delivery</span><b>Across Lagos</b></li>";
    $("#footer").innerHTML =
      '<footer class="site-footer"><div class="container">' +
        '<div class="site-footer__top">' +
          '<div class="site-footer__brand"><a class="site-footer__logo" href="index.html" aria-label="Chee-Best Collections home"><img src="favicon.svg" alt="" width="56" height="56"><span><b>CHEE-BEST</b><small>Collections</small></span></a>' +
            '<p class="site-footer__slogan">' + esc(cfg.slogan) + "</p>" +
            '<p class="site-footer__about">Nigerian fashion for retail and wholesale, delivered across Lagos.</p>' +
            (soc ? '<div class="site-footer__social">' + soc + "</div>" : "") + "</div>" +
          "<div><h4>Explore</h4><ul>" + cats + "</ul></div>" +
          '<div><h4>Services</h4><ul><li><a href="shop.html?new=1">New arrivals</a></li><li><a href="wholesale.html">Wholesale</a></li><li><a href="help.html#delivery">Delivery information</a></li><li><a href="story.html">Our story</a></li>' + (cfg.accountsEnabled ? '<li><a href="account.html">My account</a></li>' : "") + "</ul></div>" +
          '<div><h4>Visit &amp; contact</h4><ul class="site-footer__contact">' + lines + "</ul></div>" +
        "</div>" +
        '<div class="site-footer__bottom"><span>© ' + new Date().getFullYear() + " " + esc(cfg.storeName) + ". All rights reserved.</span><span>Made in Lagos, Nigeria</span></div>" +
      "</div></footer>";
  }

  /* Open / close panels */
  var openPanel = null;
  function openThe(el) {
    closeAll();
    el.classList.add("open");
    el.setAttribute("aria-hidden", "false");
    $("#overlay").classList.add("show");
    document.body.classList.add("no-scroll");
    openPanel = el;
    if (el.id === "searchPanel") { renderSearchResults($("#searchInput").value); setTimeout(function () { $("#searchInput").focus(); }, 200); }
  }
  function closeAll() {
    ["searchPanel", "mobileMenu", "drawer"].forEach(function (id) {
      var el = document.getElementById(id);
      el.classList.remove("open");
      el.setAttribute("aria-hidden", "true");
    });
    $("#overlay").classList.remove("show");
    document.body.classList.remove("no-scroll");
    openPanel = null;
  }

  function renderSearchResults(term) {
    var box = $("#searchResults");
    term = term.trim().toLowerCase();
    if (!term) {
      var cats = CHEEBEST.categories.map(function (c) { return '<a class="chip" href="shop.html?cat=' + encodeURIComponent(c) + '">' + esc(c) + "</a>"; }).join("");
      box.innerHTML = (cats ? '<p class="search-label">Browse categories</p><div class="chips">' + cats + "</div>" : "") +
        '<p class="search-label">Just in</p>' + allProducts().slice(0, 4).map(hitHTML).join("");
      return;
    }
    var hits = allProducts().filter(function (p) {
      return (p.name + " " + p.category).toLowerCase().indexOf(term) > -1;
    }).slice(0, 5);
    box.innerHTML = hits.length ? hits.map(hitHTML).join("") : '<p class="muted">No pieces match “' + esc(term) + "”. Try another word.</p>";
  }
  function hitHTML(p) {
    return '<a class="search-hit" href="product.html?id=' + esc(p.id) + '"><img src="' + esc(p.variants[0].images[0]) + '" alt="">' +
      "<div><b>" + esc(p.name) + "</b><small>" + esc(p.category) + "</small></div><span>" + money(p.price) + "</span></a>";
  }

  var onWishChange = null;
  function bindShell() {
    document.addEventListener("click", function (e) {
      var h = e.target.closest("[data-wish]");
      if (h) {
        e.preventDefault();
        var id = h.getAttribute("data-wish"), added = wish.toggle(id);
        $$("[data-wish]").forEach(function (btn) {
          if (btn.getAttribute("data-wish") !== id) return;
          btn.classList.toggle("on", added); btn.setAttribute("aria-pressed", added);
          btn.setAttribute("aria-label", added ? "Remove from saved" : "Save for later");
        });
        updateWishBadge();
        toast(added ? "Saved for later" : "Removed from saved");
        if (onWishChange) onWishChange();
        return;
      }
      var t = e.target.closest("[data-action]");
      if (!t) return;
      var action = t.getAttribute("data-action");
      var key = t.getAttribute("data-key");
      if (action === "open-cart") { renderDrawer(); openThe($("#drawer")); }
      else if (action === "open-search") openThe($("#searchPanel"));
      else if (action === "open-menu") openThe($("#mobileMenu"));
      else if (action === "close-all") closeAll();
      else if (action === "inc") { cart.change(key, 1); refreshBagViews(); }
      else if (action === "dec") { cart.change(key, -1); refreshBagViews(); }
      else if (action === "remove") { cart.remove(key); refreshBagViews(); }
      else if (action === "checkout") goCheckout();
      else if (action === "signout") { auth.signOut(); location.href = "index.html"; }
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && openPanel) closeAll(); });
    $("#searchInput").addEventListener("input", function (e) { renderSearchResults(e.target.value); });
    $("#searchForm").addEventListener("submit", function (e) {
      e.preventDefault();
      var q = $("#searchInput").value.trim();
      location.href = "shop.html" + (q ? "?q=" + encodeURIComponent(q) : "");
    });
    var header = $("#siteHeader");
    window.addEventListener("scroll", function () { header.classList.toggle("scrolled", window.scrollY > 10); header.classList.toggle("compact", window.scrollY > 70); }, { passive: true });
  }

  /* Fade-in on scroll */
  var revealObserver = "IntersectionObserver" in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); revealObserver.unobserve(en.target); } });
  }, { threshold: 0.08, rootMargin: "0px 0px -40px 0px" }) : null;
  function watchReveals() {
    $$(".reveal:not(.in)").forEach(function (el) {
      if (revealObserver) revealObserver.observe(el); else el.classList.add("in");
    });
  }

  /* ---------- 6. CARDS ---------- */
  function cardHTML(p, delay) {
    var v0 = p.variants[0];
    var sold = totalStock(p) === 0;
    var n = p.variants.length;
    var dots = n > 1
      ? '<div class="swatches">' + p.variants.slice(0, 5).map(function (v) { return '<i style="background:' + esc(v.swatch) + '" title="' + esc(v.name) + '"></i>'; }).join("") + (n > 5 ? '<span>+' + (n - 5) + "</span>" : "") + "</div>" : "";
    return '<article class="product-card reveal ' + (delay || "") + '">' + heartBtn(p.id) +
      '<a class="product-card__link" href="product.html?id=' + esc(p.id) + '">' +
      '<div class="product-card__media">' +
        '<img src="' + esc(v0.images[0]) + '" alt="' + esc(p.name) + '" loading="lazy" decoding="async">' +
        (v0.images[1] ? '<img class="alt" src="' + esc(v0.images[1]) + '" alt="" loading="lazy" decoding="async">' : "") +
        (p.isNew ? '<span class="tag">New</span>' : "") + (sold ? '<span class="tag sold">Sold out</span>' : "") +
        '<span class="product-card__cta"><span>View piece</span><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span>' +
      "</div>" +
      '<div class="product-card__info"><div class="product-card__cat">' + esc(p.category) + '</div>' +
      '<div class="product-card__name">' + esc(p.name) + '</div>' +
      '<div class="product-card__row"><div class="product-card__price">' + money(p.price) + "</div>" + dots + "</div></div></a></article>";
  }

  /* ---------- 7. PAGES ---------- */
  function tickerHTML() {
    var group = (cfg.announcements || []).map(function (t) { return "<span>" + esc(t) + '</span><i aria-hidden="true">✦</i>'; }).join("");
    if (!group) return "";
    group = group + group + group;
    return '<div class="ticker"><div class="ticker__track"><div class="ticker__group">' + group + '</div><div class="ticker__group" aria-hidden="true">' + group + "</div></div></div>";
  }

  /* About section photos come from the store's own products once they exist */
  function fillCollage() {
    var imgs = document.querySelectorAll(".collage img");
    if (imgs.length < 3) return;
    var pics = [];
    PRODUCTS.forEach(function (p) {
      var v = p.variants && p.variants[0];
      if (v && v.images && v.images[0] && pics.indexOf(v.images[0]) < 0 && /^https?:|\//.test(v.images[0])) pics.push({ src: v.images[0], name: p.name });
    });
    if (pics.length < 3) return;
    [0, 1, 2].forEach(function (i) { imgs[i].src = pics[i].src; imgs[i].alt = pics[i].name; });
  }

  function initHome() {
    fillCollage();
    var list = allProducts();
    var band = $("#band"); if (band) { var t = tickerHTML(); if (t) band.innerHTML = t; else band.hidden = true; }
    var show = $("#heroShowcase");
    if (show) {
      var picks = list.filter(function (p) { return p.variants[0].images[0]; }).sort(function (a, b) { return (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0); }).slice(0, 3);
      show.innerHTML = picks.map(function (p, i) {
        return '<a class="arch arch--' + (i + 1) + '" href="product.html?id=' + encodeURIComponent(p.id) + '"><img src="' + esc(p.variants[0].images[0]) + '" alt="' + esc(p.name) + '" ' + (i ? 'loading="lazy"' : 'fetchpriority="high"') + '><span class="arch__cap"><b>' + esc(p.name) + "</b><small>" + money(p.price) + "</small></span></a>";
      }).join("");
      if (!picks.length) show.hidden = true;
    }
    var fresh = list.filter(function (p) { return p.isNew; }).concat(list.filter(function (p) { return !p.isNew; })).slice(0, 4);
    $("#newGrid").innerHTML = fresh.map(function (p, i) { return cardHTML(p, "d" + (i % 4)); }).join("");

    $("#catGrid").innerHTML = CHEEBEST.categories.map(function (c, i) {
      var items = list.filter(function (p) { return p.category === c; });
      var img = items.length ? items[0].variants[0].images[0] : "";
      return '<a class="cat-tile reveal" href="shop.html?cat=' + encodeURIComponent(c) + '">' +
        (img ? '<img src="' + esc(img) + '" alt="" loading="lazy" decoding="async">' : "") +
        '<div class="cat-tile__label"><div><h3>' + esc(c) + "</h3><small>" + items.length + (items.length === 1 ? " piece" : " pieces") + "</small></div>" + ico("arrow") + "</div></a>";
    }).join("");
  }

  function initShop() {
    var qs = new URLSearchParams(location.search);
    var st = { cat: qs.get("cat") || "All", q: qs.get("q") || "", sort: "newest", stockOnly: false, sizes: [], newOnly: qs.get("new") === "1", saved: qs.get("saved") === "1" };
    if (CHEEBEST.categories.indexOf(st.cat) < 0) st.cat = "All";

    var order = ["XS", "S", "M", "L", "XL", "XXL"];
    var sizeSet = {};
    allProducts().forEach(function (p) { p.variants.forEach(function (v) { v.options.forEach(function (o) { sizeSet[o.label] = true; }); }); });
    var sizeList = Object.keys(sizeSet).sort(function (a, b) {
      var ia = order.indexOf(a), ib = order.indexOf(b);
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
    });

    $("#shopTabs").innerHTML = ["All"].concat(CHEEBEST.categories).map(function (c) {
      return '<button data-cat="' + esc(c) + '">' + esc(c) + "</button>";
    }).join("");
    $("#sizeChips").innerHTML = sizeList.map(function (s) { return '<button class="chip" data-size="' + esc(s) + '">' + esc(s) + "</button>"; }).join("");
    $("#searchBox").value = st.q;

    function matches(p) {
      if (st.saved && !wish.has(p.id)) return false;
      if (st.newOnly && !p.isNew) return false;
      if (st.cat !== "All" && p.category !== st.cat) return false;
      if (st.q) {
        var hay = (p.name + " " + p.category + " " + p.description + " " + p.variants.map(function (v) { return v.name; }).join(" ")).toLowerCase();
        if (!st.q.toLowerCase().split(/\s+/).every(function (w) { return hay.indexOf(w) > -1; })) return false;
      }
      if (st.stockOnly || st.sizes.length) {
        var ok = p.variants.some(function (v) {
          return v.options.some(function (o) {
            return (!st.sizes.length || st.sizes.indexOf(o.label) > -1) && (!st.stockOnly || o.stock > 0);
          });
        });
        if (!ok) return false;
      }
      return true;
    }

    function render() {
      var list = allProducts().filter(matches);
      var original = allProducts();
      if (st.sort === "newest") list.sort(function (a, b) { return (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0) || original.indexOf(a) - original.indexOf(b); });
      if (st.sort === "price-asc") list.sort(function (a, b) { return a.price - b.price; });
      if (st.sort === "price-desc") list.sort(function (a, b) { return b.price - a.price; });
      if (st.sort === "name") list.sort(function (a, b) { return a.name.localeCompare(b.name); });

      $("#shopEyebrow").textContent = st.saved ? "Your wishlist" : st.newOnly ? "Just in" : "The collection";
      $("#shopTitle").innerHTML = st.saved ? "Saved <em>pieces</em>" : st.newOnly ? "New <em>arrivals</em>" : (st.cat === "All" ? "Shop <em>all</em>" : esc(st.cat));
      $$("#shopTabs button").forEach(function (b) { b.classList.toggle("active", !st.newOnly && !st.saved && b.getAttribute("data-cat") === st.cat); });
      $$("#sizeChips .chip").forEach(function (c) { c.classList.toggle("on", st.sizes.indexOf(c.getAttribute("data-size")) > -1); });
      $("#shopCount").textContent = list.length + (list.length === 1 ? " piece" : " pieces");
      $("#filterBadge").textContent = (st.stockOnly ? 1 : 0) + st.sizes.length ? " (" + ((st.stockOnly ? 1 : 0) + st.sizes.length) + ")" : "";

      $("#shopGrid").innerHTML = list.length ? list.map(function (p, i) { return cardHTML(p, "d" + (i % 4)); }).join("")
        : st.saved && !wish.ids.length ? '<div class="empty"><h3>Nothing saved yet</h3><p class="muted">Tap the heart on any piece to save it here.</p><button class="btn btn-outline" data-reset>Browse all pieces</button></div>'
        : '<div class="empty"><h3>No pieces found</h3><p class="muted">Try a different category or clear your filters.</p><button class="btn btn-outline" data-reset>Clear filters</button></div>';
      watchReveals();

      var params = new URLSearchParams();
      if (st.saved) params.set("saved", "1");
      if (st.newOnly) params.set("new", "1");
      if (st.cat !== "All") params.set("cat", st.cat);
      if (st.q) params.set("q", st.q);
      history.replaceState(null, "", location.pathname + (params.toString() ? "?" + params : ""));
    }

    $("#shopTabs").addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      st.cat = b.getAttribute("data-cat"); st.newOnly = false; st.saved = false; render();
    });
    $("#searchBox").addEventListener("input", function (e) { st.q = e.target.value; render(); });
    $("#sortSelect").addEventListener("change", function (e) { st.sort = e.target.value; render(); });
    $("#filterToggle").addEventListener("click", function () {
      var panel = $("#filters"), open = panel.classList.toggle("open");
      this.setAttribute("aria-expanded", open);
    });
    $("#stockOnly").addEventListener("change", function (e) { st.stockOnly = e.target.checked; render(); });
    $("#sizeChips").addEventListener("click", function (e) {
      var c = e.target.closest(".chip"); if (!c) return;
      var s = c.getAttribute("data-size"), i = st.sizes.indexOf(s);
      if (i > -1) st.sizes.splice(i, 1); else st.sizes.push(s);
      render();
    });
    function reset() {
      st.cat = "All"; st.q = ""; st.sizes = []; st.stockOnly = false; st.newOnly = false; st.saved = false;
      $("#searchBox").value = ""; $("#stockOnly").checked = false; render();
    }
    $("#clearFilters").addEventListener("click", reset);
    onWishChange = function () { if (st.saved) render(); };
    $("#shopGrid").addEventListener("click", function (e) { if (e.target.closest("[data-reset]")) reset(); });
    render();
  }

  /* Counts product views for the admin dashboard: a random id kept in this browser, no personal data */
  function trackView(p) {
    if (cfg.dataSource !== "supabase" || store.get("cb_admin_session", null)) return;
    var vid = store.get("cb_vid", null);
    if (!vid) { vid = "v" + Math.random().toString(36).slice(2) + Date.now().toString(36); store.set("cb_vid", vid); }
    api.rpc("track_product_view", { p_slug: p.id, p_visitor: vid }).catch(function () {});
  }

  function initProduct() {
    var root = $("#pdp");
    var p = getProduct(new URLSearchParams(location.search).get("id"));
    if (!p) {
      root.innerHTML = '<div class="empty"><h3>We couldn’t find that item</h3><p class="muted">It may no longer be available.</p><a class="btn btn-primary" href="shop.html">Back to shop</a></div>';
      return;
    }
    document.title = p.name + " — " + cfg.storeName;
    seoProduct(p);
    trackView(p);
    var st = { v: 0, size: null, qty: 1, img: 0, zoom: false };

    /* Sticky "Add to bag" bar on phones: shows when the main button has scrolled out of view */
    var bar = document.createElement("div");
    bar.className = "buybar"; bar.innerHTML = '<div class="buybar__t"><b></b><span></span></div><button class="btn btn-primary" type="button"></button>';
    document.body.appendChild(bar); document.body.classList.add("has-buybar");
    var barBtn = bar.querySelector("button");
    barBtn.addEventListener("click", function () { var b = root.querySelector("[data-add]"); if (b && !b.disabled) b.click(); });
    var barIo = "IntersectionObserver" in window ? new IntersectionObserver(function (en) { bar.classList.toggle("show", !en[0].isIntersecting); }) : null;
    function syncBuybar() {
      var b = root.querySelector("[data-add]"); if (!b) return;
      bar.querySelector("b").textContent = p.name;
      bar.querySelector("span").textContent = (p.variants[st.v] ? p.variants[st.v].name : "") + (st.size ? " · " + st.size : "");
      barBtn.textContent = b.textContent; barBtn.disabled = b.disabled;
      if (barIo) { barIo.disconnect(); barIo.observe(b); }
    }

    function firstInStock(v) {
      var o = v.options.filter(function (x) { return x.stock > 0; })[0];
      return o ? o.label : null;
    }
    function currentStock() {
      var o = p.variants[st.v].options.filter(function (x) { return x.label === st.size; })[0];
      return o ? o.stock : 0;
    }
    st.size = firstInStock(p.variants[0]);

    function askText() {
      var v = p.variants[st.v];
      return "Hello Chee-Best Collections, I'd like to ask about the " + p.name + " (" + v.name + (st.size ? ", size " + st.size : "") + ") at " + money(priceOf(p, v)) + ".\n" + location.href;
    }

    function render() {
      var v = p.variants[st.v];
      var stock = currentStock();
      setWaText(askText());
      var options = p.hideSoldOut ? v.options.filter(function (o) { return o.stock > 0; }) : v.options;

      var thumbs = v.images.length > 1 ? v.images.map(function (src, i) {
        return '<button class="thumb' + (i === st.img ? " on" : "") + '" data-img="' + i + '" aria-label="Photo ' + (i + 1) + '"><img src="' + esc(src) + '" alt=""></button>';
      }).join("") : "";
      var nav = v.images.length > 1
        ? '<button class="gallery__nav prev" data-step="-1" aria-label="Previous photo">' + ico("left") + '</button><button class="gallery__nav next" data-step="1" aria-label="Next photo">' + ico("right") + '</button><span class="gallery__count">' + (st.img + 1) + " / " + v.images.length + "</span>" : "";

      var variantCards = p.variants.map(function (x, i) {
        return '<button class="variant-card' + (i === st.v ? " on" : "") + '" data-variant="' + i + '"><i style="background:' + esc(x.swatch) + '"></i>' + esc(x.name) + "</button>";
      }).join("");
      var sizeCards = options.map(function (o) {
        return '<button class="size-card' + (o.label === st.size ? " on" : "") + '" data-size="' + esc(o.label) + '"' + (o.stock < 1 ? " disabled" : "") + ">" + esc(o.label) + "</button>";
      }).join("");

      var note = !st.size ? '<div class="stock-note out"><i></i>Currently sold out in this option</div>'
        : stock <= 3 ? '<div class="stock-note low"><i></i>Only ' + stock + " left in this size</div>"
        : '<div class="stock-note"><i></i>In stock and ready to order</div>';
      var minFee = Math.min.apply(null, cfg.deliveryLocations.map(function (l) { return l.fee; }));

      root.innerHTML =
        '<div class="gallery"><div class="gallery__thumbs">' + thumbs + "</div>" +
          '<div class="gallery__main' + (st.zoom ? " zoom" : "") + '" id="mainImg"><img src="' + esc(v.images[st.img]) + '" alt="' + esc(p.name + " — " + v.name) + '">' + nav + "</div></div>" +
        '<div class="pdp__info">' +
          (p.isNew ? '<p class="eyebrow">New arrival</p>' : '<p class="eyebrow">' + esc(p.category) + "</p>") +
          '<div class="pdp__title"><h1>' + esc(p.name) + "</h1>" + heartBtn(p.id, "heart--lg") + '</div><div class="pdp__price">' + money(priceOf(p, v)) + "</div>" +
          '<p class="pdp__desc">' + esc(p.description) + "</p>" +
          '<div class="opt-group"><div class="opt-label">' + esc(p.variantLabel || "Colour / Design") + "<span>" + esc(v.name) + '</span></div><div class="variant-cards">' + variantCards + "</div></div>" +
          '<div class="opt-group"><div class="opt-label">' + esc(p.sizeLabel || "Size") + '</div><div class="size-cards">' + sizeCards + "</div>" + note + "</div>" +
          '<div class="buy-row"><div class="qty"><button data-qty="-1" aria-label="Decrease quantity"' + (st.qty <= 1 ? " disabled" : "") + '>−</button><span>' + st.qty + '</span><button data-qty="1" aria-label="Increase quantity"' + (st.qty >= stock ? " disabled" : "") + ">+</button></div>" +
          '<button class="btn btn-primary" data-add' + (st.size ? "" : " disabled") + ">" + (st.size ? "Add to bag — " + money(priceOf(p, v) * st.qty) : "Sold out") + "</button></div>" +
          (waReady() ? '<a class="btn btn-outline btn-block wa-ask" target="_blank" rel="noopener" href="' + esc(waLink(askText())) + '">' + WA_GLYPH + "Ask about this piece on WhatsApp</a>" : "") +
          '<div class="pdp__facts"><div>' + ico("truck") + "Lagos delivery from " + money(minFee) + "</div><div>" + ico("bank") + "Pay by bank transfer at checkout</div></div>" +
        "</div>";
      watchReveals();
      syncBuybar();
    }

    root.addEventListener("click", function (e) {
      var t;
      if ((t = e.target.closest("[data-img]"))) { st.img = +t.getAttribute("data-img"); render(); }
      else if ((t = e.target.closest("[data-step]"))) {
        var n = p.variants[st.v].images.length;
        st.img = (st.img + +t.getAttribute("data-step") + n) % n; st.zoom = false; render();
      }
      else if ((t = e.target.closest("[data-variant]"))) {
        st.v = +t.getAttribute("data-variant"); st.img = 0; st.qty = 1; st.zoom = false;
        var same = p.variants[st.v].options.filter(function (o) { return o.label === st.size && o.stock > 0; })[0];
        if (!same) st.size = firstInStock(p.variants[st.v]);
        render();
      }
      else if ((t = e.target.closest("[data-size]"))) { st.size = t.getAttribute("data-size"); st.qty = Math.min(st.qty, currentStock()) || 1; render(); }
      else if ((t = e.target.closest("[data-qty]"))) { st.qty = Math.max(1, Math.min(st.qty + +t.getAttribute("data-qty"), currentStock())); render(); }
      else if (e.target.closest("[data-add]")) {
        cart.add(p.id, st.v, st.size, st.qty);
        refreshBagViews();
        toast("Added to your bag");
        renderDrawer(); openThe($("#drawer"));
      }
      else if (e.target.closest("#mainImg") && !e.target.closest(".gallery__nav")) { st.zoom = !st.zoom; render(); }
    });
    render();

    var others = allProducts().filter(function (x) { return x.id !== p.id; });
    var related = others.filter(function (x) { return x.category === p.category; }).concat(others.filter(function (x) { return x.category !== p.category; })).slice(0, 4);
    $("#relatedGrid").innerHTML = related.map(function (x, i) { return cardHTML(x, "d" + i); }).join("");

    var seen = store.get("cb_recent", []).filter(function (id) { return id !== p.id; });
    var shown = seen.map(getProduct).filter(Boolean).slice(0, 4);
    if (shown.length) {
      $("#recentGrid").innerHTML = shown.map(function (x, i) { return cardHTML(x, "d" + i); }).join("");
      $("#recentSection").classList.remove("hidden");
    }
    store.set("cb_recent", [p.id].concat(seen).slice(0, 8));
  }

  function renderBagPage() {
    var root = $("#bagRoot");
    if (!cart.items.length) {
      root.innerHTML = '<div class="empty"><h3>Your bag is empty</h3><p class="muted">Items you add will show up here.</p><a class="btn btn-primary" href="shop.html">Start shopping</a></div>';
      return;
    }
    var t = totals();
    root.innerHTML =
      '<div class="bag-layout"><div>' + cart.items.map(lineHTML).join("") + "</div>" +
      '<aside class="summary"><h3>Order summary</h3>' +
        '<div class="sum-row"><span>Subtotal</span><b>' + money(t.subtotal) + "</b></div>" +
        '<div class="field" id="deliveryField"><label for="deliverySelect">Delivery area (Lagos)</label>' +
          '<select class="input" id="deliverySelect">' + delivery.options() + "</select>" +
          '<span class="field__error">Please choose where we should deliver.</span></div>' +
        '<div class="sum-row"><span>Delivery</span>' + (t.place ? "<b>" + money(t.fee) + "</b>" : '<span class="muted">Choose an area</span>') + "</div>" +
        '<div class="sum-row total"><span>Total</span><b>' + money(t.total) + "</b></div>" +
        '<button class="btn btn-primary btn-block" data-action="checkout">Checkout securely</button>' +
        '<p class="fine">' + ico("bank") + "You’ll pay by bank transfer and upload your receipt at checkout.</p></aside></div>";
    $("#deliverySelect").addEventListener("change", function (e) {
      delivery.set(e.target.value);
      renderBagPage();
      renderDrawer();
    });
    if (/choose=delivery/.test(location.search) && !t.place && !renderBagPage.prompted) {
      renderBagPage.prompted = true;
      setTimeout(focusDelivery, 300);
    }
  }

  /* Simple form checking: each .field can have data-rule="required|email|phone|email-or-phone|min6" */
  function checkField(field) {
    var input = $(".input", field);
    var value = input.value.trim();
    var rules = (field.getAttribute("data-rule") || "").split("|");
    var message = "";
    if (rules.indexOf("required") > -1 && !value) message = "This field is required.";
    else if (value && rules.indexOf("email") > -1 && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) message = "Please enter a valid email address.";
    else if (value && rules.indexOf("email-or-phone") > -1 && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && !/^[+\d][\d\s()-]{6,}$/.test(value)) message = "Enter a valid email or phone number.";
    else if (value && rules.indexOf("phone") > -1 && !/^[+\d][\d\s()-]{6,}$/.test(value)) message = "Please enter a valid phone number.";
    else if (value && rules.indexOf("min6") > -1 && value.length < 6) message = "Use at least 6 characters.";
    else if (value && rules.indexOf("min8") > -1 && value.length < 8) message = "Use at least 8 characters.";
    field.classList.toggle("invalid", !!message);
    var err = $(".field__error", field);
    if (err) err.textContent = message;
    return !message;
  }
  function checkForm(form) {
    var ok = true;
    $$(".field", form).forEach(function (f) { if (!checkField(f)) ok = false; });
    return ok;
  }
  function liveValidate(form) {
    $$(".field", form).forEach(function (f) {
      $(".input", f).addEventListener("blur", function () { checkField(f); });
      $(".input", f).addEventListener("input", function () { if (f.classList.contains("invalid")) checkField(f); });
    });
  }

  function addPasswordToggles(root) {
    var EYE = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>';
    var EYE_OFF = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3l18 18"/><path d="M10.6 6.1A10.7 10.7 0 0 1 12 5c6.4 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.1M6.3 6.8A17.4 17.4 0 0 0 2 12s3.6 7 10 7a9.9 9.9 0 0 0 4-.8"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>';
    Array.prototype.slice.call((root || document).querySelectorAll('input[type="password"]')).forEach(function (input) {
      if (input.parentNode.classList.contains("pw-wrap")) return;
      var wrap = document.createElement("div"); wrap.className = "pw-wrap";
      input.parentNode.insertBefore(wrap, input); wrap.appendChild(input);
      var btn = document.createElement("button"); btn.type = "button"; btn.className = "pw-toggle"; btn.setAttribute("aria-label", "Show password"); btn.innerHTML = EYE;
      btn.addEventListener("click", function () {
        var show = input.type === "password"; input.type = show ? "text" : "password";
        btn.innerHTML = show ? EYE_OFF : EYE; btn.setAttribute("aria-label", show ? "Hide password" : "Show password"); input.focus();
      });
      wrap.appendChild(btn);
    });
  }

  /* ---------- Account: sign in, sign up, reset, orders ---------- */
  var STATUS_LABEL = { pending: "Placed", confirmed: "Confirmed", processing: "Preparing", out_for_delivery: "Out for delivery", delivered: "Delivered", cancelled: "Cancelled" };
  function fmtDate(d, withTime) {
    if (!d) return "";
    var dt = new Date(d);
    return dt.toLocaleDateString("en-NG", { weekday: "short", day: "numeric", month: "short", year: "numeric" }) + (withTime ? ", " + dt.toLocaleTimeString("en-NG", { hour: "numeric", minute: "2-digit" }) : "");
  }
  function trackerHTML(o) {
    if (o.status === "cancelled") return '<div class="trk trk--off"><b>This order was cancelled.</b></div>';
    var paid = o.payment_status === "paid", st = o.status;
    var steps = [
      { t: "Order placed", d: fmtDate(o.created_at), on: true },
      { t: o.receipt_uploaded_at ? "Payment receipt sent" : "Waiting for your receipt", d: o.receipt_uploaded_at ? fmtDate(o.receipt_uploaded_at) : "", on: !!o.receipt_uploaded_at },
      { t: "Payment verified", d: o.payment_verified_at ? fmtDate(o.payment_verified_at) : "", on: paid },
      { t: "Out for delivery", d: o.out_for_delivery_at ? fmtDate(o.out_for_delivery_at) : (o.expected_delivery_date ? "Expected " + fmtDate(o.expected_delivery_date) : ""), on: st === "out_for_delivery" || st === "delivered" },
      { t: "Delivered", d: o.delivered_at ? fmtDate(o.delivered_at, true) : "", on: st === "delivered" }
    ];
    var last = -1; steps.forEach(function (x, i) { if (x.on) last = i; });
    return '<ol class="trk">' + steps.map(function (x, i) {
      return '<li class="' + (x.on ? "on" : "") + (i === last ? " now" : "") + '"><span></span><div><b>' + esc(x.t) + "</b>" + (x.d ? "<small>" + esc(x.d) + "</small>" : "") + "</div></li>";
    }).join("") + "</ol>";
  }
  function orderCardHTML(o, open) {
    var items = (o.order_items || []).map(function (i) { return "<li>" + i.quantity + " × " + esc(i.product_name) + " <small>" + esc([i.variant_name, i.size_label].filter(Boolean).join(" · ")) + "</small></li>"; }).join("");
    var extra = "";
    if (o.expected_delivery_date && o.status !== "delivered" && o.status !== "cancelled") extra += '<p class="ord__meta">Expected delivery: <b>' + esc(fmtDate(o.expected_delivery_date)) + "</b></p>";
    if (o.rider_name && o.status === "out_for_delivery") extra += '<p class="ord__meta">Your rider: <b>' + esc(o.rider_name) + "</b>" + (o.rider_phone ? ' · <a href="tel:' + esc(o.rider_phone) + '">' + esc(o.rider_phone) + "</a>" : "") + "</p>";
    var act = "";
    if (o.status === "out_for_delivery" || o.status === "delivered") {
      if (o.customer_confirmed_at) act = '<p class="ord__ok">You confirmed delivery on ' + esc(fmtDate(o.customer_confirmed_at)) + ". Thank you!</p>";
      else if (o.customer_issue_at) act = '<p class="ord__bad">You told us this order hasn’t arrived. We’ll contact you shortly.</p>';
      else act = '<div class="ord__act"><button class="btn btn-primary" data-recv="' + esc(o.id) + '">I’ve received my order</button><button class="btn btn-outline" data-noreceive="' + esc(o.id) + '">I haven’t received it</button></div>';
    } else if (!o.receipt_uploaded_at && o.status !== "cancelled") {
      act = '<p class="ord__meta">Pay by bank transfer and send us your receipt. <a href="' + (waReady() ? esc(waLink("Hello Chee-Best, my order is " + o.order_number + ". I’d like to send my payment receipt.")) : "help.html") + '" target="_blank" rel="noopener">Send receipt on WhatsApp</a></p>';
    }
    return '<article class="ord"><button class="ord__head" data-toggle aria-expanded="' + (open ? "true" : "false") + '"><div><b>' + esc(o.order_number) + "</b><small>" + esc(fmtDate(o.created_at)) + '</small></div><div class="ord__right"><span class="ord__badge ord__badge--' + esc(o.status) + '">' + esc(STATUS_LABEL[o.status] || o.status) + "</span><b>" + money(o.total_ngn) + "</b></div></button>" +
      '<div class="ord__body"' + (open ? "" : " hidden") + ">" + trackerHTML(o) + extra + '<ul class="ord__items">' + items + "</ul>" + act + "</div></article>";
  }

  function initAccount() {
    if (!cfg.accountsEnabled) { location.replace("index.html"); return; }
    var qs = new URLSearchParams(location.search);
    var next = qs.get("next");
    if (!/^[a-z0-9-]+\.html(\?[^#]*)?$/i.test(next || "")) next = "shop.html";
    var box = $("#authBox");
    var live = liveAuth;

    function afterSignIn(isNew) {
      try { sessionStorage.removeItem("cb_greeted"); sessionStorage.setItem("cb_welcome", isNew ? "new" : "back"); } catch (e) {}
      if (adminHandoff()) return;
      location.href = next;
    }

    /* ---- signed in: Jumia-style account area ---- */
    var TABS_C = [["overview", "Account overview", "user"], ["orders", "My orders", "bag"], ["details", "Account details", "info"], ["password", "Change password", "lock"]];
    var TABS_A = [["overview", "Admin overview", "user"], ["details", "Account details", "info"], ["password", "Change password", "lock"]];
    var acct = { orders: null, tab: "overview" };
    function showSignedIn(flash) {
      var user = auth.user(), admin = isAdminEmail(user.email), tabs = admin ? TABS_A : TABS_C;
      var tab = (location.hash || "").replace("#", "");
      if (!tabs.some(function (t) { return t[0] === tab; })) tab = "overview";
      acct.tab = tab;
      document.title = "My account — " + cfg.storeName;
      $("#authWrap").hidden = true;
      var app = $("#acctApp"); app.hidden = false;
      var nm = displayName(user);
      app.innerHTML = '<div class="container acct__grid">' +
        '<aside class="acct__side"><div class="acct__who"><span class="acct__av">' + esc(nm.charAt(0).toUpperCase()) + '</span><div><b>' + esc(nm) + "</b><small>" + esc(user.email) + "</small></div></div>" +
        '<nav class="acct__nav" aria-label="Account">' + tabs.map(function (t) {
          return '<a href="#' + t[0] + '" data-tab="' + t[0] + '" class="' + (t[0] === tab ? "on" : "") + '">' + ico(t[2]) + "<span>" + t[1] + "</span></a>";
        }).join("") +
        (admin ? "" : '<a href="shop.html?saved=1">' + ico("heart") + "<span>Saved items</span></a>") +
        '<button type="button" data-action="signout" class="acct__out">' + ico("out") + "<span>Sign out</span></button></nav></aside>" +
        '<section class="acct__main" id="acctMain"></section></div>';
      paintTab(flash);
    }
    function paintTab(flash) {
      var user = auth.user(), admin = isAdminEmail(user.email), tab = acct.tab, main = $("#acctMain");
      $$(".acct__nav [data-tab]").forEach(function (a) { a.classList.toggle("on", a.getAttribute("data-tab") === tab); });
      var note = flash ? '<div class="notice" style="margin-bottom:18px">' + esc(flash) + "</div>" : "";
      if (tab === "overview" && admin) {
        main.innerHTML = note + '<h1 class="acct__h">Welcome back, ' + esc(displayName(user)) + '</h1><p class="muted">You’re signed in as the store admin.</p>' +
          '<div class="acct__tiles"><a class="acct__tile acct__tile--dark" href="admin.html#/dashboard" data-admin><b>Open dashboard</b><span>Orders, payments, clients and views</span></a>' +
          '<a class="acct__tile" href="admin.html#/orders" data-admin><b>Orders</b><span>Check payments and update deliveries</span></a>' +
          '<a class="acct__tile" href="admin.html#/products" data-admin><b>Products</b><span>Add and edit what you sell</span></a>' +
          '<a class="acct__tile" href="index.html"><b>View the store</b><span>See what customers see</span></a></div>';
        $$("[data-admin]", main).forEach(function (a) { a.addEventListener("click", function (e) { e.preventDefault(); adminHandoff(a.getAttribute("href")); }); });
      } else if (tab === "overview") {
        main.innerHTML = note + '<h1 class="acct__h">Hello, ' + esc(displayName(user).split(" ")[0]) + '</h1><p class="muted">Here’s a quick look at your account.</p>' +
          '<div class="acct__tiles"><a class="acct__tile" href="#orders" data-tab="orders"><small>Orders</small><b id="tOrders">–</b><span>View and track</span></a>' +
          '<a class="acct__tile" href="shop.html?saved=1"><small>Saved items</small><b>' + wish.ids.length + "</b><span>Pieces you’ve hearted</span></a>" +
          '<div class="acct__tile"><small>Your customer ID</small><b class="mono" id="tCode">–</b><span>Quote it when you contact us</span></div></div>' +
          '<h2 class="acct__sub">Latest order</h2><div id="ordList"><p class="muted">Loading…</p></div>';
        getProfile().then(function (p) { var c = $("#tCode"); if (c) c.textContent = (p && p.customer_code) || "–"; });
        loadOrders(1);
      } else if (tab === "orders") {
        main.innerHTML = note + '<h1 class="acct__h">My orders</h1><p class="muted">Tap an order to see its delivery progress.</p><div id="ordList"><p class="muted">Loading…</p></div>';
        loadOrders();
      } else if (tab === "details") {
        main.innerHTML = note + '<h1 class="acct__h">Account details</h1><form id="detForm" class="acct__form" novalidate><div class="notice hidden" id="detNote"></div>' +
          '<div class="field"><label for="dName">Full name</label><input class="input" id="dName" autocomplete="name" value="' + esc(admin ? displayName(user) : user.name) + '"></div>' +
          '<div class="field"><label for="dEmail">Email address</label><input class="input" id="dEmail" value="' + esc(user.email) + '" disabled></div>' +
          (admin ? "" : '<div class="field"><label for="dPhone">Phone number</label><input class="input" id="dPhone" type="tel" autocomplete="tel"></div><div class="field"><label>Customer ID</label><input class="input mono" id="dCode" disabled></div>') +
          '<button class="btn btn-primary" type="submit">Save changes</button></form>';
        getProfile().then(function (p) { if (!p) return; var ph = $("#dPhone"), cd = $("#dCode"); if (ph) ph.value = p.phone || ""; if (cd) cd.value = p.customer_code || ""; });
        $("#detForm").addEventListener("submit", function (e) {
          e.preventDefault();
          var n = $("#detNote"), name = $("#dName").value.trim(), ph = $("#dPhone");
          n.classList.remove("hidden"); n.classList.add("error");
          if (!name) { n.textContent = "Please enter your name."; return; }
          var body = { full_name: name }; if (ph) body.phone = ph.value.trim();
          api.call("profiles?id=eq." + encodeURIComponent(user.id), { auth: true, method: "PATCH", headers: { "Content-Type": "application/json", Prefer: "return=minimal" }, body: JSON.stringify(body) })
            .then(function () {
              var s = store.get("cb_session", null); if (s) { s.user.name = name; if (ph) s.user.phone = ph.value.trim(); store.set("cb_session", s); }
              store.set("cb_profile", null); n.classList.remove("error"); n.textContent = "Your details have been saved."; toast("Details saved");
            }).catch(function () { n.textContent = "We couldn’t save your details. Please try again."; });
        });
      } else if (tab === "password") {
        main.innerHTML = note + '<h1 class="acct__h">Change password</h1><p class="muted">Choose a new password of at least 8 characters.</p>' +
          '<form id="pwForm" class="acct__form" novalidate><div class="notice hidden" id="pwNote"></div>' +
          '<div class="field"><label for="npw">New password</label><div class="pw"><input class="input" id="npw" type="password" autocomplete="new-password"><button type="button" data-eye aria-label="Show password">' + ico("eye") + "</button></div></div>" +
          '<div class="field"><label for="npw2">Re-enter new password</label><div class="pw"><input class="input" id="npw2" type="password" autocomplete="new-password"><button type="button" data-eye aria-label="Show password">' + ico("eye") + "</button></div></div>" +
          '<button class="btn btn-primary" type="submit">Update password</button></form>';
        $("#pwForm").addEventListener("submit", function (e) {
          e.preventDefault();
          var v = $("#npw").value, v2 = $("#npw2").value, n = $("#pwNote");
          n.classList.remove("hidden"); n.classList.add("error");
          if (v.length < 8) { n.textContent = "Please choose a password of at least 8 characters."; return; }
          if (v !== v2) { n.textContent = "The two passwords don’t match. Please re-enter them."; return; }
          auth.token().then(function (t) { return liveAuthApi.setPassword(v, t); }).then(function (r) {
            if (r.error) { n.textContent = r.error; return; }
            n.classList.remove("error"); n.textContent = "Your password has been updated."; $("#npw").value = ""; $("#npw2").value = ""; toast("Password updated");
          });
        });
      }
    }
    window.addEventListener("hashchange", function () { if (auth.user() && !$("#acctApp").hidden) { var t = location.hash.replace("#", ""); if (t) { acct.tab = t; paintTab(); window.scrollTo({ top: 0 }); } } });
    function loadOrders(limit) {
      var u = auth.user();
      api.call("orders?select=*,order_items(*)&user_id=eq." + encodeURIComponent(u.id) + "&order=created_at.desc&limit=30", { auth: true }).then(function (rows) {
        var list = $("#ordList"); if (!list) return;
        var t = $("#tOrders"); if (t) t.textContent = rows ? rows.length : 0;
        if (!rows || !rows.length) { list.innerHTML = '<div class="acct__empty"><b>No orders yet</b><span>When you place an order, you can follow it here.</span><a class="btn btn-primary" href="shop.html">Start shopping</a></div>'; return; }
        list.innerHTML = (limit ? rows.slice(0, limit) : rows).map(function (o, i) { return orderCardHTML(o, i === 0); }).join("") + (limit && rows.length > 1 ? '<a class="acct__more" href="#orders" data-tab="orders">View all ' + rows.length + " orders</a>" : "");
      }).catch(function () { var l = $("#ordList"); if (l) l.innerHTML = '<p class="muted">We couldn’t load your orders. Please refresh the page.</p>'; });
    }
    function onAcctClick(e) {
      var tab = e.target.closest("[data-tab]");
      if (tab) { e.preventDefault(); acct.tab = tab.getAttribute("data-tab"); history.replaceState(null, "", "#" + acct.tab); paintTab(); window.scrollTo({ top: 0 }); return; }
      var tg = e.target.closest("[data-toggle]");
      if (tg) { var body = tg.nextElementSibling, open = tg.getAttribute("aria-expanded") === "true"; tg.setAttribute("aria-expanded", open ? "false" : "true"); body.hidden = open; return; }
      var r = e.target.closest("[data-recv]"), nr = e.target.closest("[data-noreceive]");
      if (r || nr) {
        var id = (r || nr).getAttribute(r ? "data-recv" : "data-noreceive");
        var note = nr ? window.prompt("Tell us what happened (optional):", "") : null;
        if (nr && note === null) return;
        (r || nr).disabled = true;
        api.rpc("customer_confirm_delivery", { p_order_id: id, p_received: !!r, p_note: note || null }, true).then(function () { toast(r ? "Thank you for confirming" : "We’ve told the store"); loadOrders(); })
          .catch(function () { (r || nr).disabled = false; toast("Something went wrong. Please try again."); });
        return;
      }
      var m = e.target.closest("[data-mode]");
      if (m) { show(m.getAttribute("data-mode")); return; }
      var eye = e.target.closest("[data-eye]");
      if (eye) { var input = $(".input", eye.parentNode); var showing = input.type === "text"; input.type = showing ? "password" : "text"; eye.innerHTML = ico(showing ? "eye" : "eyeoff"); }
    }
    box.addEventListener("click", onAcctClick); $("#acctApp").addEventListener("click", onAcctClick);

    /* ---- signed out ---- */
    function pwField(id, label, hint) {
      return '<div class="field" data-rule="' + (id === "siPass" ? "required" : "required|min8") + '"><label for="' + id + '">' + label + '</label><div class="pw"><input class="input" id="' + id + '" type="password" autocomplete="' + (id === "suPass" || id === "rsPass" || id === "rsPass2" ? "new-password" : "current-password") + '"' + (hint ? ' placeholder="' + hint + '"' : "") + '>' +
        '<button type="button" data-eye aria-label="Show password">' + ico("eye") + '</button></div><span class="field__error"></span></div>';
    }
    function side(mode) {
      var signup = mode === "signup";
      var perks = signup ? [["bag", "Order in a few taps", "Your details are saved for faster checkout."], ["truck", "Track every order", "See payment and delivery progress in one place."], ["heart", "Keep your favourites", "Save pieces and come back to them anytime."]]
        : [["bag", "Pick up where you left off", "Your bag and saved pieces are waiting."], ["truck", "Follow your delivery", "Check where your order is at any time."]];
      $("#authSide").innerHTML = '<p class="eyebrow" style="color:var(--champagne)">Chee-Best Collections</p><h2>' + esc(cfg.slogan) + '</h2>' +
        '<ul class="auth__perks">' + perks.map(function (p) { return "<li>" + ico(p[0]) + "<div><b>" + p[1] + "</b><span>" + p[2] + "</span></div></li>"; }).join("") + "</ul>";
    }
    function showMsg(text, bad) { var n = $("#authError"); n.classList.toggle("error", !!bad); n.textContent = text; n.classList.remove("hidden"); }
    var GOOGLE = '<svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.6 5.9c4.5-4.1 7-10.2 7-17.6z"/><path fill="#FBBC05" d="M10.5 28.7a14.5 14.5 0 0 1 0-9.4l-7.9-6.1a24 24 0 0 0 0 21.6l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.3 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/></svg>';
    function show(mode) {
      side(mode);
      box.classList.remove("auth__box--wide");
      if (mode === "forgot") return showForgot();
      if (mode === "reset") return showReset();
      var signup = mode === "signup";
      document.title = (signup ? "Create your account" : "Sign in") + " — " + cfg.storeName;
      box.innerHTML = '<p class="eyebrow">' + (signup ? "Join Chee-Best" : "Welcome back") + "</p><h1>" + (signup ? "Create your account" : "Sign in") + "</h1>" +
        "<p>" + (signup ? "Create an account to shop, save your details and track every order." : "Sign in to shop and follow your orders.") + "</p>" +
        '<div class="notice error hidden" id="authError" style="margin-bottom:18px"></div>' +
        (cfg.googleSignIn ? '<a class="btn btn-outline btn-block gbtn" href="' + esc(liveAuthApi.googleUrl(next)) + '">' + GOOGLE + "Continue with Google</a><div class=\"or\"><span>or</span></div>" : "") +
        '<form id="authForm" novalidate>' +
          (signup ? '<div class="field" data-rule="required"><label for="suName">Full name</label><input class="input" id="suName" autocomplete="name" placeholder="How should we greet you?"><span class="field__error">Please enter your name.</span></div>' : "") +
          '<div class="field" data-rule="required|email"><label for="authEmail">Email address</label><input class="input" id="authEmail" type="email" autocomplete="email"><span class="field__error"></span></div>' +
          (signup ? '<div class="field" data-rule="required|phone"><label for="suPhone">Phone number</label><input class="input" id="suPhone" type="tel" autocomplete="tel" placeholder="e.g. 0801 234 5678"><span class="field__error">Please enter a valid phone number.</span></div>' : "") +
          pwField(signup ? "suPass" : "siPass", "Password", signup ? "At least 8 characters" : "") +
          (signup ? "" : '<div class="row-between"><label class="check"><input type="checkbox" id="keepMe" checked><span>Keep me logged in</span></label><button type="button" class="link-quiet" data-mode="forgot">Forgot password?</button></div>') +
          '<button class="btn btn-primary btn-block" type="submit">' + (signup ? "Create account" : "Sign in") + "</button></form>" +
        '<p class="auth__switch">' + (signup ? "Already have an account? " : "New to Chee-Best? ") + '<button data-mode="' + (signup ? "signin" : "signup") + '">' + (signup ? "Sign in" : "Create an account") + "</button></p>";
      var form = $("#authForm"); addPasswordToggles(form); liveValidate(form);
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        if (!checkForm(form)) return;
        var email = $("#authEmail").value.trim(), password = $(signup ? "#suPass" : "#siPass").value;
        if (signup && password.length < 8) { showMsg("Please choose a password of at least 8 characters.", true); return; }
        var btn = $("button[type=submit]", form);
        btn.disabled = true; btn.textContent = "Please wait…";
        var run = signup ? auth.signUp($("#suName").value.trim(), email, password, $("#suPhone").value.trim()) : auth.signIn(email, password, $("#keepMe") ? $("#keepMe").checked : true);
        run.then(function (result) {
          if (result.error) { showMsg(result.error, true); btn.disabled = false; btn.textContent = signup ? "Create account" : "Sign in"; return; }
          if (result.confirm) { show("signin"); showMsg("We’ve sent a confirmation link to " + email + ". Open it, then sign in to continue.", false); return; }
          afterSignIn(signup);
        });
      });
    }
    function showForgot() {
      document.title = "Reset password — " + cfg.storeName;
      box.innerHTML = '<p class="eyebrow">Forgot password</p><h1>Reset your password</h1><p>Enter your email and we’ll send you a link to choose a new password.</p>' +
        '<div class="notice error hidden" id="authError" style="margin-bottom:18px"></div>' +
        '<form id="authForm" novalidate><div class="field" data-rule="required|email"><label for="authEmail">Email address</label><input class="input" id="authEmail" type="email" autocomplete="email"><span class="field__error"></span></div>' +
        '<button class="btn btn-primary btn-block" type="submit">Send reset link</button></form><p class="auth__switch"><button data-mode="signin">Back to sign in</button></p>';
      var form = $("#authForm"); liveValidate(form);
      form.addEventListener("submit", function (e) {
        e.preventDefault(); if (!checkForm(form)) return;
        var btn = $("button[type=submit]", form); btn.disabled = true; btn.textContent = "Sending…";
        liveAuthApi.recover($("#authEmail").value.trim()).then(function (r) {
          btn.disabled = false; btn.textContent = "Send reset link";
          if (r.error) showMsg(r.error, true); else showMsg("If an account exists for that email, a reset link is on its way. Check your inbox and spam folder.", false);
        });
      });
    }
    function showReset(token) {
      document.title = "Choose a new password — " + cfg.storeName;
      box.innerHTML = '<p class="eyebrow">New password</p><h1>Choose a new password</h1><p>Pick a password you haven’t used before.</p>' +
        '<div class="notice error hidden" id="authError" style="margin-bottom:18px"></div>' +
        '<form id="authForm" novalidate>' + pwField("rsPass", "New password", "At least 8 characters") + pwField("rsPass2", "Re-enter new password", "") + '<button class="btn btn-primary btn-block" type="submit">Save password</button></form>';
      var form = $("#authForm"); addPasswordToggles(form); liveValidate(form);
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var v = $("#rsPass").value; if (v.length < 8) { showMsg("Please choose a password of at least 8 characters.", true); return; }
        if (v !== $("#rsPass2").value) { showMsg("The two passwords don’t match. Please re-enter them.", true); return; }
        liveAuthApi.setPassword(v, token).then(function (r) {
          if (r.error) showMsg(r.error, true); else { toast("Password updated"); showSignedIn("Your password has been updated."); }
        });
      });
    }

    /* Arrivals from a reset link or Google */
    var arrival = live && location.hash.indexOf("access_token") > -1 ? liveAuthApi.fromHash() : Promise.resolve(null);
    arrival.then(function (res) {
      if (res && res.type === "recovery") { showReset(res.token); return; }
      if (res) { afterSignIn(res.type === "signup"); return; }
      if (/error_code=|error=access_denied/.test(location.hash)) {
        history.replaceState(null, "", location.pathname);
        show("signin");
        var ex = document.createElement("div"); ex.className = "notice error"; ex.style.marginBottom = "18px";
        ex.textContent = "That link has expired or was already used. Try signing in. If your email is not confirmed or you forgot your password, request a new link.";
        box.insertBefore(ex, box.children[3]); return;
      }
      if (auth.user()) { showSignedIn(); return; }
      var gated = qs.get("next");
      if (qs.get("order")) {
        show("signup");
        var on = document.createElement("div"); on.className = "notice"; on.style.marginBottom = "18px";
        on.innerHTML = "<b>Create an account to place your order.</b> It takes a minute, your item will be waiting in your bag, and you can follow your delivery from your account. Already registered? <button class=\"link-quiet\" data-mode=\"signin\">Sign in</button>";
        box.insertBefore(on, box.children[3]);
      } else if (gated) {
        show("signin");
        var n = document.createElement("div"); n.className = "notice"; n.style.marginBottom = "18px";
        n.textContent = "Please sign in or create an account to continue.";
        box.insertBefore(n, box.children[3]);
      } else show(qs.get("mode") === "signup" ? "signup" : "signin");
    });
  }

  function initWholesale() {
    var form = $("#wholesaleForm");
    liveValidate(form);
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!checkForm(form)) return;
      var button = $("button[type=submit]", form);
      var contact = $("#whContact").value.trim();
      var isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact);
      var row = {
        contact_name: $("#whName").value.trim(),
        email: isEmail ? contact : null,
        phone: isEmail ? null : contact,
        product_interest: $("#whProducts").value.trim() || null,
        estimated_quantity: $("#whQty").value.trim() || null,
        message: $("#whMessage").value.trim() || null
      };
      function done() {
        $("#enquiryBox").innerHTML = '<div class="success-box">' + ico("check") + "<h3>Thank you</h3><p class=\"muted\" style=\"max-width:36ch;margin:12px auto 0\">We’ve received your enquiry and will get back to you soon.</p></div>";
      }
      if (cfg.dataSource !== "supabase") {
        var list = store.get("cb_wholesale", []); list.push(row); store.set("cb_wholesale", list); done(); return;
      }
      button.disabled = true;
      api.insert("wholesale_enquiries", row).then(done).catch(function () {
        button.disabled = false;
        var note = $("#whError");
        if (!note) {
          note = document.createElement("div"); note.id = "whError"; note.className = "notice error full";
          form.insertBefore(note, form.firstChild);
        }
        note.textContent = "Sorry, we couldn’t send your enquiry. Please check your connection and try again.";
      });
    });
  }

  function initHelp() {
    var groups = {};
    cfg.deliveryLocations.forEach(function (l) { (groups[l.fee] = groups[l.fee] || []).push(l.name); });
    $("#feeRows").innerHTML = Object.keys(groups).sort(function (a, b) { return a - b; }).map(function (fee) {
      return "<tr><td>" + groups[fee].map(esc).join(", ") + "</td><td>" + money(fee) + "</td></tr>";
    }).join("");
    var lines = [];
    if (!isPlaceholder(cfg.whatsappNumber)) lines.push('<p><a class="btn btn-primary" href="https://wa.me/' + esc(cfg.whatsappNumber) + '" target="_blank" rel="noopener">Chat with us on WhatsApp</a></p>');
    if (!isPlaceholder(cfg.contact.phone)) lines.push("<p>Phone: " + esc(cfg.contact.phone) + "</p>");
    if (!isPlaceholder(cfg.contact.email)) lines.push('<p>Email: <a class="link-quiet" href="mailto:' + esc(cfg.contact.email) + '">' + esc(cfg.contact.email) + "</a></p>");
    if (lines.length) $("#contactBody").innerHTML = lines.join("");
    else $("#contactSection").classList.add("hidden");
  }


  /* ---------- CHECKOUT (Stage 7) ---------- */
  function initCheckout() {
    var root = $("#checkoutRoot");
    var user = auth.user();
    var PHONE_OK = "+234 905 691 0692";
    function note(title, text, linkHref, linkText) {
      root.innerHTML = '<div class="empty"><h3>' + title + '</h3><p class="muted">' + text + "</p>" +
        (linkHref ? '<a class="btn btn-primary" href="' + linkHref + '">' + linkText + "</a>" : "") + "</div>";
    }
    if (cfg.dataSource !== "supabase") { note("Checkout is not switched on", "Orders are taken once the store is connected to its database.", "shop.html", "Back to shop"); return; }
    if (!user) { location.replace("account.html?next=checkout.html"); return; }

    var pending = store.get("cb_pending_order", null);
    if (pending && pending.uid === user.id) { pending.receipt ? showDone(pending) : showPayment(pending); return; }
    if (!cart.items.length) { note("Your bag is empty", "Add something to your bag, then come back to check out.", "shop.html", "Start shopping"); return; }
    var place = delivery.get();
    if (!place) { location.replace("bag.html?choose=delivery"); return; }
    showForm(place);

    function stepsHTML(n) {
      return '<ol class="co-steps">' + ["Delivery details", "Pay by transfer", "We confirm"].map(function (t, i) {
        return '<li class="' + (i + 1 < n ? "done" : i + 1 === n ? "now" : "") + '"><span>' + (i + 1 < n ? ico("check") : i + 1) + "</span>" + t + "</li>";
      }).join("") + "</ol>";
    }
    function copyBtn(value, label) {
      return '<button type="button" class="copy-btn" data-copy="' + esc(value) + '" aria-label="Copy ' + esc(label) + '">Copy</button>';
    }
    function setHead(eyebrow, title, back) {
      $("#coEyebrow").textContent = eyebrow; $("#coTitle").innerHTML = title;
      var b = $("#coBack"); if (back) { b.textContent = back[0]; b.href = back[1]; } else b.classList.add("hidden");
    }

    function showForm(place) {
      setHead("Secure checkout", "Delivery <em>details</em>");
      var t = totals();
      var lines = cart.items.map(function (it) {
        var p = getProduct(it.pid), v = p.variants[it.v];
        return '<div class="co-line"><img src="' + esc(v.images[0]) + '" alt=""><div><b>' + esc(p.name) + "</b><small>" + esc(v.name) + " · " + esc(it.size) + " · Qty " + it.qty + "</small></div><span>" + money(priceOf(p, v) * it.qty) + "</span></div>";
      }).join("");
      root.innerHTML = '<div class="bag-layout"><form id="coForm" novalidate class="co-form">' +
        '<div class="notice error hidden" id="coError"></div>' +
        '<div class="field" data-rule="required"><label for="coName">Full name</label><input class="input" id="coName" autocomplete="name" value="' + esc(user.name || "") + '"><span class="field__error">Please enter your name.</span></div>' +
        '<div class="co-two"><div class="field" data-rule="required|email"><label for="coEmail">Email address</label><input class="input" id="coEmail" type="email" autocomplete="email" value="' + esc(user.email || "") + '"><span class="field__error">Please enter a valid email.</span></div>' +
        '<div class="field" data-rule="required|phone"><label for="coPhone">Phone number</label><input class="input" id="coPhone" type="tel" autocomplete="tel" placeholder="e.g. 0801 234 5678" value="' + esc(user.phone || "") + '"><span class="field__error">Please enter a valid phone number.</span></div></div>' +
        '<div class="co-area"><span><small class="muted">DELIVERY AREA</small><b>' + esc(place.name) + ", Lagos</b></span><a class=\"link-quiet\" href=\"bag.html\">Change</a></div>" +
        '<div class="field" data-rule="required"><label for="coAddress">Delivery address</label><textarea class="input" id="coAddress" rows="3" autocomplete="street-address" placeholder="House number, street and landmark"></textarea><span class="field__error">Please enter your delivery address.</span></div>' +
        '<div class="field"><label for="coNotes">Delivery notes (optional)</label><input class="input" id="coNotes" placeholder="Anything the rider should know"></div>' +
        '<button class="btn btn-primary btn-block" type="submit" id="coSubmit">Place order</button>' +
        '<p class="fine">' + ico("bank") + "Next, you’ll pay by bank transfer and upload your receipt. Your items are held for you once you place the order.</p></form>" +
        '<aside class="summary"><h3>Your order</h3>' + lines +
          '<div class="sum-row"><span>Subtotal</span><b>' + money(t.subtotal) + '</b></div><div class="sum-row"><span>Delivery · ' + esc(place.name) + "</span><b>" + money(t.fee) + '</b></div><div class="sum-row total"><span>Total</span><b>' + money(t.total) + "</b></div></aside></div>";
      var form = $("#coForm"); liveValidate(form);
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        if (!checkForm(form)) { var bad = $(".field.invalid .input", form); if (bad) bad.focus(); return; }
        var items = [], broken = false;
        cart.items.forEach(function (it) {
          var p = getProduct(it.pid), v = p && p.variants[it.v];
          var o = v && v.options.filter(function (x) { return x.label === it.size; })[0];
          if (!o || !o.id) { broken = true; return; }
          items.push({ variant_id: v.id, size_id: o.id, quantity: it.qty });
        });
        var err = $("#coError"), btn = $("#coSubmit");
        if (broken || !items.length) { err.textContent = "Something in your bag has changed. Please review your bag."; err.classList.remove("hidden"); return; }
        btn.disabled = true; btn.textContent = "Placing your order…"; err.classList.add("hidden");
        var snapshot = cart.items.map(function (it) {
          var p = getProduct(it.pid), v = p.variants[it.v];
          return { name: p.name, variant: v.name, size: it.size, qty: it.qty, line: priceOf(p, v) * it.qty };
        });
        api.rpc("place_order", {
          p_customer_name: $("#coName").value.trim(), p_customer_email: $("#coEmail").value.trim(), p_customer_phone: $("#coPhone").value.trim(),
          p_delivery_location_id: place.id, p_delivery_address: $("#coAddress").value.trim(), p_delivery_notes: $("#coNotes").value.trim(), p_items: items
        }, true).then(function (rows) {
          var r = rows && rows[0];
          if (!r) throw new Error("empty");
          var order = { uid: user.id, id: r.order_id, number: r.order_number, total: r.total_ngn, name: $("#coName").value.trim(), phone: $("#coPhone").value.trim(),
            area: place.name, address: $("#coAddress").value.trim(), subtotal: t.subtotal, fee: t.fee, items: snapshot, receipt: false };
          store.set("cb_pending_order", order);
          cart.items = []; cart.save(); renderDrawer();
          showPayment(order);
        }).catch(function (e) {
          var d = e.detail || "";
          var msg = /insufficient_stock|item_unavailable/.test(d) ? "One of your items has just sold out. Please review your bag and try again."
            : /delivery_unavailable/.test(d) ? "That delivery area isn’t available right now. Please choose another in your bag."
            : e.status === 401 || /jwt|not_signed_in/i.test(d) ? "Your session has expired. Please sign in again to place your order."
            : "We couldn’t place your order. Please check your connection and try again.";
          err.innerHTML = esc(msg) + (/sold out|review/.test(msg) ? ' <a class="link-quiet" href="bag.html">Review bag</a>' : /sign in/.test(msg) ? ' <a class="link-quiet" href="account.html?next=checkout.html">Sign in</a>' : "");
          err.classList.remove("hidden"); btn.disabled = false; btn.textContent = "Place order";
          window.scrollTo({ top: 0, behavior: "smooth" });
        });
      });
    }

    function showPayment(o) {
      setHead("Order " + o.number, "Complete your <em>payment</em>");
      var b = cfg.bank;
      root.innerHTML = '<div class="pay">' + stepsHTML(2) +
        '<div class="pay__amount"><small>Amount to transfer</small><b>' + money(o.total) + "</b>" + copyBtn(String(o.total), "amount") + "</div>" +
        '<p class="pay__lead">Thank you, ' + esc(o.name.split(" ")[0]) + ". Your items are reserved for you. Transfer the exact amount to the account below, then tap <b>I’ve paid</b> and upload your receipt.</p>" +
        '<div class="bank-card">' +
          '<div class="bank-row"><span>Bank</span><b>' + esc(b.bankName) + "</b></div>" +
          '<div class="bank-row"><span>Account name</span><b>' + esc(b.accountName) + "</b></div>" +
          '<div class="bank-row"><span>Account number</span><b class="mono">' + esc(b.accountNumber) + "</b>" + copyBtn(b.accountNumber, "account number") + "</div>" +
          '<div class="bank-row"><span>Payment reference</span><b>' + esc(o.number) + "</b>" + copyBtn(o.number, "order number") + "</div>" +
        "</div>" +
        '<p class="fine pay__tip">Put <b>' + esc(o.number) + "</b> in the transfer description so we can match your payment quickly.</p>" +
        '<div id="paidArea"><button class="btn btn-primary btn-block" id="paidBtn">I’ve paid</button>' +
        '<p class="fine center">Your order is confirmed once we verify your payment.</p></div>' +
        '<p class="pay__alt"><button class="link-quiet" id="newOrder">Start a new order instead</button></p></div>';

      root.addEventListener("click", function (e) {
        var c = e.target.closest("[data-copy]");
        if (!c) return;
        var val = c.getAttribute("data-copy");
        var done = function () { toast("Copied"); };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(val).then(done, done); else done();
      });
      $("#newOrder").addEventListener("click", function () {
        if (window.confirm("Your earlier order " + o.number + " will stay unpaid and may be cancelled. Start a new order?")) {
          store.set("cb_pending_order", null); location.href = "shop.html";
        }
      });
      $("#paidBtn").addEventListener("click", function () {
        $("#paidArea").innerHTML = '<div class="upload"><div class="notice error hidden" id="upErr"></div>' +
          '<label class="drop" for="receiptFile"><input type="file" id="receiptFile" accept="image/jpeg,image/png,image/webp,application/pdf"><span class="drop__title">Upload your payment receipt</span><span class="drop__hint" id="dropHint">A screenshot or PDF of your transfer, up to 5 MB</span></label>' +
          '<button class="btn btn-primary btn-block" id="sendReceipt" disabled>Send receipt</button></div>';
        $("#receiptFile").addEventListener("change", function () {
          var f = this.files[0], err = $("#upErr"), ok = true;
          err.classList.add("hidden");
          if (f && !/^(image\/(jpeg|png|webp)|application\/pdf)$/.test(f.type)) { err.textContent = "Please choose a JPG, PNG, WEBP or PDF file."; ok = false; }
          else if (f && f.size > 5 * 1024 * 1024) { err.textContent = "That file is larger than 5 MB. Please choose a smaller one."; ok = false; }
          if (!ok) { err.classList.remove("hidden"); this.value = ""; f = null; }
          $("#dropHint").textContent = f ? f.name : "A screenshot or PDF of your transfer, up to 5 MB";
          $("#sendReceipt").disabled = !f;
        });
        $("#sendReceipt").addEventListener("click", function () {
          var f = $("#receiptFile").files[0], btn = this, err = $("#upErr");
          if (!f) return;
          btn.disabled = true; btn.textContent = "Sending…"; err.classList.add("hidden");
          uploadReceipt(o, f).then(function () {
            o.receipt = true; store.set("cb_pending_order", o); showDone(o);
          }).catch(function (e) {
            err.textContent = e.expired ? "Your session has expired. Please sign in again." : "We couldn’t upload your receipt. Please check your connection and try again.";
            err.classList.remove("hidden"); btn.disabled = false; btn.textContent = "Send receipt";
          });
        });
      });
    }

    function uploadReceipt(o, file) {
      var ext = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "application/pdf": "pdf" }[file.type];
      var path = o.uid + "/" + o.id + "/" + Date.now() + "." + ext;
      return auth.token().then(function (token) {
        if (!token) { var x = new Error("expired"); x.expired = true; throw x; }
        return fetch(cfg.supabase.url + "/storage/v1/object/payment-receipts/" + path, {
          method: "POST", body: file,
          headers: { apikey: cfg.supabase.publishableKey, Authorization: "Bearer " + token, "Content-Type": file.type, "x-upsert": "false" }
        });
      }).then(function (res) {
        if (!res.ok) throw new Error("upload failed");
        return api.rpc("submit_payment_receipt", { p_order_id: o.id, p_receipt_path: path }, true);
      });
    }

    function orderMessage(o) {
      var lines = o.items.map(function (i) { return "• " + i.qty + " × " + i.name + " (" + i.variant + ", " + i.size + ") — " + money(i.line); }).join("\n");
      return "Hello Chee-Best Collections, I’ve just placed order " + o.number + " and uploaded my payment receipt.\n\n" +
        (o.code ? "Customer ID: " + o.code + "\n" : "") + "Name: " + o.name + "\nPhone: " + o.phone + "\nDelivery: " + o.area + ", Lagos\nAddress: " + o.address + "\n\n" + lines + "\n\n" +
        "Subtotal: " + money(o.subtotal) + "\nDelivery: " + money(o.fee) + "\nTotal: " + money(o.total) + "\n\nPlease confirm my payment. Thank you!";
    }

    function showDone(o) {
      setHead("Order " + o.number, "Receipt <em>received</em>");
      root.innerHTML = '<div class="pay done">' + stepsHTML(3) + '<div class="done__icon">' + ico("check") + "</div>" +
        "<h2>Thank you, " + esc(o.name.split(" ")[0]) + ".</h2>" +
        '<p class="pay__lead">We’ve received your receipt for <b>' + esc(o.number) + "</b> (" + money(o.total) + "). We’ll verify your payment and confirm your order, and you can follow every step from your account.</p>" +
        '<div class="done__code" id="doneCode" hidden></div>' +
        (waReady() ? '<a class="btn btn-primary btn-block" id="waSend" target="_blank" rel="noopener" href="' + esc(waLink(orderMessage(o))) + '">' + WA_GLYPH + "Send order details on WhatsApp</a>" : "") +
        '<a class="btn btn-outline btn-block" href="account.html">Track my order</a>' +
        '<a class="btn btn-outline btn-block" id="doneShop" href="shop.html">Continue shopping</a>' +
        '<p class="fine center">Your order is confirmed only after we verify your payment.</p></div>';
      getProfile().then(function (p) {
        if (!p || !p.customer_code) return;
        o.code = p.customer_code;
        var c = $("#doneCode"); c.hidden = false; c.innerHTML = "<small>Your customer ID</small><b>" + esc(p.customer_code) + "</b>";
        var w = $("#waSend"); if (w) w.href = waLink(orderMessage(o));
      });
      $("#doneShop").addEventListener("click", function () { store.set("cb_pending_order", null); });
    }
  }

  /* Speed: start loading a page as soon as someone points at or touches its link */
  (function () {
    var done = {};
    function warm(e) {
      var a = e.target.closest && e.target.closest("a[href]");
      if (!a || a.target === "_blank" || a.origin !== location.origin || !/\.html$/.test(a.pathname) || done[a.pathname]) return;
      done[a.pathname] = 1;
      var l = document.createElement("link"); l.rel = "prefetch"; l.href = a.pathname; document.head.appendChild(l);
    }
    document.addEventListener("pointerover", warm, { passive: true });
    document.addEventListener("touchstart", warm, { passive: true });
  })();


  /* ---------- Home: why shop with us + wholesale card ---------- */
  function renderWhy() {
    var host = $("#why"), items = cfg.whyUs || [];
    if (host) {
      if (!items.length) host.hidden = true;
      else host.innerHTML = '<div class="container"><div class="why__head reveal"><p class="eyebrow">Why shop with us</p><h2>Shopping that feels <em>easy</em></h2></div>' +
        '<ol class="why__grid" style="--n:' + items.length + '">' + items.map(function (it, i) {
          return '<li class="why__item reveal d' + Math.min(i, 3) + '" style="--i:' + i + '"><span class="why__c"><span class="why__ring"></span>' + ico(it.icon || "check") + '<b class="why__n">' + (i + 1) + "</b></span><h3>" + esc(it.title) + "</h3><p>" + esc(it.text) + "</p></li>";
        }).join("") + "</ol></div>";
    }
    var promo = $("#promo");
    if (promo) promo.innerHTML = '<div class="container"><div class="promo reveal"><div class="promo__text"><h2>Buying in bulk? Get wholesale prices.</h2><p>For retailers, resellers and businesses. Tell us what you need and we’ll reply with availability and prices.</p></div>' +
      '<div class="promo__btns"><a class="btn btn-dark" href="wholesale.html">Send an enquiry</a>' + (waReady() ? '<a class="btn btn-ghost-dark" href="' + esc(waLink("Hello Chee-Best, I’d like wholesale prices.")) + '" target="_blank" rel="noopener">Chat on WhatsApp</a>' : "") + "</div></div></div>";
  }

  /* A reset link that lands on any other page is forwarded to the account page, which handles it */
  if (/type=(recovery|signup|magiclink|invite|email_change)|error_code=/.test(location.hash) && document.body.getAttribute("data-page") !== "account") { location.replace("account.html" + location.hash); return; }

  /* ---------- START ---------- */
  renderChrome();
  (function greet() {
    var u = cfg.accountsEnabled && auth.user();
    if (!u) return;
    var first = displayName(u).split(" ")[0], admin = isAdminEmail(u.email);
    var hc = document.querySelector(".hero__content"); if (hc) hc.insertAdjacentHTML("afterbegin", '<p class="eyebrow">Welcome back, ' + esc(first) + "</p>");
    var flag = null;
    try { flag = sessionStorage.getItem("cb_welcome"); sessionStorage.removeItem("cb_welcome"); if (!flag) { if (sessionStorage.getItem("cb_greeted")) return; flag = "back"; } sessionStorage.setItem("cb_greeted", "1"); } catch (e) { return; }
    var text = admin ? "Welcome back, " + first : flag === "new" ? "Welcome to Chee-Best, " + first : "Welcome back to Chee-Best, " + first;
    setTimeout(function () { toast(text, 4200); }, 600);
  })();
  if (page === "home") renderWhy();
  bindShell();
  updateBadge();
  if (page === "account") initAccount();
  if (page === "wholesale") initWholesale();

  loadCatalog().then(function (data) {
    PRODUCTS = data.products;
    if (data.categories.length) CHEEBEST.categories = data.categories;
    if (data.delivery.length) cfg.deliveryLocations = data.delivery;
    cart.clean();
    cart.save();
    renderDrawer();
    renderFooter();
    var mm = $("#mobileMenu"); if (mm) mm.innerHTML = menuHTML();
    var pend = store.get("cb_pending_add", null);
    if (pend && auth.user() && page !== "account") {
      store.set("cb_pending_add", null);
      if (getProduct(pend.pid)) { cart.add(pend.pid, pend.v, pend.size, pend.qty); renderDrawer(); setTimeout(function () { toast("Added to your bag"); }, 600); }
    }
    if (page === "home") initHome();
    if (page === "shop") initShop();
    if (page === "product") initProduct();
    if (page === "bag") renderBagPage();
    if (page === "checkout") initCheckout();
    if (page === "help") initHelp();
    watchReveals();
  }).catch(function (err) {
    if (window.console) console.error(err);
    if (page === "help") initHelp();
    if (["home", "shop", "product", "bag", "checkout"].indexOf(page) > -1) {
      var main = $("main");
      if (main) main.innerHTML = '<div class="container"><div class="empty"><h3>We couldn’t load the collection</h3><p class="muted">Please check your connection and try again.</p><button class="btn btn-primary" onclick="location.reload()">Try again</button></div></div>';
    }
  });
})();

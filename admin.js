/* ==========================================================
   CHEE-BEST ADMIN (Stages 8-9): dashboard, products, orders, clients, delivery, wholesale
   Everything the admin can do is enforced by the database (row-level security
   and permission checks). This file only provides the screens.
   ========================================================== */
(function () {
  "use strict";
  var cfg = CHEEBEST.config, KEY = cfg.supabase.publishableKey, URL_ = cfg.supabase.url;
  var money = CHEEBEST.money;
  var app = document.getElementById("app");

  /* ---------- helpers ---------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  /* The admin session follows the "Keep me logged in" choice: saved on this device, or only until the browser closes */
  function store(k, v) {
    try {
      var dual = k === "cb_admin_session";
      if (v === undefined) { var x = (dual && sessionStorage.getItem(k)) || localStorage.getItem(k); return x ? JSON.parse(x) : null; }
      if (v === null) { localStorage.removeItem(k); if (dual) sessionStorage.removeItem(k); return null; }
      var keep = !dual || localStorage.getItem("cb_keep") !== "0";
      (keep ? localStorage : sessionStorage).setItem(k, JSON.stringify(v));
      if (dual) (keep ? sessionStorage : localStorage).removeItem(k);
    } catch (e) {}
    return null;
  }
  var toastTimer;
  function toast(msg, bad) {
    var el = $("#toast"); el.textContent = msg; el.style.background = bad ? "var(--danger)" : "";
    el.classList.add("show"); clearTimeout(toastTimer); toastTimer = setTimeout(function () { el.classList.remove("show"); }, bad ? 4200 : 2600);
  }
  function slugify(t) { return String(t || "").toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""); }
  function when(d) { try { return new Date(d).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" }); } catch (e) { return d; } }
  function imgUrl(p) { return /^(https?:\/\/|assets\/)/.test(p) ? p : URL_ + "/storage/v1/object/public/product-images/" + p; }
  var STATUS_LABEL = { pending: "Pending", confirmed: "Confirmed", processing: "Processing", out_for_delivery: "Out for delivery", delivered: "Delivered", cancelled: "Cancelled" };
  var PAY_LABEL = { pending: "Awaiting payment", awaiting_verification: "Verify payment", paid: "Paid", failed: "Failed", refunded: "Refunded" };
  function payBadge(s) { return '<span class="badge ' + (s === "paid" ? "ok" : s === "awaiting_verification" ? "" : s === "pending" ? "mute" : "warn") + '">' + esc(PAY_LABEL[s] || s) + "</span>"; }

  /* ---------- session (separate from any customer session) ---------- */
  var SK = "cb_admin_session";
  function saveSession(d) {
    var s = { access_token: d.access_token, refresh_token: d.refresh_token, expires_at: Math.floor(Date.now() / 1000) + (d.expires_in || 3600), user: { id: d.user.id, email: d.user.email } };
    store(SK, s); return s;
  }
  function authReq(path, body) {
    return fetch(URL_ + "/auth/v1/" + path, { method: "POST", headers: { apikey: KEY, "Content-Type": "application/json" }, body: JSON.stringify(body) })
      .then(function (res) { return res.json().catch(function () { return {}; }).then(function (d) { if (!res.ok) throw new Error(authMsg(d)); return d; }); },
        function () { throw new Error("Can’t reach the store right now. Check your internet connection."); });
  }
  function authMsg(d) {
    var m = String(d.msg || d.message || d.error_description || d.error || "").toLowerCase();
    if (/invalid login|invalid credentials/.test(m)) return "That email and password don’t match.";
    if (/already (been )?registered|already exists/.test(m)) return "That email already has an account. Use Sign in instead.";
    if (/not confirmed/.test(m)) return "Please confirm your email first. Check your inbox for our link.";
    if (/password/.test(m)) return "Please choose a stronger password (at least 8 characters).";
    if (/rate|too many|seconds/.test(m)) return "Too many attempts. Please wait a minute and try again.";
    return "Something went wrong. Please try again.";
  }
  function token() {
    var s = store(SK);
    if (!s) return Promise.resolve(null);
    if (s.expires_at - 60 > Date.now() / 1000) return Promise.resolve(s.access_token);
    return authReq("token?grant_type=refresh_token", { refresh_token: s.refresh_token })
      .then(function (d) { return saveSession(d).access_token; })
      .catch(function () { store(SK, null); return null; });
  }

  /* ---------- API (always sends the admin's token) ---------- */
  function call(path, opts) {
    opts = opts || {};
    return token().then(function (t) {
      if (!t) { var e = new Error("expired"); e.expired = true; throw e; }
      var h = Object.assign({ apikey: KEY, Authorization: "Bearer " + t }, opts.headers || {});
      return fetch(URL_ + path, { method: opts.method || "GET", headers: h, body: opts.body });
    }).then(function (res) {
      if (res.ok) return res.status === 204 ? null : res.text().then(function (x) { return x ? JSON.parse(x) : null; });
      return res.text().then(function (x) {
        var d = {}; try { d = JSON.parse(x); } catch (e) {}
        var err = new Error(d.message || d.error || "Request failed (" + res.status + ")");
        err.status = res.status; err.code = d.code; err.detail = d.details || ""; err.expired = res.status === 401 && /jwt|expired/i.test(err.message);
        throw err;
      });
    });
  }
  var rest = function (p, o) { return call("/rest/v1/" + p, o); };
  function jsonOpts(method, body, prefer) {
    return { method: method, headers: Object.assign({ "Content-Type": "application/json" }, prefer ? { Prefer: prefer } : {}), body: body === undefined ? undefined : JSON.stringify(body) };
  }
  var rpc = function (name, args) { return call("/rest/v1/rpc/" + name, jsonOpts("POST", args || {})); };

  function friendly(e) {
    var m = (e && e.message) || "";
    if (e && e.expired) return "Your session has expired. Please sign in again.";
    if (/products_slug_key|slug/.test(m) && /duplicate|unique/i.test(m)) return "That web address (slug) is already used by another product. Please change it.";
    if (/sku/.test(m) && /duplicate|unique/i.test(m)) return "That SKU is already used by another option. SKUs must be unique.";
    if (/has_orders/.test(m)) return "This item is part of customer orders, so it can’t be deleted. Archive the product or switch the option off instead.";
    if (/permission_denied|row-level security|42501/.test(m + (e.code || ""))) return "You don’t have permission to do that.";
    if (/payment_not_confirmed/.test(m)) return "Confirm the payment first. An order can only move forward once it’s marked as paid.";
    if (/cancelled_order_payment/.test(m)) return "This order is cancelled, so it can’t be marked as paid.";
    if (/cannot be re-opened/.test(m)) return "A cancelled order can’t be re-opened. The customer needs to place a new order.";
    if (/size_not_found/.test(m)) return "One of the sizes could not be found. Please save the sizes first.";
    var cc = m.match(/check constraint "([a-z_]+)"/);
    if (cc) {
      var CHECKS = { products_check: "The old price must be higher than the price (it is the “was” price). Make it higher, or leave it empty.", products_price_ngn_check: "The price can’t be negative.", products_name_check: "The product name must be 1 to 160 characters.",
        products_slug_check: "The page link name can only use lowercase letters, numbers and single dashes.", products_size_label_check: "The size heading must be 1 to 40 characters.", products_variant_label_check: "The colour/design heading must be 1 to 40 characters.",
        product_sizes_label_check: "A size name must be 1 to 20 characters.", product_variants_name_check: "A colour/design name must be 1 to 80 characters.", product_variants_colour_hex_check: "A swatch colour must look like #A1B2C3.",
        product_variants_price_override_ngn_check: "A special option price can’t be negative.", inventory_quantity_check: "Stock can’t be negative." };
      return CHECKS[cc[1]] || "One of the values isn’t allowed (" + cc[1].replace(/_/g, " ") + "). Please check the fields and try again.";
    }
    if (/Failed to fetch|NetworkError|network/i.test(m)) return "Can’t reach the store right now. Check your internet connection.";
    return m || "Something went wrong. Please try again.";
  }
  function handleErr(e) {
    if (e && e.expired) { store(SK, null); renderLogin("Your session has expired. Please sign in again."); return; }
    toast(friendly(e), true);
  }

  /* ---------- LOGIN / ACCESS ---------- */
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

  function renderLogin(notice) {
    document.title = "Admin sign in — " + cfg.storeName;
    app.innerHTML = '<div class="adm-login"><div class="adm-login__box">' +
      '<div class="brand-mark">CHEE-BEST</div><div><p class="eyebrow" style="margin-bottom:10px">Store admin</p><h1>Sign in</h1></div>' +
      (notice ? '<div class="notice" id="loginNote">' + esc(notice) + "</div>" : '<div class="notice error hidden" id="loginNote"></div>') +
      '<form id="loginForm" novalidate style="display:grid;gap:16px">' +
        '<div class="field"><label for="lEmail">Email address</label><input class="input" id="lEmail" type="email" autocomplete="email"></div>' +
        '<div class="field"><label for="lPass">Password</label><input class="input" id="lPass" type="password" autocomplete="current-password"></div>' +
        '<label class="check"><input type="checkbox" id="lKeep" checked><span>Keep me logged in</span></label>' +
        '<button class="btn btn-primary btn-block" type="submit">Sign in</button></form>' +
      '<p class="fine muted" style="font-size:.76rem">Not the store owner? <a class="linkbtn" href="index.html">Go to the shop</a></p></div></div>';
    addPasswordToggles(app);
    function note(msg, bad) { var n = $("#loginNote"); n.textContent = msg; n.classList.toggle("error", !!bad); n.classList.remove("hidden"); }
    $("#loginForm").addEventListener("submit", function (e) {
      e.preventDefault();
      var email = $("#lEmail").value.trim(), pass = $("#lPass").value, btn = $("#loginForm button[type=submit]");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return note("Please enter a valid email address.", true);
      if (!pass) return note("Please enter your password.", true);
      btn.disabled = true; btn.textContent = "Please wait…";
      try { localStorage.setItem("cb_keep", $("#lKeep").checked ? "1" : "0"); } catch (e2) {}
      authReq("token?grant_type=password", { email: email, password: pass })
        .then(function (d) { saveSession(d); boot(); })
        .catch(function (err) { btn.disabled = false; btn.textContent = "Sign in"; note(err.message, true); });
    });
  }

  function renderNoAccess(reason) {
    var s = store(SK);
    app.innerHTML = '<div class="adm-login"><div class="adm-login__box"><div class="brand-mark">CHEE-BEST</div><h1>No admin access</h1>' +
      '<div class="notice error">' + esc(reason) + "</div>" +
      '<p class="muted" style="font-size:.88rem">You are signed in as <b>' + esc(s ? s.user.email : "") + '</b>.</p>' +
      '<button class="btn btn-outline btn-block" id="out">Sign out</button><a class="linkbtn" href="index.html">Go to the shop</a></div></div>';
    $("#out").addEventListener("click", signOut);
  }
  function signOut() { store(SK, null); location.hash = ""; renderLogin(); }

  /* Is this signed-in user an admin? If not, try activating the owner's account. */
  function checkAccess() {
    return rpc("has_permission", { p_permission: "catalog.manage" }).then(function (ok) {
      if (ok === true) return { ok: true };
      return rpc("claim_admin").then(function () {
        return rpc("has_permission", { p_permission: "catalog.manage" }).then(function (ok2) { return { ok: ok2 === true }; });
      }, function (e) {
        var m = e.message || "";
        if (/not_authorized_email/.test(m)) return { ok: false, reason: "This account is not the store’s official admin account, so it has no access to the admin area." };
        if (/already exists/.test(m)) return { ok: false, reason: "An admin already exists for this store. Ask the owner to grant your access." };
        if (/confirmed account/.test(m)) return { ok: false, reason: "Please confirm your email address first (check your inbox), then sign in again." };
        throw e;
      });
    });
  }

  /* ---------- SHELL ---------- */
  var CATS = [];
  var dirty = false;
  /* Phone layout: slim top bar + bottom tab bar + "More" sheet (the pattern used by big commerce admin apps) */
  var TAB_ICONS = {
    dashboard: '<path d="M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1h-4v-5H9v5H5a1 1 0 0 1-1-1z"/>',
    orders: '<path d="M6 8h12l-1 12H7zM9 8V6a3 3 0 0 1 6 0v2"/>',
    products: '<path d="M3 12 12 3h8v8l-9 9z"/><circle cx="15.5" cy="8.5" r="1.2"/>',
    clients: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.200 6 5.500M16 5.200a3.200 3.200 0 0 1 0 5.600M18 14.800c1.800.8 3 2.600 3 5.200"/>',
    more: '<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>'
  };
  function mobileChrome(active, s) {
    var tabs = [["dashboard", "Home"], ["orders", "Orders"], ["products", "Products"], ["clients", "Clients"]].map(function (t) {
      return '<a href="#/' + t[0] + '" class="' + (active === t[0] ? "on" : "") + '"><span class="adm__ti"><svg viewBox="0 0 24 24" aria-hidden="true">' + TAB_ICONS[t[0]] + "</svg></span><em>" + t[1] + "</em></a>";
    }).join("");
    var moreOn = active === "delivery" || active === "enquiries";
    return '<header class="adm__bar"><b>CHEE-BEST</b><small>Admin</small></header>' +
      '<nav class="adm__tabs" aria-label="Admin sections">' + tabs +
        '<button type="button" id="moreBtn" class="' + (moreOn ? "on" : "") + '" aria-haspopup="dialog"><span class="adm__ti"><svg viewBox="0 0 24 24" aria-hidden="true">' + TAB_ICONS.more + "</svg></span><em>More</em></button></nav>" +
      '<div class="adm__scrim" id="moreScrim" hidden></div>' +
      '<div class="adm__sheet" id="moreSheet" role="dialog" aria-modal="true" aria-label="More" hidden><span class="adm__grab"></span>' +
        '<div class="adm__sheet-who"><span class="adm__av">' + esc(((s && s.user.email) || "A").charAt(0).toUpperCase()) + "</span><div><b>Store admin</b><small>" + esc(s ? s.user.email : "") + "</small></div></div>" +
        '<div class="adm__rows">' +
        '<a href="#/delivery" class="' + (active === "delivery" ? "on" : "") + '"><span class="adm__ri"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h11v10H3zM14 9h4l3 3v4h-7"/><circle cx="7" cy="18" r="1.6"/><circle cx="17" cy="18" r="1.6"/></svg></span><span>Delivery areas<small>Fees and locations</small></span></a>' +
        '<a href="#/enquiries" class="' + (active === "enquiries" ? "on" : "") + '"><span class="adm__ri"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H8l-4 4z"/></svg></span><span>Wholesale enquiries<small>Messages from businesses</small></span></a>' +
        '<a href="index.html" target="_blank" rel="noopener"><span class="adm__ri"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9l1-5h14l1 5M5 9v11h14V9M9 20v-6h6v6"/></svg></span><span>View store<small>Opens in a new tab</small></span></a>' +
        '<button type="button" id="signout2" class="out"><span class="adm__ri"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4H5v16h4M16 8l4 4-4 4M20 12H9"/></svg></span><span>Sign out</span></button>' +
        "</div></div>";
  }
  function bindMobileChrome() {
    var btn = $("#moreBtn"), sheet = $("#moreSheet"), scrim = $("#moreScrim"); if (!btn) return;
    var timer;
    /* swipe the sheet down to close it */
    var y0 = null;
    sheet.addEventListener("touchstart", function (e) { if (sheet.scrollTop <= 0) y0 = e.touches[0].clientY; }, { passive: true });
    sheet.addEventListener("touchmove", function (e) { if (y0 === null) return; var d = e.touches[0].clientY - y0; if (d > 0) { sheet.style.transition = "none"; sheet.style.transform = "translateY(" + d + "px)"; } }, { passive: true });
    sheet.addEventListener("touchend", function (e) {
      if (y0 === null) return; var d = e.changedTouches[0].clientY - y0; y0 = null;
      sheet.style.transition = ""; sheet.style.transform = "";
      if (d > 90) set(false);
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !sheet.hidden) set(false); });
    function set(open) {
      clearTimeout(timer);
      if (open) {
        sheet.hidden = scrim.hidden = false;
        void sheet.offsetWidth;
        sheet.classList.add("open"); scrim.classList.add("open"); document.body.classList.add("sheet-open"); btn.setAttribute("aria-expanded", "true");
      } else {
        sheet.classList.remove("open"); scrim.classList.remove("open"); document.body.classList.remove("sheet-open"); btn.setAttribute("aria-expanded", "false");
        timer = setTimeout(function () { sheet.hidden = scrim.hidden = true; }, 380);
      }
    }
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !sheet.hidden) set(false); });
    btn.addEventListener("click", function () { set(sheet.hidden || !sheet.classList.contains("open")); });
    scrim.addEventListener("click", function () { set(false); });
    sheet.addEventListener("click", function (e) { if (e.target.closest("a")) set(false); });
    $("#signout2").addEventListener("click", function () { if (!dirty || confirm("You have unsaved changes. Sign out anyway?")) { dirty = false; signOut(); } });
  }

  /* Red count on Orders for payments waiting to be checked, also in the tab title */
  var baseTitle = "";
  function refreshAlert() {
    rest("orders?select=id&payment_status=eq.awaiting_verification&limit=200").then(function (rows) {
      var n = rows ? rows.length : 0;
      $$('a[href="#/orders"]').forEach(function (a) {
        if (!a.closest(".adm__nav, .adm__tabs")) return;
        var d = $(".alert-dot", a); if (d) d.remove();
        if (n) { var b = document.createElement("span"); b.className = "alert-dot"; b.textContent = n; a.appendChild(b); }
      });
      var t = document.title.replace(/^\(\d+\)\s*/, ""); document.title = n ? "(" + n + ") " + t : t;
    }).catch(function () {});
  }
  function shell(active, title, eyebrow, actions, body) {
    var s = store(SK);
    var nav = [["dashboard", "Dashboard"], ["orders", "Orders"], ["products", "Products"], ["clients", "Clients"], ["delivery", "Delivery"], ["enquiries", "Wholesale"]].map(function (n) {
      return '<a href="#/' + n[0] + '" class="' + (active === n[0] ? "on" : "") + '">' + n[1] + "</a>";
    }).join("");
    app.innerHTML = '<div class="adm"><aside class="adm__side"><div class="adm__brand"><b>CHEE-BEST</b><small>Admin</small></div>' +
      '<nav class="adm__nav" aria-label="Admin">' + nav + "</nav>" +
      '<div class="adm__who"><span class="adm__email">' + esc(s ? s.user.email : "") + '</span><a href="index.html" target="_blank" rel="noopener">View store</a><button id="signout">Sign out</button></div></aside>' +
      '<main class="adm__main"><div class="adm__top"><div><p class="eyebrow">' + esc(eyebrow) + "</p><h1>" + title + "</h1></div><div>" + (actions || "") + "</div></div>" + body + "</main>" + mobileChrome(active, s) + "</div>";
    $("#signout").addEventListener("click", function () { if (!dirty || confirm("You have unsaved changes. Sign out anyway?")) { dirty = false; signOut(); } });
    bindMobileChrome();
    refreshAlert();
    window.scrollTo(0, 0);
  }

  /* ---------- TIME PERIODS (shared by dashboard, clients, orders, views) ---------- */
  var PERIODS = [["all", "All time"], ["today", "Today"], ["7d", "Last 7 days"], ["30d", "Last 30 days"], ["6m", "Last 6 months"], ["1y", "Last year"]];
  function currentPeriod() { var p = store("cb_admin_period"); return PERIODS.some(function (x) { return x[0] === p; }) ? p : "all"; }
  function periodFrom(key) {
    var d = new Date();
    if (key === "today") { d.setHours(0, 0, 0, 0); return d.toISOString(); }
    if (key === "7d") { d.setDate(d.getDate() - 7); return d.toISOString(); }
    if (key === "30d") { d.setDate(d.getDate() - 30); return d.toISOString(); }
    if (key === "6m") { d.setMonth(d.getMonth() - 6); return d.toISOString(); }
    if (key === "1y") { d.setFullYear(d.getFullYear() - 1); return d.toISOString(); }
    return null;
  }
  function periodLabel(key) { return (PERIODS.filter(function (x) { return x[0] === key; })[0] || PERIODS[0])[1].toLowerCase(); }
  function periodSelect() {
    var cur = currentPeriod();
    return '<label class="period"><span>Show</span><select class="input" id="period" aria-label="Time period">' + PERIODS.map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === cur ? " selected" : "") + ">" + x[1] + "</option>"; }).join("") + "</select></label>";
  }
  function onPeriod(fn) { var el = $("#period"); if (el) el.addEventListener("change", function () { store("cb_admin_period", el.value); fn(); }); }
  function csv(name, head, rows) {
    var q = function (v) { v = String(v == null ? "" : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var text = [head].concat(rows).map(function (r) { return r.map(q).join(","); }).join("\n");
    var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["﻿" + text], { type: "text/csv" })); a.download = name + ".csv"; document.body.appendChild(a); a.click(); a.remove();
  }

  /* ---------- DASHBOARD ---------- */
  function viewDashboard() {
    document.title = "Dashboard — Admin";
    shell("dashboard", "Dashboard", "Overview", periodSelect(), '<div class="stats">' + '<div class="stat sk"></div>'.repeat(4) + "</div>");
    onPeriod(viewDashboard);
    var per = currentPeriod(), pl = periodLabel(per);
    rpc("admin_dashboard", { p_from: periodFrom(per) }).then(function (d) {
      function stat(label, value, sub, cls, href) { return '<div class="stat ' + (cls || "") + '"><small>' + label + "</small><b>" + value + "</b><span>" + (sub || "&nbsp;") + "</span>" + (href ? '<a href="' + href + '" aria-label="' + label + '"></a>' : "") + "</div>"; }
      var stats = '<div class="stats">' +
        stat("Clients signed up", d.customers == null ? "–" : d.customers, "View list →", "gold", "#/clients") +
        stat("Orders", d.orders_total, "View list →", "gold", "#/orders") +
        stat("Verified revenue", money(d.revenue_paid), per === "all" ? "Paid orders" : "Paid orders, " + pl) +
        stat("Product views", d.views, "View products →", "gold", "#/views") +
        stat("Payments to verify", d.awaiting_verification, "Receipts uploaded (now)", d.awaiting_verification > 0 ? "warn" : "", "#/orders") +
        stat("Awaiting payment", d.unpaid, "Orders placed, not yet paid (now)") +
        stat("Active products", d.products_active, d.products_draft + " in draft", "", "#/products") +
        stat("Low stock", d.low_stock, d.out_of_stock + " sizes sold out (now)", d.low_stock > 0 || d.out_of_stock > 0 ? "warn" : "") + "</div>";
      var orders = d.recent_orders.length ? '<div class="table-wrap"><table class="tbl"><thead><tr><th>Order</th><th>Customer</th><th class="num">Total</th><th>Payment</th><th>Placed</th></tr></thead><tbody>' +
        d.recent_orders.map(function (o) { return "<tr><td><b>" + esc(o.order_number) + "</b></td><td>" + esc(o.customer_name) + '</td><td class="num">' + money(o.total_ngn) + "</td><td>" + payBadge(o.payment_status) + "</td><td>" + esc(when(o.created_at)) + "</td></tr>"; }).join("") + "</tbody></table></div>"
        : '<p class="empty-note">No orders yet. New orders will appear here.</p>';
      var low = d.low_stock_items.length ? '<ul class="list-plain">' + d.low_stock_items.map(function (i) {
        return '<li><span><a href="#/products/' + esc(i.product_id) + '">' + esc(i.name) + "</a><br><small class=\"muted\">" + esc(i.variant) + " · " + esc(i.size) + '</small></span><span class="badge ' + (i.quantity === 0 ? "warn" : "") + '">' + (i.quantity === 0 ? "Sold out" : i.quantity + " left") + "</span></li>";
      }).join("") + "</ul>" : '<p class="empty-note">Nothing is running low.</p>';
      var top = d.top_viewed.length ? '<ul class="list-plain">' + d.top_viewed.map(function (t, i) {
        return '<li><span>' + (i + 1) + '. <a href="#/products/' + esc(t.product_id) + '">' + esc(t.name) + '</a></span><span class="muted" style="font-size:.8rem">' + t.views + " views · " + t.visitors + (t.visitors === 1 ? " visitor" : " visitors") + "</span></li>";
      }).join("") + "</ul>" : '<p class="empty-note">No product views ' + (per === "all" ? "yet" : "in this period") + ". Views appear as shoppers open product pages.</p>";
      $(".stats").outerHTML = stats +
        '<div class="two-col"><div class="panel"><div class="panel__head"><h2>Recent orders</h2><a class="linkbtn" href="#/orders">All orders</a></div>' + orders + "</div>" +
        '<div><div class="panel"><div class="panel__head"><h2>Most viewed products</h2><a class="linkbtn" href="#/views">See all</a></div><p class="hint">Unique visitors are counted per device. Showing: ' + esc(pl) + ".</p>" + top + "</div>" +
        '<div class="panel"><div class="panel__head"><h2>Stock alerts</h2><a class="linkbtn" href="#/products">All products</a></div>' + low + "</div></div></div>" +
        (d.wholesale_new ? '<div class="panel"><b>' + d.wholesale_new + " new wholesale " + (d.wholesale_new === 1 ? "enquiry" : "enquiries") + "</b><p class=\"hint\" style=\"margin:6px 0 0\"><a class=\"linkbtn\" href=\"#/enquiries\">Review enquiries →</a></p></div>" : "");
    }).catch(handleErr);
  }

  /* ---------- CLIENTS ---------- */
  function viewClients() {
    document.title = "Clients — Admin";
    shell("clients", "Clients", "People who signed up", periodSelect(), '<div class="panel"><div class="sk"></div></div>');
    onPeriod(viewClients);
    var per = currentPeriod(), q = "";
    function load() {
      rpc("admin_clients", { p_from: periodFrom(per), p_q: q || null }).then(function (rows) {
        var tbl = rows.length ? '<div class="table-wrap"><table class="tbl"><thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Joined</th><th class="num">Orders</th><th class="num">Spent (paid)</th><th></th></tr></thead><tbody>' + rows.map(function (c) {
          return "<tr><td><b>" + esc(c.name) + "</b></td><td>" + esc(c.email) + "</td><td>" + esc(c.phone || "–") + "</td><td>" + esc(when(c.joined)) + '</td><td class="num">' + c.orders + '</td><td class="num">' + money(c.spent) + '</td><td><a class="linkbtn" href="#/orders?q=' + encodeURIComponent(c.email) + '">Orders</a></td></tr>';
        }).join("") + "</tbody></table></div>" : '<p class="empty-note">' + (q ? "No clients match your search." : "No clients signed up " + (per === "all" ? "yet" : "in this period") + ".") + "</p>";
        var panel = $(".adm__main").lastElementChild;
        panel.outerHTML = '<div class="panel"><div class="toolbar"><input class="input" id="cq" type="search" placeholder="Search name, email or phone" aria-label="Search clients" value="' + esc(q) + '"><span class="muted" style="font-size:.82rem"><b>' + rows.length + "</b> " + (rows.length === 1 ? "client" : "clients") + " · " + esc(periodLabel(per)) + (rows.length >= 1000 ? " (first 1,000 shown)" : "") + '</span><button class="btn btn-outline btn-sm" id="cexp" style="margin-left:auto"' + (rows.length ? "" : " disabled") + ">Export CSV</button></div>" + tbl + "</div>";
        var inp = $("#cq"), t; inp.addEventListener("input", function () { clearTimeout(t); t = setTimeout(function () { q = inp.value.trim(); load2(); }, 300); });
        $("#cexp").addEventListener("click", function () { csv("clients-" + per, ["Name", "Email", "Phone", "Joined", "Orders", "Spent (paid)"], rows.map(function (c) { return [c.name, c.email, c.phone || "", c.joined, c.orders, c.spent]; })); });
      }).catch(handleErr);
    }
    function load2() { var y = window.scrollY, f = document.activeElement && document.activeElement.id === "cq"; load(); setTimeout(function () { window.scrollTo(0, y); var i = $("#cq"); if (f && i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 250); }
    load();
  }

  /* ---------- ORDERS ---------- */
  function waNumber(p) { var d = String(p || "").replace(/\D/g, ""); if (d.charAt(0) === "0") d = "234" + d.slice(1); return d; }
  function statusBadge(st) { return '<span class="badge ' + (st === "cancelled" ? "warn" : st === "delivered" ? "ok" : "mute") + '">' + esc(STATUS_LABEL[st] || st) + "</span>"; }

  function viewOrders() {
    document.title = "Orders — Admin";
    shell("orders", "Orders", "Customer orders", periodSelect(), '<div class="panel"><div class="sk"></div></div>');
    onPeriod(viewOrders);
    var per = currentPeriod(), from = periodFrom(per);
    rest("orders?select=id,order_number,customer_name,customer_email,customer_phone,delivery_location_name,total_ngn,status,payment_status,created_at" + (from ? "&created_at=gte." + encodeURIComponent(from) : "") + "&order=created_at.desc&limit=1000").then(function (rows) {
      var state = { pay: "all", q: hashQ.toLowerCase() };
      function paint() {
        var list = rows.filter(function (o) { return (state.pay === "all" || o.payment_status === state.pay) && (!state.q || (o.order_number + " " + o.customer_name + " " + o.customer_email + " " + o.customer_phone + " " + (o.customer_code || "")).toLowerCase().indexOf(state.q) > -1); });
        $("#olist").innerHTML = list.length ? '<div class="table-wrap"><table class="tbl rows-link"><thead><tr><th>Order</th><th>Customer</th><th>Area</th><th class="num">Total</th><th>Payment</th><th>Status</th><th>Placed</th></tr></thead><tbody>' + list.map(function (o) {
          return '<tr data-href="#/orders/' + o.id + '"><td><a href="#/orders/' + o.id + '"><b>' + esc(o.order_number) + "</b></a></td><td>" + esc(o.customer_name) + "<br><small class=\"muted\">" + esc(o.customer_phone) + "</small></td><td>" + esc(o.delivery_location_name) + '</td><td class="num">' + money(o.total_ngn) + "</td><td>" + payBadge(o.payment_status) + "</td><td>" + statusBadge(o.status) + "</td><td>" + esc(when(o.created_at)) + "</td></tr>";
        }).join("") + "</tbody></table></div>" : '<p class="empty-note">' + (rows.length ? "No orders match." : "No orders " + (per === "all" ? "yet" : "in this period") + ".") + "</p>";
        $("#ocount").innerHTML = "<b>" + list.length + "</b> of " + rows.length + " orders · " + esc(periodLabel(per)) + " · " + money(list.reduce(function (t, o) { return t + (o.payment_status === "paid" && o.status !== "cancelled" ? o.total_ngn : 0); }, 0)) + " paid";
        $("#oexp").disabled = !list.length; $("#oexp").onclick = function () { csv("orders-" + per, ["Order", "Customer", "Email", "Phone", "Area", "Total", "Payment", "Status", "Placed"], list.map(function (o) { return [o.order_number, o.customer_name, o.customer_email, o.customer_phone, o.delivery_location_name, o.total_ngn, o.payment_status, o.status, o.created_at]; })); };
      }
      $(".adm__main").lastElementChild.outerHTML = '<div class="panel"><div class="toolbar"><input class="input" id="oq" type="search" placeholder="Search order, customer ID, name, email or phone" aria-label="Search orders" value="' + esc(hashQ) + '">' +
        '<select class="input" id="opay" aria-label="Payment status"><option value="all">All payments</option><option value="awaiting_verification">Verify payment</option><option value="pending">Awaiting payment</option><option value="paid">Paid</option><option value="failed">Failed</option><option value="refunded">Refunded</option></select>' +
        '<span class="muted" id="ocount" style="font-size:.82rem"></span><button class="btn btn-outline btn-sm" id="oexp" style="margin-left:auto">Export CSV</button></div><div id="olist"></div></div>';
      paint();
      $("#oq").addEventListener("input", function (e) { state.q = e.target.value.trim().toLowerCase(); paint(); });
      $("#opay").addEventListener("change", function (e) { state.pay = e.target.value; paint(); });
      $("#olist").addEventListener("click", function (e) { var tr = e.target.closest("tr[data-href]"); if (tr && !e.target.closest("a")) location.hash = tr.getAttribute("data-href"); });
    }).catch(handleErr);
  }

  /* ---------- ONE ORDER: check payment, update status ---------- */
  function viewOrder(id) {
    document.title = "Order — Admin";
    shell("orders", "Order", "Order details", '<a class="btn btn-outline" href="#/orders">← All orders</a>', '<div class="panel"><div class="sk"></div></div>');
    rest("orders?id=eq." + encodeURIComponent(id) + "&select=*,order_items(*)").then(function (rows) {
      var o = rows[0];
      if (!o) { $(".adm__main").lastElementChild.outerHTML = '<div class="panel"><p class="empty-note">That order could not be found.</p></div>'; return; }
      paintOrder(o);
    }).catch(handleErr);
  }
  var EVENT_LABEL = { placed: "Order placed", receipt_uploaded: "Customer sent a payment receipt", payment_paid: "Payment marked as paid", payment_failed: "Payment marked as not received", payment_refunded: "Marked as refunded", payment_awaiting_verification: "Waiting for payment check", status_confirmed: "Order confirmed", status_processing: "Preparing the order", status_out_for_delivery: "Out for delivery", status_delivered: "Delivered", status_cancelled: "Order cancelled", expected_date: "Expected delivery date set", customer_confirmed: "Customer confirmed they received it", customer_issue: "Customer says it has NOT arrived" };
  function loadTimeline(id) {
    rest("order_events?order_id=eq." + id + "&select=kind,detail,created_at&order=created_at.asc").then(function (rows) {
      var box = $("#tlBox"); if (!box) return;
      box.innerHTML = rows.length ? rows.map(function (e) { return '<li class="' + (e.kind === "customer_issue" ? "bad" : "") + '"><b>' + esc(EVENT_LABEL[e.kind] || e.kind) + (e.kind === "expected_date" && e.detail ? ": " + esc(e.detail) : "") + (e.kind === "customer_issue" && e.detail ? " — " + esc(e.detail) : "") + "</b><small>" + esc(when(e.created_at)) + "</small></li>"; }).join("") : '<li class="muted">No history yet.</li>';
    }).catch(function () {});
  }
  function deliveryPanel(o, wa) {
    var paid = o.payment_status === "paid", cancelled = o.status === "cancelled";
    var first = (o.customer_name || "").split(" ")[0];
    function link(text, label) { return wa ? '<a class="btn btn-outline btn-sm" href="https://wa.me/' + wa + "?text=" + encodeURIComponent(text) + '" target="_blank" rel="noopener">' + label + "</a>" : ""; }
    var dateTxt = o.expected_delivery_date ? new Date(o.expected_delivery_date + "T12:00:00").toLocaleDateString("en-NG", { weekday: "long", day: "numeric", month: "long" }) : "";
    var msgs = "";
    if (paid && !cancelled) {
      msgs = '<div class="btnrow">' +
        link("Hello " + first + ", your payment for order " + o.order_number + " has been confirmed. Thank you!" + (dateTxt ? " We expect to deliver on " + dateTxt + "." : " We’re preparing your order now.") + " — " + cfg.storeName, "WhatsApp: payment confirmed") +
        (o.status === "out_for_delivery" || o.status === "delivered" ? link("Hello " + first + ", your order " + o.order_number + " is on its way" + (o.rider_name ? ". Your rider is " + o.rider_name + (o.rider_phone ? " (" + o.rider_phone + ")" : "") : "") + ". Please keep your phone close. — " + cfg.storeName, "WhatsApp: on its way") : "") +
        "</div>";
    }
    var flags = "";
    if (o.customer_issue_at) flags += '<div class="notice error">The customer says this order has NOT arrived' + (o.customer_issue ? ": “" + esc(o.customer_issue) + "”" : "") + ". Please contact them.</div>";
    if (o.customer_confirmed_at) flags += '<div class="notice">The customer confirmed they received this order (' + esc(when(o.customer_confirmed_at)) + ").</div>";
    if (o.delivered_at) flags += '<p class="hint">Marked delivered ' + esc(when(o.delivered_at)) + ".</p>";
    return '<div class="panel"><h2>Delivery</h2>' + flags +
      '<div class="field"><label for="dlDate">Expected delivery date</label><input class="input" type="date" id="dlDate" value="' + esc(o.expected_delivery_date || "") + '"' + (cancelled ? " disabled" : "") + "></div>" +
      '<div class="co-two"><div class="field"><label for="dlRider">Rider name</label><input class="input" id="dlRider" value="' + esc(o.rider_name || "") + '"' + (cancelled ? " disabled" : "") + '></div><div class="field"><label for="dlRiderPhone">Rider phone</label><input class="input" id="dlRiderPhone" type="tel" value="' + esc(o.rider_phone || "") + '"' + (cancelled ? " disabled" : "") + "></div></div>" +
      (cancelled ? "" : '<div class="btnrow"><button class="btn btn-primary" id="dlSave">Save delivery details</button></div>') + msgs + "</div>";
  }
  function paintOrder(o) {
    document.title = o.order_number + " — Admin";
    $(".adm__top h1").textContent = o.order_number;
    var cancelled = o.status === "cancelled", paid = o.payment_status === "paid";
    var items = (o.order_items || []).map(function (i) {
      return '<li class="oi">' + (i.image_path ? '<img src="' + esc(imgUrl(i.image_path)) + '" alt="" loading="lazy">' : '<span class="oi__ph"></span>') +
        '<span class="oi__t"><b>' + esc(i.product_name) + '</b><small class="muted">' + esc([i.variant_name, i.size_label].filter(Boolean).join(" · ")) + (i.sku ? " · SKU " + esc(i.sku) : "") + '</small></span><span class="oi__q">' + i.quantity + " × " + money(i.unit_price_ngn) + "</span><b>" + money(i.unit_price_ngn * i.quantity) + "</b></li>";
    }).join("");
    var payBtns = "";
    if (!cancelled && !paid && o.payment_status !== "refunded") payBtns += '<button class="btn btn-primary" data-pay="paid">Mark as paid</button>';
    if (!cancelled && o.payment_status === "awaiting_verification") payBtns += '<button class="btn btn-outline" data-pay="failed">Payment not received</button>';
    if (paid) payBtns += '<button class="btn btn-outline" data-pay="refunded">Mark as refunded</button>';
    var statusBox;
    if (cancelled) statusBox = '<p class="hint">This order was cancelled and its stock was put back on sale. A cancelled order can’t be re-opened.</p>';
    else if (!paid) statusBox = '<p class="hint">Confirm the payment first. Then you can move the order through confirmed, processing, out for delivery and delivered.</p>' + (o.payment_status === "refunded" ? "" : '<button class="btn btn-outline btn-sm" data-cancel="1" style="margin-top:10px">Cancel this order</button>');
    else {
      var order = ["confirmed", "processing", "out_for_delivery", "delivered"], idx = order.indexOf(o.status), nxt = order[Math.min(idx + 1, 3)] || "confirmed";
      statusBox = '<div class="field"><label for="stSel">Move order to</label><select class="input" id="stSel">' + order.map(function (k) { return '<option value="' + k + '"' + (k === nxt ? " selected" : "") + (k === o.status ? " disabled" : "") + ">" + STATUS_LABEL[k] + (k === o.status ? " (current)" : "") + "</option>"; }).join("") + '</select></div>' +
        '<div class="btnrow"><button class="btn btn-primary" id="stBtn"' + (o.status === "delivered" ? " disabled" : "") + '>Update status</button>' + (o.status === "delivered" ? "" : '<button class="btn btn-outline" data-cancel="1">Cancel this order</button>') + "</div>";
    }
    var wa = waNumber(o.customer_phone), msg = encodeURIComponent("Hello " + o.customer_name + ", this is " + cfg.storeName + " about your order " + o.order_number + ".");
    var html = '<div class="two-col"><div>' +
      '<div class="panel"><div class="panel__head"><h2>Items</h2><span>' + payBadge(o.payment_status) + " " + statusBadge(o.status) + "</span></div>" +
        '<ul class="list-plain oitems">' + (items || '<li class="muted">No items.</li>') + "</ul>" +
        '<div class="totals"><div><span>Subtotal</span><span>' + money(o.subtotal_ngn) + "</span></div><div><span>Delivery (" + esc(o.delivery_location_name) + ")</span><span>" + money(o.delivery_fee_ngn) + "</span></div><div class=\"grand\"><span>Total</span><span>" + money(o.total_ngn) + "</span></div></div></div>" +
      '<div class="panel"><h2>Customer &amp; delivery</h2><dl class="kv">' + (o.customer_code ? '<dt>Customer ID</dt><dd><a href="#/orders?q=' + encodeURIComponent(o.customer_code) + '"><b>' + esc(o.customer_code) + '</b></a> · all their orders</dd>' : "") + '<dt>Name</dt><dd>' + esc(o.customer_name) + "</dd><dt>Email</dt><dd><a href=\"mailto:" + esc(o.customer_email) + '">' + esc(o.customer_email) + "</a></dd><dt>Phone</dt><dd>" + esc(o.customer_phone) + ' · <a href="tel:' + esc(o.customer_phone) + '">Call</a> · <a href="https://wa.me/' + wa + "?text=" + msg + '" target="_blank" rel="noopener">WhatsApp</a></dd><dt>Area</dt><dd>' + esc(o.delivery_location_name) + "</dd><dt>Address</dt><dd>" + esc(o.delivery_address) + "</dd>" + (o.delivery_notes ? "<dt>Notes</dt><dd>" + esc(o.delivery_notes) + "</dd>" : "") + "<dt>Placed</dt><dd>" + esc(when(o.created_at)) + "</dd></dl></div>" +
      "</div><div>" +
      '<div class="panel"><h2>Payment</h2><p class="hint">Check your bank app for <b>' + money(o.total_ngn) + "</b> before marking this order as paid.</p>" +
        '<div id="receiptBox" class="receipt">' + (o.receipt_path ? '<p class="hint">Loading receipt…</p>' : '<p class="hint">No receipt uploaded yet.</p>') + "</div>" +
        (o.receipt_uploaded_at ? '<p class="hint">Receipt sent ' + esc(when(o.receipt_uploaded_at)) + "</p>" : "") +
        (o.payment_verified_at ? '<p class="hint">Marked as paid ' + esc(when(o.payment_verified_at)) + "</p>" : "") +
        '<div class="btnrow">' + payBtns + "</div></div>" +
      '<div class="panel"><h2>Order status</h2>' + statusBox + "</div>" + deliveryPanel(o, wa) +
      '<div class="panel"><h2>Timeline</h2><ol class="tl" id="tlBox"><li class="muted">Loading…</li></ol></div></div></div>';
    $(".adm__main").lastElementChild.outerHTML = html;
    loadTimeline(o.id);
    var ds = $("#dlSave"); if (ds) ds.addEventListener("click", function () {
      var d = $("#dlDate").value || null, rn = $("#dlRider").value.trim() || null, rp = $("#dlRiderPhone").value.trim() || null;
      ds.disabled = true; patch({ expected_delivery_date: d, rider_name: rn, rider_phone: rp }, "Delivery details saved");
    });
    if (o.receipt_path) {
      call("/storage/v1/object/sign/payment-receipts/" + encodeURI(o.receipt_path), jsonOpts("POST", { expiresIn: 900 })).then(function (r) {
        var u = URL_ + "/storage/v1" + r.signedURL, box = $("#receiptBox"); if (!box) return;
        box.innerHTML = /\.pdf(\?|$)/i.test(o.receipt_path) ? '<a class="btn btn-outline btn-sm" href="' + esc(u) + '" target="_blank" rel="noopener">Open receipt (PDF)</a>' : '<a href="' + esc(u) + '" target="_blank" rel="noopener" title="Open full size"><img src="' + esc(u) + '" alt="Payment receipt"></a>';
      }).catch(function () { var box = $("#receiptBox"); if (box) box.innerHTML = '<p class="hint">The receipt could not be loaded. Try refreshing the page.</p>'; });
    }
    function patch(body, done) {
      rest("orders?id=eq." + o.id, jsonOpts("PATCH", body, "return=representation")).then(function (r) {
        if (!r || !r[0]) throw new Error("You don’t have permission to do that.");
        Object.assign(o, r[0]); toast(done); paintOrder(o);
      }).catch(function (er) { handleErr(er); paintOrder(o); });
    }
    $$("[data-pay]").forEach(function (b) { b.addEventListener("click", function () {
      var v = b.getAttribute("data-pay");
      var text = v === "paid" ? "Confirm that you have received " + money(o.total_ngn) + " for " + o.order_number + "?" : v === "failed" ? "Mark the payment as NOT received? The customer can upload another receipt." : "Mark this order as refunded?";
      if (!confirm(text)) return; b.disabled = true;
      patch({ payment_status: v }, v === "paid" ? "Marked as paid" : v === "failed" ? "Marked as not received" : "Marked as refunded");
    }); });
    var sb = $("#stBtn"); if (sb) sb.addEventListener("click", function () { var v = $("#stSel").value; sb.disabled = true; patch({ status: v }, "Status: " + STATUS_LABEL[v]); });
    $$("[data-cancel]").forEach(function (b) { b.addEventListener("click", function () {
      if (!confirm("Cancel " + o.order_number + "? The items go back into stock and the order can’t be re-opened." + (o.payment_status === "paid" ? "\n\nThe customer has paid, so remember to refund them and mark it as refunded." : ""))) return;
      patch({ status: "cancelled" }, "Order cancelled, stock returned");
    }); });
  }

  /* ---------- PRODUCT VIEWS ---------- */
  function viewViews() {
    document.title = "Product views — Admin";
    shell("dashboard", "Product views", "How many people looked at each product", periodSelect(), '<div class="panel"><div class="sk"></div></div>');
    onPeriod(viewViews);
    var per = currentPeriod();
    Promise.all([rest("products?select=id,name,status&order=name.asc&limit=1000"), rpc("admin_product_views", { p_from: periodFrom(per) })]).then(function (r) {
      var v = {}; r[1].forEach(function (x) { v[x.product_id] = x; });
      var rows = r[0].map(function (p) { return { id: p.id, name: p.name, status: p.status, views: v[p.id] ? v[p.id].views : 0, visitors: v[p.id] ? v[p.id].visitors : 0 }; }).sort(function (a, b) { return b.views - a.views || a.name.localeCompare(b.name); });
      var tv = rows.reduce(function (t, x) { return t + x.views; }, 0);
      $(".adm__main").lastElementChild.outerHTML = '<div class="panel"><div class="toolbar"><span class="muted" style="font-size:.82rem"><b>' + tv + "</b> views across " + rows.length + " products · " + esc(periodLabel(per)) + '</span><button class="btn btn-outline btn-sm" id="vexp" style="margin-left:auto"' + (rows.length ? "" : " disabled") + ">Export CSV</button></div>" +
        (rows.length ? '<div class="table-wrap"><table class="tbl"><thead><tr><th>#</th><th>Product</th><th>Status</th><th class="num">Views</th><th class="num">Unique visitors</th></tr></thead><tbody>' + rows.map(function (x, i) {
          return "<tr><td>" + (i + 1) + '</td><td><a href="#/products/' + x.id + '"><b>' + esc(x.name) + "</b></a></td><td>" + (x.status === "active" ? "" : '<span class="badge mute">' + esc(x.status) + "</span>") + '</td><td class="num">' + x.views + '</td><td class="num">' + x.visitors + "</td></tr>";
        }).join("") + "</tbody></table></div>" : '<p class="empty-note">No products yet.</p>') + '<p class="hint">A unique visitor is one device or browser. Your own views while signed in as admin are not counted.</p></div>';
      $("#vexp").addEventListener("click", function () { csv("product-views-" + per, ["Product", "Status", "Views", "Unique visitors"], rows.map(function (x) { return [x.name, x.status, x.views, x.visitors]; })); });
    }).catch(handleErr);
  }

  /* ---------- DELIVERY AREAS ---------- */
  function viewDelivery() {
    document.title = "Delivery areas — Admin";
    shell("delivery", "Delivery areas", "Lagos areas and fees", "", '<div class="panel"><div class="sk"></div></div>');
    rest("delivery_locations?select=*&order=sort_order.asc,name.asc&limit=500").then(function (rows) {
      function rowHtml(r) {
        return '<div class="dl-row" data-id="' + r.id + '" data-sort="' + r.sort_order + '"><label class="dl-f dl-name"><span>Area</span><input class="input" data-k="name" maxlength="100" value="' + esc(r.name) + '"></label>' +
          '<label class="dl-f"><span>Fee (₦)</span><input class="input" data-k="fee" type="number" inputmode="numeric" min="0" step="50" value="' + r.fee_ngn + '"></label>' +
          '<label class="dl-f dl-est"><span>Delivery time (optional)</span><input class="input" data-k="est" maxlength="60" placeholder="e.g. 1–2 days" value="' + esc(r.estimated_delivery || "") + '"></label>' +
          '<label class="dl-on"><input type="checkbox" data-k="on"' + (r.is_active ? " checked" : "") + '> Offered</label>' +
          '<div class="dl-act"><button class="btn btn-outline btn-sm" data-up aria-label="Move up">↑</button><button class="btn btn-outline btn-sm" data-down aria-label="Move down">↓</button><button class="btn btn-primary btn-sm" data-save disabled>Save</button><button class="btn btn-outline btn-sm" data-del>Delete</button></div></div>';
      }
      $(".adm__main").lastElementChild.outerHTML = '<div class="panel"><h2>Add an area</h2><form id="dlAdd" class="dl-row dl-add"><label class="dl-f dl-name"><span>Area name</span><input class="input" id="dlN" maxlength="100" placeholder="e.g. Ajah"></label><label class="dl-f"><span>Fee (₦)</span><input class="input" id="dlF" type="number" inputmode="numeric" min="0" step="50" placeholder="3000"></label><label class="dl-f dl-est"><span>Delivery time (optional)</span><input class="input" id="dlE" maxlength="60" placeholder="e.g. 1–2 days"></label><span></span><div class="dl-act"><button class="btn btn-primary" type="submit">Add area</button></div></form></div>' +
        '<div class="panel"><div class="panel__head"><h2>Your areas</h2><span class="muted" style="font-size:.82rem">' + rows.length + ' areas · customers only see areas marked “Offered”</span></div><p class="hint">Delivery is Lagos only. To stop delivering to an area without losing it, untick “Offered”. Past orders keep the fee they were placed with.</p><div id="dlList">' + rows.map(rowHtml).join("") + "</div></div>";
      var list = $("#dlList");
      function mark(row) { row.querySelector("[data-save]").disabled = false; dirty = true; }
      list.addEventListener("input", function (e) { var r = e.target.closest(".dl-row"); if (r) mark(r); });
      list.addEventListener("change", function (e) { var r = e.target.closest(".dl-row"); if (r) mark(r); });
      list.addEventListener("click", function (e) {
        var row = e.target.closest(".dl-row"); if (!row) return; var id = row.getAttribute("data-id");
        if (e.target.closest("[data-save]")) {
          var name = row.querySelector('[data-k="name"]').value.trim(), fee = row.querySelector('[data-k="fee"]').value.trim(), est = row.querySelector('[data-k="est"]').value.trim();
          if (!name) return toast("Please enter the area name.", true);
          if (!/^\d+$/.test(fee)) return toast("Enter the fee as a whole number, like 3000.", true);
          var btn = e.target.closest("[data-save]"); btn.disabled = true;
          rest("delivery_locations?id=eq." + id, jsonOpts("PATCH", { name: name, fee_ngn: parseInt(fee, 10), estimated_delivery: est || null, is_active: row.querySelector('[data-k="on"]').checked }, "return=representation")).then(function (r) {
            if (!r || !r[0]) throw new Error("You don’t have permission to do that.");
            toast("Saved " + name); dirty = $$("[data-save]:not([disabled])", list).length > 0;
          }).catch(function (er) { btn.disabled = false; handleErr(er); });
        } else if (e.target.closest("[data-del]")) {
          var nm = row.querySelector('[data-k="name"]').value;
          if (!confirm("Delete “" + nm + "”? Past orders keep their details. To just pause it, untick “Offered” instead.")) return;
          rest("delivery_locations?id=eq." + id, jsonOpts("DELETE")).then(function () { row.remove(); toast("Deleted " + nm); }).catch(handleErr);
        } else if (e.target.closest("[data-up]") || e.target.closest("[data-down]")) {
          var up = !!e.target.closest("[data-up]"), other = up ? row.previousElementSibling : row.nextElementSibling; if (!other) return;
          var sa = parseInt(row.getAttribute("data-sort"), 10), sb = parseInt(other.getAttribute("data-sort"), 10);
          if (sa === sb) { sb = up ? sa - 1 : sa + 1; }
          Promise.all([rest("delivery_locations?id=eq." + id, jsonOpts("PATCH", { sort_order: sb })), rest("delivery_locations?id=eq." + other.getAttribute("data-id"), jsonOpts("PATCH", { sort_order: sa }))]).then(function () {
            row.setAttribute("data-sort", sb); other.setAttribute("data-sort", sa);
            if (up) list.insertBefore(row, other); else list.insertBefore(other, row);
          }).catch(handleErr);
        }
      });
      $("#dlAdd").addEventListener("submit", function (e) {
        e.preventDefault();
        var name = $("#dlN").value.trim(), fee = $("#dlF").value.trim(), est = $("#dlE").value.trim();
        if (!name) return toast("Please enter the area name.", true);
        if (!/^\d+$/.test(fee)) return toast("Enter the fee as a whole number, like 3000.", true);
        var max = rows.reduce(function (m, r) { return Math.max(m, r.sort_order); }, 0), last = list.lastElementChild;
        if (last) max = Math.max(max, parseInt(last.getAttribute("data-sort"), 10));
        rest("delivery_locations", jsonOpts("POST", { name: name, fee_ngn: parseInt(fee, 10), estimated_delivery: est || null, is_active: true, sort_order: max + 10 }, "return=representation")).then(function (r) {
          list.insertAdjacentHTML("beforeend", rowHtml(r[0])); $("#dlN").value = ""; $("#dlF").value = ""; $("#dlE").value = ""; toast("Added " + name);
        }).catch(handleErr);
      });
    }).catch(handleErr);
  }

  /* ---------- WHOLESALE ENQUIRIES ---------- */
  var WS_LABEL = { new: "New", in_progress: "In progress", closed: "Closed" };
  function viewEnquiries() {
    document.title = "Wholesale enquiries — Admin";
    shell("enquiries", "Wholesale enquiries", "Requests from shops and resellers", "", '<div class="panel"><div class="sk"></div></div>');
    rest("wholesale_enquiries?select=*&order=created_at.desc&limit=500").then(function (rows) {
      var f = "all";
      function paint() {
        var cnt = { all: rows.length, new: 0, in_progress: 0, closed: 0 }; rows.forEach(function (r) { cnt[r.status]++; });
        var list = rows.filter(function (r) { return f === "all" || r.status === f; });
        $("#enq").innerHTML = '<div class="chips">' + [["all", "All"], ["new", "New"], ["in_progress", "In progress"], ["closed", "Closed"]].map(function (c) { return '<button class="chip' + (f === c[0] ? " on" : "") + '" data-f="' + c[0] + '">' + c[1] + " (" + cnt[c[0]] + ")</button>"; }).join("") + "</div>" +
          (list.length ? list.map(function (r) {
            var wa = r.phone ? waNumber(r.phone) : "", links = [r.phone ? '<a href="tel:' + esc(r.phone) + '">Call</a>' : "", wa ? '<a href="https://wa.me/' + wa + "?text=" + encodeURIComponent("Hello " + r.contact_name + ", thank you for your wholesale enquiry with " + cfg.storeName + ".") + '" target="_blank" rel="noopener">WhatsApp</a>' : "", r.email ? '<a href="mailto:' + esc(r.email) + '?subject=' + encodeURIComponent("Your wholesale enquiry — " + cfg.storeName) + '">Email</a>' : ""].filter(Boolean).join(" · ");
            return '<article class="enq" data-id="' + r.id + '"><div class="enq__top"><div><b>' + esc(r.contact_name) + "</b>" + (r.business_name ? ' <span class="muted">· ' + esc(r.business_name) + "</span>" : "") + '<br><small class="muted">' + esc(when(r.created_at)) + '</small></div><select class="input enq__st" aria-label="Status">' + ["new", "in_progress", "closed"].map(function (k) { return '<option value="' + k + '"' + (r.status === k ? " selected" : "") + ">" + WS_LABEL[k] + "</option>"; }).join("") + "</select></div>" +
              '<dl class="kv">' + (r.product_interest ? "<dt>Interested in</dt><dd>" + esc(r.product_interest) + "</dd>" : "") + (r.estimated_quantity ? "<dt>Quantity</dt><dd>" + esc(r.estimated_quantity) + "</dd>" : "") + (r.phone ? "<dt>Phone</dt><dd>" + esc(r.phone) + "</dd>" : "") + (r.email ? "<dt>Email</dt><dd>" + esc(r.email) + "</dd>" : "") + "</dl>" +
              (r.message ? '<p class="enq__msg">' + esc(r.message) + "</p>" : "") + '<p class="enq__links">' + links + "</p></article>";
          }).join("") : '<p class="empty-note">' + (rows.length ? "Nothing in this group." : "No wholesale enquiries yet. They appear here when someone fills in the wholesale form.") + "</p>");
      }
      $(".adm__main").lastElementChild.outerHTML = '<div id="enq"></div>'; paint();
      $("#enq").addEventListener("click", function (e) { var c = e.target.closest("[data-f]"); if (c) { f = c.getAttribute("data-f"); paint(); } });
      $("#enq").addEventListener("change", function (e) {
        var sel = e.target.closest(".enq__st"); if (!sel) return; var id = sel.closest(".enq").getAttribute("data-id"), v = sel.value;
        rest("wholesale_enquiries?id=eq." + id, jsonOpts("PATCH", { status: v }, "return=representation")).then(function (r) {
          if (!r || !r[0]) throw new Error("You don’t have permission to do that.");
          rows.forEach(function (x) { if (x.id === id) x.status = v; }); toast("Marked " + WS_LABEL[v].toLowerCase()); paint();
        }).catch(function (er) { handleErr(er); paint(); });
      });
    }).catch(handleErr);
  }

  /* ---------- PRODUCT LIST ---------- */
  function viewProducts() {
    document.title = "Products — Admin";
    shell("products", "Products", "Catalogue", periodSelect() + ' <a class="btn btn-primary" href="#/products/new">Add product</a>', '<div class="panel"><div class="sk"></div></div>');
    onPeriod(viewProducts);
    var per = currentPeriod();
    Promise.all([
      rest("products?select=id,slug,name,price_ngn,status,is_sample,is_new_arrival,categories(name),product_variants(id,is_active,sort_order,variant_images(storage_path,sort_order))&order=created_at.desc,name.asc"),
      rpc("admin_product_stock"),
      rpc("admin_product_views", { p_from: periodFrom(per) })
    ]).then(function (r) {
      var rows = r[0], stock = {}, views = {};
      r[1].forEach(function (s) { stock[s.product_id] = s; });
      r[2].forEach(function (v) { views[v.product_id] = v; });
      var state = { q: "", status: "all" };
      var samples = rows.filter(function (p) { return p.is_sample; });

      function paint() {
        var list = rows.filter(function (p) {
          return (state.status === "all" || p.status === state.status) && (!state.q || (p.name + " " + (p.categories ? p.categories.name : "")).toLowerCase().indexOf(state.q.toLowerCase()) > -1);
        });
        $("#plist").innerHTML = list.length ? '<div class="table-wrap"><table class="tbl"><thead><tr><th>Product</th><th>Category</th><th class="num">Price</th><th class="num">In stock</th><th class="num">Views</th><th>Status</th></tr></thead><tbody>' + list.map(function (p) {
          var vs = (p.product_variants || []).slice().sort(function (a, b) { return a.sort_order - b.sort_order; });
          var im = null; vs.forEach(function (v) { if (!im && v.variant_images && v.variant_images.length) im = v.variant_images.slice().sort(function (a, b) { return a.sort_order - b.sort_order; })[0].storage_path; });
          var st = stock[p.id] || { total: 0, low_count: 0, out_count: 0 };
          var sb = p.status === "active" ? "ok" : p.status === "draft" ? "" : "mute";
          return '<tr class="click" data-id="' + esc(p.id) + '"><td><div class="cell-name">' + (im ? '<img class="thumb-sm" src="' + esc(imgUrl(im)) + '" alt="" loading="lazy">' : '<span class="thumb-sm empty">No photo</span>') +
            "<div><b>" + esc(p.name) + "</b><small>" + vs.length + (vs.length === 1 ? " option" : " options") + "</small></div></div></td>" +
            "<td>" + esc(p.categories ? p.categories.name : "") + '</td><td class="num">' + money(p.price_ngn) + '</td><td class="num">' + st.total + (st.low_count || st.out_count ? ' <span class="badge warn">' + (st.out_count ? st.out_count + " sold out" : st.low_count + " low") + "</span>" : "") + "</td>" +
            '<td class="num">' + (views[p.id] ? views[p.id].views + '<br><small class="muted">' + views[p.id].visitors + (views[p.id].visitors === 1 ? " visitor" : " visitors") + "</small>" : '<span class="muted">0</span>') + "</td>" +
            '<td><span class="badge ' + sb + '">' + esc(p.status) + "</span>" + (p.is_sample ? ' <span class="badge sample">Sample</span>' : "") + "</td></tr>";
        }).join("") + "</tbody></table></div>" : '<p class="empty-note">No products match.</p>';
        $("#pcount").textContent = list.length + " of " + rows.length + " products";
      }
      $(".adm__main").lastElementChild.outerHTML =
        '<div class="panel"><div class="toolbar"><input class="input" id="pq" type="search" placeholder="Search products" aria-label="Search products">' +
        '<select class="input" id="pst" aria-label="Filter by status"><option value="all">All statuses</option><option value="active">Active</option><option value="draft">Draft</option><option value="archived">Archived</option></select>' +
        '<span class="muted" id="pcount" style="font-size:.82rem"></span>' +
        (samples.length ? '<button class="btn btn-outline btn-sm" id="rmSamples" style="margin-left:auto">Delete ' + samples.length + " sample products</button>" : "") + '</div><div id="plist"></div></div>';
      paint();
      $("#pq").addEventListener("input", function (e) { state.q = e.target.value; paint(); });
      $("#pst").addEventListener("change", function (e) { state.status = e.target.value; paint(); });
      $("#plist").addEventListener("click", function (e) { var tr = e.target.closest("tr[data-id]"); if (tr) location.hash = "#/products/" + tr.getAttribute("data-id"); });
      var rm = $("#rmSamples");
      if (rm) rm.addEventListener("click", function () {
        if (!confirm("Delete all " + samples.length + " sample products, with their options, photos and stock? This can’t be undone. Do this when your real products are ready.")) return;
        rm.disabled = true; rm.textContent = "Deleting…";
        var failed = 0;
        samples.reduce(function (chain, p) {
          return chain.then(function () { return deleteProductRemote(p.id).catch(function () { failed++; }); });
        }, Promise.resolve()).then(function () {
          toast(failed ? failed + " could not be deleted (they have orders). Archive those instead." : "Sample products deleted.", !!failed); viewProducts();
        });
      });
    }).catch(handleErr);
  }

  function removeFiles(paths) {
    var real = (paths || []).filter(function (p) { return p && !/^(https?:\/\/|assets\/)/.test(p); });
    if (!real.length) return Promise.resolve();
    return call("/storage/v1/object/product-images", jsonOpts("DELETE", { prefixes: real })).catch(function () {});
  }
  function deleteProductRemote(id) { return rpc("admin_delete_product", { p_product_id: id }).then(removeFiles); }

  /* ---------- PRODUCT EDITOR ---------- */
  var ed = null;
  function blankProduct() {
    return { id: null, p: { name: "", slug: "", slugTouched: false, description: "", material: "", care_instructions: "", category_id: CATS[0] ? CATS[0].id : "", price_ngn: "", compare_at: "", status: "draft", is_new_arrival: false, is_featured: false, variant_label: "Colour / Design", size_label: "Size", hide_sold_out: false, is_sample: false },
      sizes: [{ label: "S" }, { label: "M" }, { label: "L" }, { label: "XL" }],
      variants: [newVariant()] };
  }
  function newVariant() { return { id: null, name: "", colour_hex: "#d8c6a5", sku: "", price_override: "", is_active: true, images: [], stock: {}, orig: {} }; }

  function loadEditor(id) {
    return Promise.all([
      rest("products?id=eq." + encodeURIComponent(id) + "&select=*,product_variants(*,variant_images(*)),product_sizes(*)"),
      rest("inventory?product_id=eq." + encodeURIComponent(id) + "&select=variant_id,size_id,quantity")
    ]).then(function (r) {
      var row = r[0][0]; if (!row) return null;
      var sizes = (row.product_sizes || []).slice().sort(function (a, b) { return a.sort_order - b.sort_order; }).map(function (s) { return { id: s.id, label: s.label }; });
      var sizeLabel = {}; sizes.forEach(function (s) { sizeLabel[s.id] = s.label; });
      var inv = {}; r[1].forEach(function (i) { (inv[i.variant_id] = inv[i.variant_id] || {})[sizeLabel[i.size_id]] = String(i.quantity); });
      var variants = (row.product_variants || []).slice().sort(function (a, b) { return a.sort_order - b.sort_order; }).map(function (v) {
        var st = inv[v.id] || {};
        return { id: v.id, name: v.name, colour_hex: v.colour_hex || "#d8c6a5", sku: v.sku || "", price_override: v.price_override_ngn == null ? "" : String(v.price_override_ngn), is_active: v.is_active,
          images: (v.variant_images || []).slice().sort(function (a, b) { return a.sort_order - b.sort_order; }), stock: Object.assign({}, st), orig: Object.assign({}, st) };
      });
      return { id: row.id, p: { name: row.name, slug: row.slug, slugTouched: true, description: row.description || "", material: row.material || "", care_instructions: row.care_instructions || "", category_id: row.category_id,
        price_ngn: String(row.price_ngn), compare_at: row.compare_at_price_ngn == null ? "" : String(row.compare_at_price_ngn), status: row.status, is_new_arrival: row.is_new_arrival, is_featured: row.is_featured,
        variant_label: row.variant_label, size_label: row.size_label, hide_sold_out: row.hide_sold_out, is_sample: row.is_sample }, sizes: sizes, variants: variants };
    });
  }

  function viewEditor(id) {
    var isNew = id === "new";
    document.title = (isNew ? "New product" : "Edit product") + " — Admin";
    dirty = false;
    shell("products", isNew ? "New product" : "Edit product", "Catalogue", '<a class="linkbtn" href="#/products">← All products</a>', '<div class="panel"><div class="sk"></div></div>');
    var ready = isNew ? Promise.resolve(blankProduct()) : loadEditor(id);
    ready.then(function (data) {
      if (!data) { $(".adm__main").lastElementChild.outerHTML = '<div class="panel"><p class="empty-note">That product could not be found.</p></div>'; return; }
      ed = data; paintEditor();
    }).catch(handleErr);
  }

  function markDirty() {
    if (!dirty) { dirty = true; var s = $("#saveState"); if (s) { s.textContent = "Unsaved changes"; s.classList.add("dirty"); } }
  }

  function stockCell(v, vi, label) {
    var val = v.stock[label]; var has = val !== undefined && val !== "";
    var n = Number(val); var cls = !has ? "off" : n === 0 ? "zero" : n <= 3 ? "low" : "";
    return '<div class="stock-cell ' + cls + '"><label for="st-' + vi + "-" + esc(label) + '">' + esc(label) + '</label><input class="input" id="st-' + vi + "-" + esc(label) + '" inputmode="numeric" data-s="' + vi + '" data-l="' + esc(label) + '" value="' + esc(has ? val : "") + '" placeholder="–" aria-label="Stock for ' + esc(v.name || "option") + ", size " + esc(label) + '"></div>';
  }

  function paintEditor() {
    var P = ed.p, saved = !!ed.id;
    var cats = CATS.map(function (c) { return '<option value="' + esc(c.id) + '"' + (c.id === P.category_id ? " selected" : "") + ">" + esc(c.name) + "</option>"; }).join("");
    var sizes = ed.sizes.map(function (s, i) { return '<span class="chip-x">' + esc(s.label) + '<button type="button" data-rm-size="' + i + '" aria-label="Remove size ' + esc(s.label) + '">×</button></span>'; }).join("");
    var variants = ed.variants.map(function (v, vi) {
      var imgs = v.images.map(function (im, ii) {
        return '<div class="img-tile"><img src="' + esc(imgUrl(im.storage_path)) + '" alt="">' + (ii === 0 ? '<div class="first">Main photo</div>' : "") +
          '<div class="acts"><button type="button" data-img-move="' + vi + "|" + ii + '|-1" aria-label="Move earlier"' + (ii === 0 ? " disabled" : "") + '>←</button>' +
          '<button type="button" class="del" data-img-del="' + vi + "|" + ii + '" aria-label="Delete photo">✕</button>' +
          '<button type="button" data-img-move="' + vi + "|" + ii + '|1" aria-label="Move later"' + (ii === v.images.length - 1 ? " disabled" : "") + ">→</button></div></div>";
      }).join("");
      return '<div class="vcard' + (v.is_active ? "" : " inactive") + '"><div class="vcard__head"><h3><span class="swatch" style="background:' + esc(v.colour_hex) + '"></span><span class="vname">' + esc(v.name || "New option") + "</span>" + (v.is_active ? "" : ' <span class="badge mute">Hidden</span>') + "</h3>" +
        '<button type="button" class="btn btn-danger btn-sm" data-rm-var="' + vi + '">Remove</button></div>' +
        '<div class="fgrid"><div class="field full"><label for="vn' + vi + '">' + esc(P.variant_label || "Option") + ' name</label><input class="input" id="vn' + vi + '" data-v="' + vi + '" data-k="name" value="' + esc(v.name) + '" placeholder="e.g. Olive" maxlength="80"></div>' +
        '<div class="field"><label for="vc' + vi + '">Swatch colour</label><div class="colour-in"><input type="color" id="vc' + vi + '" data-v="' + vi + '" data-k="colour_hex" value="' + esc(v.colour_hex) + '"><input class="input" data-v="' + vi + '" data-k="colour_hex" value="' + esc(v.colour_hex) + '" aria-label="Colour code" maxlength="7"></div></div>' +
        '<div class="field"><label for="vp' + vi + '">Special price for this ' + esc((P.variant_label || "option").toLowerCase()) + ' (optional)</label><div class="price-in"><input class="input" id="vp' + vi + '" inputmode="numeric" data-v="' + vi + '" data-k="price_override" value="' + esc(v.price_override) + '" placeholder="Same as product"></div><span class="help">Only fill this if this one costs different from the main price above. Leave empty and it uses the main product price.</span></div>' +
        '<div class="field"><label>Visibility</label><label class="check"><input type="checkbox" data-v="' + vi + '" data-k="is_active"' + (v.is_active ? " checked" : "") + '><span>Show in the shop<small>Untick to hide this option without deleting it.</small></span></label></div></div>' +
        "<div><h4>How many in stock (by " + esc((P.size_label || "size").toLowerCase()) + ")</h4>" + (ed.sizes.length ? '<div class="stock-grid">' + ed.sizes.map(function (s) { return stockCell(v, vi, s.label); }).join("") + '</div><p class="help muted" style="font-size:.74rem;margin-top:8px">Type the number you have for each size, then press Save. Leave a box empty if this option doesn’t come in that size. 0 shows as sold out.</p>' : '<p class="muted" style="font-size:.84rem">Add sizes above first.</p>') + "</div>" +
        "<div><h4>Photos</h4>" + (v.id ? '<div class="imgs">' + imgs + '<label class="img-add">+ Add photos<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple data-up="' + vi + '"></label></div><p class="help muted" style="font-size:.74rem;margin-top:8px">JPG, PNG or WEBP. Large photos are resized automatically. The first photo is the main one.</p>' : '<p class="notice" style="font-size:.82rem">Save the product first, then you can add photos to this option.</p>') + "</div></div>";
    }).join("");

    $(".adm__main").lastElementChild.outerHTML = '<div id="editor"><div class="ed-grid"><div>' +
      '<div class="panel"><h2>Details</h2><div class="fgrid" style="margin-top:14px">' +
        '<div class="field full"><label for="pn">Product name</label><input class="input" id="pn" data-f="name" value="' + esc(P.name) + '" maxlength="160"></div>' +
        '<div class="field"><label for="pc">Category</label><select class="input" id="pc" data-f="category_id">' + cats + "</select></div>" +
        '<div class="field"><label for="pslug">Page link name</label><input class="input" id="pslug" data-f="slug" value="' + esc(P.slug) + '" maxlength="120"><span class="help">The short name in this product’s link, made automatically from the product name (lowercase, dashes, no spaces). Only change it if you need to. Link: product.html?id=<b>' + esc(P.slug || "…") + "</b></span></div>" +
        '<div class="field"><label for="pp">Price</label><div class="price-in"><input class="input" id="pp" inputmode="numeric" data-f="price_ngn" value="' + esc(P.price_ngn) + '"></div></div>' +
        '<div class="field"><label for="pcmp">Old price (optional)</label><div class="price-in"><input class="input" id="pcmp" inputmode="numeric" data-f="compare_at" value="' + esc(P.compare_at) + '"></div><span class="help">A higher “was” price to show as a discount. Leave empty for none.</span></div>' +
        '<div class="field full"><label for="pd">Description</label><textarea class="input" id="pd" rows="4" data-f="description">' + esc(P.description) + "</textarea></div>" +
        '<div class="field"><label for="pm">Fabric / material (optional)</label><input class="input" id="pm" data-f="material" value="' + esc(P.material) + '" placeholder="e.g. 100% cotton"><span class="help">What the item is made of. Shown on the product page.</span></div>' +
        '<div class="field"><label for="pcare">Washing &amp; care (optional)</label><input class="input" id="pcare" data-f="care_instructions" value="' + esc(P.care_instructions) + '" placeholder="e.g. Machine wash cold, iron on low"><span class="help">How the customer should wash and look after it.</span></div></div></div>' +

      '<div class="panel"><h2>Option cards</h2><p class="hint">These are the choices customers see on the product page. Rename the headings and add or remove sizes to suit this product (for example “Shoe size”).</p>' +
        '<div class="fgrid"><div class="field"><label for="pvl">Heading for the first choice</label><input class="input" id="pvl" data-f="variant_label" value="' + esc(P.variant_label) + '" maxlength="40"><span class="help">e.g. Colour, Design, Pattern</span></div>' +
        '<div class="field"><label for="psl">Heading for the second choice</label><input class="input" id="psl" data-f="size_label" value="' + esc(P.size_label) + '" maxlength="40"><span class="help">e.g. Size, Shoe size, Length</span></div></div>' +
        '<h4 style="margin:22px 0 10px;font-size:.66rem;letter-spacing:.16em;text-transform:uppercase;color:var(--antique)">' + esc(P.size_label || "Sizes") + ' available</h4><div class="chips" id="sizeChips">' + (sizes || '<span class="muted" style="font-size:.84rem">No sizes yet.</span>') + "</div>" +
        '<div class="add-row"><input class="input" id="newSize" placeholder="e.g. 42 or XXL" maxlength="20" aria-label="New size"><button type="button" class="btn btn-outline btn-sm" id="addSize">Add</button></div></div>' +

      '<div class="panel"><div class="panel__head"><h2>' + esc(P.variant_label || "Options") + " cards</h2></div><p class=\"hint\">One card per colour or design. Each has its own photos, stock and (optionally) price.</p>" + variants +
        '<button type="button" class="btn btn-outline" id="addVar">+ Add another ' + esc((P.variant_label || "option").toLowerCase()) + "</button></div>" +
      "</div>" +

      '<div class="ed-side"><div class="panel"><h2>Publishing</h2><div class="field" style="margin:14px 0"><label for="pst2">Status</label><select class="input" id="pst2" data-f="status"><option value="draft"' + (P.status === "draft" ? " selected" : "") + '>Draft (not in the shop)</option><option value="active"' + (P.status === "active" ? " selected" : "") + '>Active (visible in the shop)</option><option value="archived"' + (P.status === "archived" ? " selected" : "") + ">Archived (hidden)</option></select></div>" +
        '<label class="check" style="margin-bottom:12px"><input type="checkbox" data-f="is_new_arrival"' + (P.is_new_arrival ? " checked" : "") + '><span>New arrival<small>Shows the NEW tag and the New arrivals section.</small></span></label>' +
        '<label class="check" style="margin-bottom:12px"><input type="checkbox" data-f="is_featured"' + (P.is_featured ? " checked" : "") + '><span>Featured</span></label>' +
        '<label class="check"><input type="checkbox" data-f="hide_sold_out"' + (P.hide_sold_out ? " checked" : "") + '><span>Hide sold-out sizes<small>Otherwise sold-out sizes show greyed out.</small></span></label>' +
        (P.status !== "active" ? '<div class="notice" style="margin-top:16px;font-size:.82rem"><b>' + (P.status === "draft" ? "This product is a draft." : "This product is archived.") + '</b> Customers can’t see it in the shop. Set Status to <b>Active</b> and save when it is ready.</div>' : "") +
        (saved && P.status === "active" ? '<p style="margin-top:18px"><a class="linkbtn" target="_blank" rel="noopener" href="product.html?id=' + esc(P.slug) + '">View in the shop ↗</a></p>' : "") + "</div>" +
        (saved ? '<div class="panel" id="viewsPanel"><h2>Views</h2><p class="hint" style="margin:6px 0 0">Loading…</p></div>' : "") +
        (saved ? '<div class="panel danger-zone"><h2>Delete product</h2><p class="hint">Permanently removes this product, its options, photos and stock. Products that already have orders can’t be deleted; archive them instead.</p><button type="button" class="btn btn-danger btn-sm" id="delProduct">Delete product</button></div>' : "") +
      "</div></div>" +
      '<div class="savebar"><span class="state' + (dirty ? " dirty" : "") + '" id="saveState">' + (dirty ? "Unsaved changes" : saved ? "All changes saved" : "New product (not saved yet)") + '</span><button type="button" class="btn btn-light" id="saveBtn">' + (saved ? "Save changes" : "Create product") + "</button></div></div>";

    bindEditor();
    if (saved) rest("product_views?product_id=eq." + ed.id + "&select=visitor_id,created_at&limit=20000").then(function (rows) {
      function c(days) { var from = days ? Date.now() - days * 864e5 : 0, v = 0, set = {}; rows.forEach(function (r) { if (new Date(r.created_at).getTime() >= from) { v++; set[r.visitor_id] = 1; } }); return [v, Object.keys(set).length]; }
      var el = $("#viewsPanel"); if (!el) return;
      el.innerHTML = "<h2>Views</h2><p class=\"hint\">Product page views and unique visitors (per device).</p><ul class=\"list-plain\">" + [["Last 7 days", 7], ["Last 30 days", 30], ["All time", 0]].map(function (x) { var r = c(x[1]); return "<li><span>" + x[0] + "</span><b>" + r[0] + ' views · ' + r[1] + (r[1] === 1 ? " visitor" : " visitors") + "</b></li>"; }).join("") + "</ul>";
    }).catch(function () { var el = $("#viewsPanel"); if (el) el.innerHTML = "<h2>Views</h2><p class=\"hint\">Not available right now.</p>"; });
  }

  function parseInt0(v) { return v === "" || v == null ? null : Number(v); }

  function validate() {
    var P = ed.p, errs = [];
    if (!P.name.trim()) errs.push("Please enter the product name.");
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(P.slug)) errs.push("The web address (slug) can only use lowercase letters, numbers and dashes.");
    if (!P.category_id) errs.push("Please choose a category.");
    if (!/^\d+$/.test(String(P.price_ngn).trim())) errs.push("Please enter the price as a whole number, e.g. 16800.");
    if (P.compare_at !== "" && !/^\d+$/.test(String(P.compare_at).trim())) errs.push("The old price must be a whole number (or left empty).");
    if (P.name.trim().length > 160) errs.push("The product name is too long (160 characters at most).");
    if (P.compare_at !== "" && /^\d+$/.test(String(P.compare_at).trim()) && /^\d+$/.test(String(P.price_ngn).trim()) && Number(P.compare_at) <= Number(P.price_ngn)) errs.push("The old price must be higher than the price (it is the “was” price). Make it higher or leave it empty.");
    if (!P.variant_label.trim() || !P.size_label.trim()) errs.push("The two option headings can’t be empty.");
    if (P.variant_label.length > 40 || P.size_label.length > 40) errs.push("The option headings can be 40 characters at most.");
    ed.sizes.forEach(function (s) { if (s.label.length > 20) errs.push("The size “" + s.label + "” is too long (20 characters at most)."); });
    var seen = {};
    ed.sizes.forEach(function (s) { var k = s.label.toLowerCase(); if (seen[k]) errs.push("The size “" + s.label + "” is listed twice."); seen[k] = 1; });
    if (!ed.variants.length) errs.push("Add at least one " + P.variant_label.toLowerCase() + " card.");
    var names = {};
    ed.variants.forEach(function (v, i) {
      var n = v.name.trim();
      if (n.length > 80) errs.push("“" + n.slice(0, 20) + "…” is too long (80 characters at most).");
      if (!n) errs.push("Card " + (i + 1) + " needs a name.");
      else if (names[n.toLowerCase()]) errs.push("Two cards are both named “" + n + "”.");
      names[n.toLowerCase()] = 1;
      if (!/^#[0-9a-fA-F]{6}$/.test(v.colour_hex)) errs.push("“" + (n || "Card " + (i + 1)) + "”: the swatch colour must look like #A1B2C3.");
      if (v.price_override !== "" && !/^\d+$/.test(v.price_override.trim())) errs.push("“" + (n || "Card " + (i + 1)) + "”: the option price must be a whole number (or empty).");
      Object.keys(v.stock).forEach(function (l) { var q = v.stock[l]; if (q !== "" && !/^\d+$/.test(String(q).trim())) errs.push("“" + (n || "Card " + (i + 1)) + "”, size " + l + ": stock must be a whole number."); });
    });
    return errs;
  }

  function save() {
    var errs = validate();
    if (errs.length) { toast(errs[0] + (errs.length > 1 ? " (+" + (errs.length - 1) + " more)" : ""), true); return; }
    var P = ed.p, btn = $("#saveBtn"); btn.disabled = true; btn.textContent = "Saving…";
    var removals = []; // stock boxes that were emptied: delete those inventory rows afterwards
    var variants = ed.variants.map(function (v) {
      var stock = {};
      ed.sizes.forEach(function (s) {
        var now = v.stock[s.label], was = v.orig[s.label];
        if (now !== undefined && now !== "") { if (!v.id || String(now).trim() !== was) stock[s.label] = String(Number(now)); }
        else if (v.id && was !== undefined && was !== "") removals.push({ variantId: v.id, label: s.label });
      });
      return { id: v.id || "", name: v.name.trim(), colourHex: v.colour_hex, sku: v.sku.trim(), priceOverride: v.price_override.trim(), isActive: v.is_active, stock: stock };
    });
    var prod = { name: P.name.trim(), slug: P.slug, description: P.description.trim(), material: P.material.trim(), care_instructions: P.care_instructions.trim(), category_id: P.category_id,
      price_ngn: Number(P.price_ngn), compare_at_price_ngn: P.compare_at === "" ? "" : Number(P.compare_at), status: P.status, is_featured: P.is_featured, is_new_arrival: P.is_new_arrival };
    var labels = ed.sizes.map(function (s) { return s.label.trim(); }).filter(Boolean);
    rpc("save_catalog_product", { p_product_id: ed.id, p_product: prod, p_sizes: labels, p_variants: variants }).then(function (pid) {
      return rest("products?id=eq." + pid, jsonOpts("PATCH", { variant_label: P.variant_label.trim(), size_label: P.size_label.trim(), hide_sold_out: P.hide_sold_out }, "return=minimal")).then(function () { return pid; });
    }).then(function (pid) {
      return rest("product_sizes?product_id=eq." + pid + "&select=id,label").then(function (rows) {
        var sizeId = {}; rows.forEach(function (r) { sizeId[r.label] = r.id; });
        return removals.reduce(function (chain, r) {
          return chain.then(function () { return sizeId[r.label] ? rest("inventory?variant_id=eq." + r.variantId + "&size_id=eq." + sizeId[r.label], { method: "DELETE" }) : null; });
        }, Promise.resolve());
      }).then(function () { return loadEditor(pid); }).then(function (fresh) { return { pid: pid, fresh: fresh }; });
    }).then(function (r) {
      var wasNew = !ed.id; ed = r.fresh; dirty = false; toast("Saved");
      if (wasNew) { current = "#/products/" + r.pid; history.replaceState(null, "", current); }
      paintEditor();
    }).catch(function (e) { btn.disabled = false; btn.textContent = ed.id ? "Save changes" : "Create product"; handleErr(e); });
  }

  /* Image upload: resize large photos in the browser, send to the public product-images bucket, then record them */
  function prepareImage(file) {
    return new Promise(function (resolve) {
      if (!/^image\/(jpeg|png|webp|avif)$/.test(file.type)) return resolve(null);
      if (file.type === "image/avif") return resolve(file.size <= 5 * 1024 * 1024 ? { blob: file, type: file.type, w: null, h: null } : null);
      var img = new Image(), u = URL.createObjectURL(file);
      img.onload = function () {
        URL.revokeObjectURL(u);
        var max = 1600, s = Math.min(1, max / Math.max(img.width, img.height)), w = Math.round(img.width * s), h = Math.round(img.height * s);
        if (s === 1 && file.size <= 1500000) return resolve({ blob: file, type: file.type, w: img.width, h: img.height });
        var c = document.createElement("canvas"); c.width = w; c.height = h; c.getContext("2d").drawImage(img, 0, 0, w, h);
        c.toBlob(function (b) {
          if (b && (b.size < file.size || s < 1) && b.size <= 5 * 1024 * 1024) resolve({ blob: b, type: b.type || "image/webp", w: w, h: h });
          else resolve(file.size <= 5 * 1024 * 1024 ? { blob: file, type: file.type, w: img.width, h: img.height } : null);
        }, "image/webp", 0.86);
      };
      img.onerror = function () { URL.revokeObjectURL(u); resolve(null); };
      img.src = u;
    });
  }
  function uploadPhotos(vi, files) {
    var v = ed.variants[vi]; if (!v || !v.id) return;
    var list = Array.prototype.slice.call(files), done = 0, bad = 0;
    toast("Uploading " + list.length + (list.length === 1 ? " photo…" : " photos…"));
    list.reduce(function (chain, f) {
      return chain.then(function () {
        return prepareImage(f).then(function (p) {
          if (!p) { bad++; return; }
          var ext = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif" }[p.type] || "jpg";
          var path = "products/" + ed.id + "/" + v.id + "/" + Date.now() + "-" + Math.floor(Math.random() * 1e5) + "." + ext;
          return call("/storage/v1/object/product-images/" + path, { method: "POST", headers: { "Content-Type": p.type, "x-upsert": "false" }, body: p.blob }).then(function () {
            var order = v.images.length ? Math.max.apply(null, v.images.map(function (i) { return i.sort_order; })) + 1 : 1;
            return rest("variant_images", jsonOpts("POST", { variant_id: v.id, storage_path: path, alt_text: (ed.p.name + " — " + v.name).trim(), sort_order: order, mime_type: p.type, size_bytes: p.blob.size, width: p.w, height: p.h }, "return=representation")).then(function (rows) {
              v.images.push(rows[0]); done++;
            });
          });
        });
      });
    }, Promise.resolve()).then(function () {
      toast(done + (done === 1 ? " photo added" : " photos added") + (bad ? ". " + bad + " skipped (unsupported or over 5 MB)." : ""), !!bad && !done);
      var keep = captureScroll(); paintEditor(); keep();
    }).catch(function (e) { handleErr(e); var keep = captureScroll(); paintEditor(); keep(); });
  }
  function captureScroll() { var y = window.scrollY; return function () { window.scrollTo(0, y); }; }

  function bindEditor() {
    var root = $("#editor");
    root.addEventListener("input", function (e) {
      var t = e.target, f = t.getAttribute("data-f"), vi = t.getAttribute("data-v"), s = t.getAttribute("data-s");
      if (f) {
        var val = t.type === "checkbox" ? t.checked : t.value; ed.p[f] = val;
        if (f === "name" && !ed.p.slugTouched && !ed.id) { ed.p.slug = slugify(val); $("#pslug").value = ed.p.slug; }
        if (f === "slug") ed.p.slugTouched = true;
        markDirty();
      } else if (vi !== null && vi !== undefined) {
        var k = t.getAttribute("data-k"), v = ed.variants[+vi];
        v[k] = t.type === "checkbox" ? t.checked : t.value;
        if (k === "colour_hex") { $$('[data-v="' + vi + '"][data-k="colour_hex"]').forEach(function (x) { if (x !== t && /^#[0-9a-fA-F]{6}$/.test(v.colour_hex)) x.value = v.colour_hex; }); var sw = t.closest(".vcard").querySelector(".swatch"); if (sw && /^#[0-9a-fA-F]{6}$/.test(v.colour_hex)) sw.style.background = v.colour_hex; }
        if (k === "name") t.closest(".vcard").querySelector(".vname").textContent = v.name || "New option";
        markDirty();
      } else if (s !== null && s !== undefined) {
        var l = t.getAttribute("data-l"); ed.variants[+s].stock[l] = t.value.trim();
        var cell = t.closest(".stock-cell"), n = Number(t.value);
        cell.className = "stock-cell " + (t.value.trim() === "" ? "off" : n === 0 ? "zero" : n <= 3 ? "low" : "");
        markDirty();
      }
    });
    root.addEventListener("change", function (e) {
      var t = e.target;
      if (t.getAttribute("data-f") === "status") { var k0 = captureScroll(); paintEditor(); k0(); }
      if (t.getAttribute("data-k") === "is_active") { t.closest(".vcard").classList.toggle("inactive", !t.checked); }
      var up = t.getAttribute("data-up");
      if (up !== null && t.files && t.files.length) uploadPhotos(+up, t.files);
    });
    function addSize() {
      var inp = $("#newSize"), label = inp.value.trim();
      if (!label) return;
      if (ed.sizes.some(function (s) { return s.label.toLowerCase() === label.toLowerCase(); })) { toast("That size is already listed.", true); return; }
      ed.sizes.push({ label: label }); markDirty(); var keep = captureScroll(); paintEditor(); keep(); $("#newSize").focus();
    }
    root.addEventListener("keydown", function (e) { if (e.key === "Enter" && e.target.id === "newSize") { e.preventDefault(); addSize(); } });
    root.addEventListener("click", function (e) {
      var t = e.target.closest("button"); if (!t) return;
      var keep = captureScroll();
      if (t.id === "addSize") addSize();
      else if (t.id === "saveBtn") save();
      else if (t.id === "addVar") { ed.variants.push(newVariant()); markDirty(); paintEditor(); var cards = $$(".vcard"); cards[cards.length - 1].scrollIntoView({ behavior: "smooth", block: "center" }); }
      else if (t.hasAttribute("data-rm-size")) {
        var i = +t.getAttribute("data-rm-size"), s = ed.sizes[i];
        if (s.id) {
          if (!confirm("Remove the size “" + s.label + "” and its stock from every option? This happens immediately.")) return;
          rpc("admin_delete_size", { p_size_id: s.id }).then(function () { dropSize(i, s.label); toast("Size removed"); }).catch(handleErr);
        } else { dropSize(i, s.label); markDirty(); }
      }
      else if (t.hasAttribute("data-rm-var")) {
        var vi = +t.getAttribute("data-rm-var"), v = ed.variants[vi];
        if (v.id) {
          if (!confirm("Delete “" + (v.name || "this card") + "” with its photos and stock? This happens immediately and can’t be undone.")) return;
          rpc("admin_delete_variant", { p_variant_id: v.id }).then(function (paths) { removeFiles(paths); ed.variants.splice(vi, 1); toast("Removed"); var k2 = captureScroll(); paintEditor(); k2(); }).catch(handleErr);
        } else { ed.variants.splice(vi, 1); markDirty(); paintEditor(); keep(); }
      }
      else if (t.hasAttribute("data-img-del")) {
        var a = t.getAttribute("data-img-del").split("|"), vv = ed.variants[+a[0]], im = vv.images[+a[1]];
        if (!confirm("Delete this photo?")) return;
        rest("variant_images?id=eq." + im.id, { method: "DELETE" }).then(function () { removeFiles([im.storage_path]); vv.images.splice(+a[1], 1); var k3 = captureScroll(); paintEditor(); k3(); toast("Photo deleted"); }).catch(handleErr);
      }
      else if (t.hasAttribute("data-img-move")) {
        var m = t.getAttribute("data-img-move").split("|"), vm = ed.variants[+m[0]], from = +m[1], to = from + Number(m[2]);
        if (to < 0 || to >= vm.images.length) return;
        var A = vm.images[from], B = vm.images[to], sa = A.sort_order, sb = B.sort_order;
        if (sa === sb) { sb = sa + 1; }
        Promise.all([
          rest("variant_images?id=eq." + A.id, jsonOpts("PATCH", { sort_order: sb }, "return=minimal")),
          rest("variant_images?id=eq." + B.id, jsonOpts("PATCH", { sort_order: sa }, "return=minimal"))
        ]).then(function () { A.sort_order = sb; B.sort_order = sa; vm.images[from] = B; vm.images[to] = A; var k4 = captureScroll(); paintEditor(); k4(); }).catch(handleErr);
      }
      else if (t.id === "delProduct") {
        if (!confirm("Delete “" + ed.p.name + "” permanently, with all its options, photos and stock?")) return;
        t.disabled = true;
        deleteProductRemote(ed.id).then(function () { dirty = false; toast("Product deleted"); location.hash = "#/products"; }).catch(function (er) { t.disabled = false; handleErr(er); });
      }
    });
  }
  function dropSize(i, label) {
    ed.sizes.splice(i, 1);
    ed.variants.forEach(function (v) { delete v.stock[label]; delete v.orig[label]; });
    var keep = captureScroll(); paintEditor(); keep();
  }

  /* ---------- ROUTER ---------- */
  var current = "", hashQ = "";
  function route() {
    var full = location.hash || "#/dashboard", h = full.split("?")[0];
    if (full === current) return;
    if (dirty && !confirm("You have unsaved changes. Leave without saving?")) { history.replaceState(null, "", current); return; }
    dirty = false; current = full;
    var qm = full.match(/[?&]q=([^&]*)/); try { hashQ = qm ? decodeURIComponent(qm[1]) : ""; } catch (e) { hashQ = ""; }
    var m;
    if (h === "#/dashboard") viewDashboard();
    else if (h === "#/products") viewProducts();
    else if (h === "#/clients") viewClients();
    else if (h === "#/orders") viewOrders();
    else if (h === "#/views") viewViews();
    else if (h === "#/delivery") viewDelivery();
    else if (h === "#/enquiries") viewEnquiries();
    else if ((m = h.match(/^#\/orders\/([A-Za-z0-9-]+)$/))) viewOrder(m[1]);
    else if ((m = h.match(/^#\/products\/([A-Za-z0-9-]+)$/))) viewEditor(m[1]);
    else { location.hash = "#/dashboard"; }
  }
  window.addEventListener("hashchange", route);
  window.addEventListener("beforeunload", function (e) { if (dirty) { e.preventDefault(); e.returnValue = ""; } });

  /* Tables become stacked cards on phones: every cell gets its column name */
  function labelTables() {
    $$(".tbl").forEach(function (t) {
      var heads = $$("thead th", t).map(function (x) { return x.textContent.trim(); });
      $$("tbody tr", t).forEach(function (tr) { $$("td", tr).forEach(function (td, i) { if (!td.hasAttribute("data-label")) td.setAttribute("data-label", heads[i] || ""); }); });
    });
  }
  if ("MutationObserver" in window) { var lt; new MutationObserver(function () { cancelAnimationFrame(lt); lt = requestAnimationFrame(labelTables); }).observe(app, { childList: true, subtree: true }); }

  /* ---------- START ---------- */
  function boot() {
    if (cfg.dataSource !== "supabase") { app.innerHTML = '<div class="adm-login"><div class="adm-login__box"><h1>Admin unavailable</h1><p class="muted">The admin area needs the live database. Set dataSource to "supabase" in config.js.</p></div></div>'; return; }
    if (!store(SK)) { renderLogin(); return; }
    app.innerHTML = '<p class="muted" style="padding:40px">Checking your access…</p>';
    checkAccess().then(function (r) {
      if (!r.ok) { renderNoAccess(r.reason || "This account doesn’t have admin access."); return; }
      return rest("categories?select=id,name&order=sort_order").then(function (cats) { CATS = cats; current = ""; route(); try { if (sessionStorage.getItem("cb_welcome")) { sessionStorage.removeItem("cb_welcome"); setTimeout(function () { toast("Welcome back, " + ((window.CHEEBEST_CONFIG && CHEEBEST_CONFIG.adminName) || "Chidinma")); }, 500); } } catch (e) {} });
    }).catch(handleErr);
  }
  boot();
})();

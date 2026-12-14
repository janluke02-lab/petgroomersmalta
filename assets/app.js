// ================= SETTINGS: edit before going live =================
const CONFIG = {
  // Contact form: Shopify emails the message to the store owner (page template page.pgm-contact.liquid)
  contactUrl: "https://v40rkt-qb.myshopify.com/pages/send-message?v=3",

  // Packs. Prices must match the structured data in products/steam-brush/index.html.
  packs: {
    1: { name: "1 brush",   sub: "Try it out",       price: 44.98, sku: "PG-STEAM-X1" },
    2: { name: "2 brushes", sub: "One for each pet", price: 78.31, sku: "PG-STEAM-X2" },
    3: { name: "3 brushes", sub: "Spares and gifts", price: 103.31, sku: "PG-STEAM-X3" },
  },
  colours: {
    orange: { name: "Orange", image: "/assets/img/steam-brush-orange-cutout-160.webp" },
    white:  { name: "White",  image: "/assets/img/steam-brush-white-cutout-160.webp" },
  },

  // Delivery promise shown on the site. Keep it true to how you actually deliver.
  delivery: { time: "1-3 working days" },

  // Real offers only. Leave text empty to hide. endsAt must be the genuine end of the offer.
  // e.g. offer: { text: "Christmas: Buy 2, get 1 FREE", endsAt: "2026-12-24T23:59:00+01:00" },
  offer: { text: "🐾 Launch offer: 40% OFF, 1 brush just €26.99", endsAt: "2026-12-31T23:59:00+01:00" },

  // Launch discount, applied automatically to every price and at Shopify checkout until endsAt.
  // The same code must exist in Shopify (Discounts). Set code to "" to switch it off.
  welcome: { code: "GROOM40", percent: 40, endsAt: "2026-12-31T23:59:00+01:00" },

  // Christmas deadline line on the product page, shown from showFrom until lastOrder.
  christmas: { showFrom: "2026-11-15T00:00:00+01:00", lastOrder: "2026-12-18T18:00:00+01:00" },

  // Real stock only. Set to the number of brushes you actually have left, or null to hide.
  stockLeft: null,

  // Meta Pixel (Events Manager). Loads only on the real site, and only after the visitor accepts cookies.
  // InitiateCheckout and Purchase come from Shopify's Facebook & Instagram app, using the same Pixel.
  pixelId: "1684864096755155",

  // Shopify checkout. Fill in once the product exists in Shopify:
  //   shopifyDomain: your-store.myshopify.com
  //   variantIds: from Shopify admin > Products > variant URL (the number at the end), one per pack and colour
  // Set shopifyLive to true once the Shopify store has a plan and its password is turned off.
  shopifyLive: true,
  shopifyDomain: "v40rkt-qb.myshopify.com",
  variantIds: {
    "1-orange": "68560320102620",
    "1-white": "68560320135388",
    "2-orange": "68560320168156",
    "2-white": "68560320200924",
    "3-orange": "68560320233692",
    "3-white": "68560320266460",
  },
};
// ====================================================================

const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const euro = (n) => "€" + n.toFixed(2);
// Events wait here until the visitor accepts cookies, and are never sent if they don't
const waiting = [];
const track = (event, data) => { if (window.fbq) window.fbq("track", event, data); else waiting.push([event, data]); };

// ---------- Storage (fails safely in private mode) ----------
const store = {
  get() { try { return JSON.parse(localStorage.getItem("pg_cart")) || {}; } catch { return {}; } },
  set(cart) { try { localStorage.setItem("pg_cart", JSON.stringify(cart)); } catch {} },
};
// Cart keys are "pack-colour", e.g. "2-orange"
const packOf = (key) => CONFIG.packs[key.split("-")[0]];
const colourOf = (key) => CONFIG.colours[key.split("-")[1]];
let cart = store.get();
// Drop items that no longer exist (e.g. after changing packs or colours)
Object.keys(cart).forEach((k) => { if (!packOf(k) || !colourOf(k)) delete cart[k]; });
store.set(cart);
const ls = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch {} },
};
const W = CONFIG.welcome;
const welcomeLive = () => Boolean(W.code) && new Date() < new Date(W.endsAt);
const activeDiscount = () => (welcomeLive() ? W : null);

// ---------- Cookie choice and Meta Pixel ----------
const consent = () => ls.get("pg_cookies"); // "yes", "no" or null (not asked yet)
function loadPixel() {
  if (!CONFIG.pixelId || window.fbq || !/(^|\.)petgroomersmalta\.com$/.test(location.hostname)) return;
  const f = (window.fbq = window._fbq = function () { f.callMethod ? f.callMethod.apply(f, arguments) : f.queue.push(arguments); });
  f.push = f; f.loaded = true; f.version = "2.0"; f.queue = [];
  const js = document.createElement("script");
  js.async = true;
  js.src = "https://connect.facebook.net/en_US/fbevents.js";
  document.head.appendChild(js);
  fbq("set", "autoConfig", false, CONFIG.pixelId); // only send the events listed in this file
  fbq("init", CONFIG.pixelId);
  fbq("track", "PageView");
  waiting.splice(0).forEach(([event, data]) => fbq("track", event, data));
}
function askCookies() {
  if ($(".cookies")) return;
  const el = document.createElement("section");
  el.className = "cookies";
  el.setAttribute("aria-label", "Cookies");
  el.innerHTML = `<p><strong>🍪 Can we use cookies?</strong> They show us which of our Meta ads work. <a href="/policies/#cookies">More info</a></p>
    <div><button type="button" class="btn" data-cookies="no">No thanks</button><button type="button" class="btn" data-cookies="yes">Accept</button></div>`;
  document.body.appendChild(el);
  $$("[data-cookies]", el).forEach((b) => b.addEventListener("click", () => {
    const before = consent();
    ls.set("pg_cookies", b.dataset.cookies);
    el.remove();
    if (b.dataset.cookies === "yes") return loadPixel();
    const root = location.hostname.replace(/^www\./, "");
    ["_fbp", "_fbc"].forEach((c) => ["", `; domain=.${root}`].forEach((d) => (document.cookie = `${c}=; path=/; max-age=0${d}`)));
    if (before === "yes") location.reload(); // stops a Pixel that is already running
  }));
  // Never cover a buy button: sit above the sticky buy bar, and step aside while a button is underneath
  const bar = $("[data-sticky-buy]");
  const buttons = $$("main .btn-primary, main .atc-row");
  const firstAsk = !consent(); // opened from "Cookie settings" it always stays visible
  const place = () => {
    if (!el.isConnected) return;
    const barHeight = bar && bar.classList.contains("show") ? bar.offsetHeight : 0;
    el.style.bottom = barHeight ? `${barHeight + 10}px` : "";
    const box = el.getBoundingClientRect();
    const covers = buttons.some((b) => {
      const r = b.getBoundingClientRect();
      return r.width && r.bottom > box.top - 8 && r.top < box.bottom + 8 && r.right > box.left && r.left < box.right;
    });
    el.classList.toggle("aside", firstAsk && covers && !el.contains(document.activeElement));
  };
  place();
  ["scroll", "resize", "load"].forEach((e) => window.addEventListener(e, place, { passive: true }));
  if (bar) new MutationObserver(place).observe(bar, { attributes: true, attributeFilter: ["class"] });
}
if (consent() === "yes") loadPixel();
else if (!consent()) askCookies();
$$("[data-cookie-settings]").forEach((b) => b.addEventListener("click", askCookies));

// ---------- Year ----------
$$("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));

// ---------- Contact form: emails us the message ----------
const contactForm = $("[data-contact-form]");
if (contactForm) {
  if (new URLSearchParams(location.search).has("sent")) {
    $("[data-form-ok]", contactForm).hidden = false;
    history.replaceState(null, "", location.pathname);
  }
  // Coming back with the Back button: make Send usable again
  window.addEventListener("pageshow", () => {
    const btn = $("button[type=submit]", contactForm);
    btn.disabled = false;
    btn.textContent = "Send";
  });
  contactForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(contactForm));
    const err = $("[data-form-error]", contactForm);
    const problem = !f.name.trim() ? ["name", "Please add your name."]
      : !f.comment.trim() ? ["comment", "Please write your message."]
      : !f.email.trim() ? ["email", "Please add your email so we can reply."]
      : !/^\S+@\S+\.\S+$/.test(f.email.trim()) ? ["email", "That email doesn't look right."]
      : null;
    $$("input, textarea", contactForm).forEach((el) => el.removeAttribute("aria-invalid"));
    if (problem) {
      err.textContent = problem[1];
      err.hidden = false;
      const field = contactForm.elements[problem[0]];
      field.setAttribute("aria-invalid", "true");
      field.focus();
      return;
    }
    err.hidden = true;
    const btn = $("button[type=submit]", contactForm);
    btn.disabled = true;
    btn.textContent = "Sending…";
    track("Contact");
    // Hand the message to Shopify (after the # so it never reaches a server log); it sends the email and returns to /contact/?sent=1
    const data = { n: f.name.trim(), m: f.email.trim(), p: f.phone.trim(), b: f.comment.trim() };
    location.href = `${CONFIG.contactUrl}#m=${encodeURIComponent(JSON.stringify(data))}`;
  });
}

// ---------- Urgency: real offer end, real stock ----------
const pad = (n) => String(n).padStart(2, "0");
const fmtLeft = (ms) => {
  const m = Math.max(1, Math.ceil(ms / 60000));
  const h = Math.floor(m / 60);
  return h >= 24 ? `${Math.floor(h / 24)}d ${h % 24}h` : h ? `${h}h ${m % 60}m` : `${m}m`;
};

function renderUrgency() {
  const ends = CONFIG.offer.endsAt ? new Date(CONFIG.offer.endsAt) - new Date() : 0;
  const live = Boolean(CONFIG.offer.text) && ends > 0;
  const secs = Math.max(0, Math.floor(ends / 1000));
  const d = Math.floor(secs / 86400), h = Math.floor((secs % 86400) / 3600), m = Math.floor((secs % 3600) / 60), s = secs % 60;
  const time = CONFIG.delivery.time;

  $$("[data-urgency-bar], [data-cutoff-big]").forEach((el) => (el.hidden = !live));
  $$("[data-clock]").forEach((el) => (el.textContent = `${d}d ${pad(h)}:${pad(m)}:${pad(s)}`));
  $$("[data-cd-d]").forEach((el) => (el.textContent = pad(d)));
  $$("[data-cd-h]").forEach((el) => (el.textContent = pad(h)));
  $$("[data-cd-m]").forEach((el) => (el.textContent = pad(m)));
  $$("[data-cd-s]").forEach((el) => (el.textContent = pad(s)));
  $$("[data-cutoff]").forEach((el) => {
    $("[data-cutoff-text]", el).innerHTML = live
      ? `<strong>Free delivery</strong> in ${time} · launch offer ends in <strong>${fmtLeft(ends)}</strong>`
      : `<strong>Free delivery</strong> across Malta in ${time}`;
    el.hidden = false;
  });
  $$("[data-cutoff-mini]").forEach((el) => (el.textContent = live ? `${W.percent}% off ends in ${fmtLeft(ends)}` : `Free delivery in ${time}`));

  $$("[data-offer]").forEach((el) => {
    el.hidden = !live;
    if (live) {
      $("[data-offer-text]", el).textContent = CONFIG.offer.text;
      $("[data-offer-countdown]", el).textContent = fmtLeft(ends);
    }
  });

  $$("[data-stock]").forEach((el) => {
    const n = CONFIG.stockLeft;
    el.hidden = !(Number.isInteger(n) && n > 0 && n <= 50);
    if (!el.hidden) el.innerHTML = `<span class="stock-dot" aria-hidden="true"></span> Only <strong>${n} brushes</strong> left in this batch`;
  });
}
renderUrgency();
setInterval(renderUrgency, 1000);

// ---------- Header shadow on scroll ----------
const header = $(".site-header");
if (header) {
  const onScroll = () => header.classList.toggle("scrolled", window.scrollY > 8);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
}

// ---------- Pack selection ----------
const packInputs = $$('input[name="pack"]');
const qtyInput = $("#qty");
const colourInputs = $$('input[name="colour"]');
const selectedPack = () => (packInputs.find((i) => i.checked) || { value: "1" }).value;
const selectedColour = () => (colourInputs.find((i) => i.checked) || { value: "orange" }).value;
const colourFromLink = new URLSearchParams(location.search).get("colour");
let showSlide = () => {};

// Prices: while the launch offer runs, show the real discounted price and strike the normal price.
// Shopify rounds the discount down to the cent, so we do too.
const discountOff = (price, d) => (d ? Math.floor(Math.round(price * 100) * d.percent / 100 + 1e-6) / 100 : 0);
const priceNow = (key) => CONFIG.packs[key].price - discountOff(CONFIG.packs[key].price, activeDiscount());
function renderPrices() {
  const d = activeDiscount();
  $$("[data-from-price]").forEach((el) => {
    const p = CONFIG.packs[1].price;
    el.textContent = euro(p - discountOff(p, d));
  });
  $$("[data-pack-price]").forEach((el) => {
    const p = CONFIG.packs[el.dataset.packPrice];
    if (p) el.textContent = euro(p.price - discountOff(p.price, d));
  });
  $$("[data-pack-was]").forEach((el) => {
    const k = el.dataset.packWas;
    if (!CONFIG.packs[k]) return;
    el.textContent = euro(d ? CONFIG.packs[k].price : CONFIG.packs[1].price * Number(k));
    el.hidden = !d && k === "1";
    el.setAttribute("aria-label", d ? "normal price" : "if bought separately");
  });
}

// Price per brush (after the launch discount)
const perBrush = (key) => {
  const price = CONFIG.packs[key].price;
  return (price - discountOff(price, activeDiscount())) / Number(key);
};
function renderPerBrush() {
  $$("[data-per-brush]").forEach((el) => {
    if (CONFIG.packs[el.dataset.perBrush]) el.textContent = euro(perBrush(el.dataset.perBrush));
  });
}
renderPrices();
renderPerBrush();

function updatePack() {
  const key = selectedPack();
  const colour = selectedColour();
  const p = CONFIG.packs[key];
  const brushes = Number(key);
  const save = CONFIG.packs[1].price * brushes - p.price;
  const d = activeDiscount();
  const now = p.price - discountOff(p.price, d);
  $$("[data-price-display]").forEach((el) => (el.textContent = euro(now)));
  $$("[data-price-note]").forEach((el) => {
    el.textContent = d
      ? `${d.percent}% OFF`
      : brushes > 1 ? `Save ${euro(save)} (${Math.round((save / (p.price + save)) * 100)}%) vs buying separately` : "Free delivery";
  });
  $$("[data-price-was]").forEach((el) => {
    el.textContent = d ? euro(p.price) : brushes > 1 ? euro(p.price + save) : "";
    el.hidden = !d && brushes === 1;
  });
  $$("[data-colour-name]").forEach((el) => (el.textContent = CONFIG.colours[colour].name));
  $$("[data-sticky-name]").forEach((el) => (el.textContent = `${p.name}, ${CONFIG.colours[colour].name}`));
  $$("[data-sticky-price]").forEach((el) => (el.textContent = euro(now)));
  $$("[data-per-brush-selected]").forEach((el) => (el.textContent = euro(perBrush(key))));
  // Shareable variant URL (canonical stays on the main page)
  const url = new URL(location.href);
  url.searchParams.set("pack", key);
  url.searchParams.set("colour", colour);
  history.replaceState(null, "", url);
}

if (packInputs.length) {
  const params = new URLSearchParams(location.search);
  const pick = (inputs, value) => { const match = inputs.find((i) => i.value === value); if (match) match.checked = true; return match; };
  pick(packInputs, params.get("pack"));
  pick(colourInputs, params.get("colour"));
  packInputs.forEach((i) => i.addEventListener("change", updatePack));
  colourInputs.forEach((i) => i.addEventListener("change", () => { updatePack(); showSlide(i.value); }));
  // "?pack=N" links on the product page pick the pack and colour without reloading
  $$('a[href^="?pack="], a[href^="?colour="]').forEach((a) =>
    a.addEventListener("click", (e) => {
      e.preventDefault();
      const q = new URLSearchParams(a.search);
      pick(packInputs, q.get("pack"));
      if (pick(colourInputs, q.get("colour"))) showSlide(q.get("colour"));
      updatePack();
      $("#atc").scrollIntoView({ behavior: "smooth", block: "center" });
    })
  );
  updatePack();
  track("ViewContent", { content_type: "product", content_ids: [CONFIG.packs[selectedPack()].sku], currency: "EUR", value: priceNow(selectedPack()) });
}

// ---------- Quantity stepper ----------
$$("[data-qty]").forEach((b) =>
  b.addEventListener("click", () => {
    const v = Math.min(20, Math.max(1, (parseInt(qtyInput.value, 10) || 1) + Number(b.dataset.qty)));
    qtyInput.value = v;
  })
);
if (qtyInput) {
  qtyInput.addEventListener("change", () => {
    qtyInput.value = Math.min(20, Math.max(1, parseInt(qtyInput.value, 10) || 1));
  });
}

// ---------- Cart ----------
const drawer = $("[data-cart]");
const overlay = $("[data-overlay]");
let lastFocus = null;

function cartTotal() {
  return Object.entries(cart).reduce((sum, [k, q]) => sum + (packOf(k)?.price || 0) * q, 0);
}
function cartCount() {
  return Object.values(cart).reduce((a, b) => a + b, 0);
}

function renderCart() {
  const count = cartCount();
  $$("[data-cart-count]").forEach((el) => {
    el.textContent = count;
    el.hidden = count === 0;
  });
  if (!drawer) return;
  const list = $("[data-cart-items]", drawer);
  list.innerHTML = "";
  const d = activeDiscount();
  let running = 0; // share the discount over the lines so they always add up to the total
  Object.entries(cart).forEach(([key, q]) => {
    const p = packOf(key);
    const c = colourOf(key);
    if (!p || !c) return;
    const full = p.price * q;
    const lineOff = discountOff(running + full, d) - discountOff(running, d);
    running += full;
    const li = document.createElement("li");
    li.className = "cart-item";
    li.innerHTML = `
      <img src="${c.image}" alt="" width="72" height="72">
      <div>
        <h3>Steam Brush · ${p.name}</h3>
        <div class="ci-sub">${c.name}</div>
        <div class="qty" aria-label="Quantity">
          <button type="button" data-ci="-1" aria-label="Decrease">−</button>
          <span>${q}</span>
          <button type="button" data-ci="1" aria-label="Increase">+</button>
        </div>
      </div>
      <div class="ci-right">
        <div class="ci-prices">
          ${d ? `<s class="ci-was" aria-label="normal price ${euro(full)}">${euro(full)}</s>` : ""}
          <span class="ci-price">${euro(full - lineOff)}</span>
        </div>
        <button type="button" class="ci-remove">Remove</button>
      </div>`;
    $$("[data-ci]", li).forEach((b) =>
      b.addEventListener("click", () => setQty(key, q + Number(b.dataset.ci)))
    );
    $(".ci-remove", li).addEventListener("click", () => setQty(key, 0));
    list.appendChild(li);
  });
  const empty = count === 0;
  $("[data-cart-empty]", drawer).hidden = !empty;
  $("[data-cart-foot]", drawer).hidden = empty;
  $("[data-cart-free]", drawer).hidden = empty;
  const sub = cartTotal();
  const off = discountOff(sub, d);
  $("[data-cart-subtotal]", drawer).textContent = euro(sub);
  $("[data-cart-discount]", drawer).hidden = !off;
  if (off) {
    $("[data-cart-code]", drawer).textContent = d.code;
    $("[data-cart-discount-amt]", drawer).textContent = "−" + euro(off);
  }
  $("[data-cart-total]", drawer).textContent = euro(sub - off);

  // Nudge a single pack up to the next pack size, same colour
  const up = $("[data-cart-upsell]", drawer);
  const keys = Object.keys(cart);
  const [pack, colour] = keys.length === 1 && cart[keys[0]] === 1 ? keys[0].split("-") : [];
  const next = CONFIG.packs[Number(pack) + 1] ? String(Number(pack) + 1) : null;
  up.hidden = !next;
  if (next) {
    const net = (k) => CONFIG.packs[k].price - discountOff(CONFIG.packs[k].price, d);
    const name = CONFIG.packs[next].name;
    up.innerHTML = `<p><strong>Add one more brush</strong> for just ${euro(net(next) - net(pack))}. Perfect for a second pet, or as a gift.</p>
      <button type="button" class="btn btn-ghost btn-block" data-upgrade>Upgrade to ${name}</button>`;
    $("[data-upgrade]", up).addEventListener("click", () => {
      delete cart[keys[0]];
      cart[`${next}-${colour}`] = 1;
      store.set(cart);
      renderCart();
      showToast(`Upgraded to ${name}`);
    });
  }
}

function setQty(key, q) {
  if (q <= 0) delete cart[key];
  else cart[key] = Math.min(20, q);
  store.set(cart);
  renderCart();
}

function openCart() {
  if (!drawer) return;
  lastFocus = document.activeElement;
  overlay.hidden = false;
  requestAnimationFrame(() => overlay.classList.add("show"));
  drawer.classList.add("open");
  drawer.setAttribute("aria-hidden", "false");
  drawer.inert = false;
  document.body.style.overflow = "hidden";
  $("[data-close-cart]", drawer).focus();
}
function closeCart() {
  if (!drawer) return;
  overlay.classList.remove("show");
  drawer.classList.remove("open");
  drawer.setAttribute("aria-hidden", "true");
  drawer.inert = true;
  document.body.style.overflow = "";
  setTimeout(() => (overlay.hidden = true), 300);
  if (lastFocus) lastFocus.focus();
}

$$("[data-open-cart]").forEach((b) => b.addEventListener("click", openCart));
$$("[data-close-cart]").forEach((b) => b.addEventListener("click", closeCart));
if (overlay) overlay.addEventListener("click", closeCart);
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeCart(); });

const toast = $("[data-toast]");
function showToast(msg) {
  if (!toast) return;
  toast.textContent = msg;
  toast.classList.add("show");
  clearTimeout(showToast.t);
  showToast.t = setTimeout(() => toast.classList.remove("show"), 2200);
}

$$("[data-add-to-cart]").forEach((b) =>
  b.addEventListener("click", () => {
    const pack = selectedPack();
    const key = `${pack}-${selectedColour()}`;
    const q = parseInt(qtyInput?.value, 10) || 1;
    setQty(key, (cart[key] || 0) + q);
    const btn = $(".cart-btn");
    if (btn) { btn.classList.remove("bump"); void btn.offsetWidth; btn.classList.add("bump"); }
    showToast(`Added ${CONFIG.packs[pack].name} to your cart`);
    track("AddToCart", { content_type: "product", content_ids: [CONFIG.packs[pack].sku], currency: "EUR", value: Number((priceNow(pack) * q).toFixed(2)) });
    openCart();
  })
);

// ---------- Checkout ----------
// Shopify can't see the cookie choice made on this site, so we attach it when creating the checkout.
// Returns null if that fails; the plain cart link below always works.
async function checkoutWithConsent(items, code) {
  const yes = consent() === "yes";
  const query = `mutation ($input: CartInput!, $consent: VisitorConsent!) @inContext(country: MT, visitorConsent: $consent) {
    cartCreate(input: $input) { cart { checkoutUrl discountCodes { applicable } } } }`;
  const variables = {
    input: {
      lines: items.map(([k, q]) => ({ merchandiseId: `gid://shopify/ProductVariant/${CONFIG.variantIds[k]}`, quantity: q })),
      discountCodes: code ? [code] : [],
    },
    consent: { marketing: yes, analytics: yes, preferences: yes },
  };
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), 3000);
  try {
    const res = await fetch(`https://${CONFIG.shopifyDomain}/api/2026-07/graphql.json`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query, variables }),
      signal: stop.signal,
    });
    const made = (await res.json()).data.cartCreate.cart;
    if (code && !made.discountCodes.some((d) => d.applicable)) return null;
    const url = new URL(made.checkoutUrl);
    // Carry the ad click over to Shopify's domain so Meta can match the sale to the ad
    const click = yes && (document.cookie.match(/(?:^|; )_fbc=fb\.\d\.\d+\.([^;]+)/) || [])[1];
    if (click) url.searchParams.set("fbclid", click);
    return url.href;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

$$("[data-checkout]").forEach((b) => {
  const label = b.textContent;
  window.addEventListener("pageshow", () => { b.disabled = false; b.textContent = label; });
  b.addEventListener("click", async () => {
    const items = Object.entries(cart);
    if (!items.length) return;
    if (!(CONFIG.shopifyLive && CONFIG.shopifyDomain && items.every(([k]) => CONFIG.variantIds[k]))) {
      showToast("Checkout isn't available right now. Please try again in a few minutes.");
      return;
    }
    b.disabled = true;
    b.textContent = "Opening checkout…";
    const code = activeDiscount()?.code;
    const lines = items.map(([k, q]) => `${CONFIG.variantIds[k]}:${q}`).join(",");
    const link = `https://${CONFIG.shopifyDomain}/cart/${lines}` + (code ? `?discount=${encodeURIComponent(code)}` : "");
    location.href = (consent() && (await checkoutWithConsent(items, code))) || link;
  });
});

renderCart();

// ---------- Gallery (changes by itself, waits while someone is using it) ----------
const track_ = $("#gallery-track");
const thumbsWrap = $("[data-thumbs]");
if (track_ && thumbsWrap) {
  const slides = $$("img", track_);
  const thumbs = slides.map((img, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "thumb" + (i === 0 ? " active" : "");
    b.setAttribute("aria-label", `Show image ${i + 1}: ${img.alt}`);
    b.innerHTML = `<img src="${img.getAttribute("src").replace(".webp", "-160.webp")}" alt="" width="76" height="76" loading="lazy">`;
    b.addEventListener("click", () => { rest(); go(i); });
    thumbsWrap.appendChild(b);
    return b;
  });
  const gallery = track_.closest(".gallery");
  const counter = $("[data-gallery-count]");
  let current = 0;
  let target = null; // the photo we are sliding to, or null when the visitor is swiping
  let settle;
  const posOf = (i) => Math.min(slides[i].offsetLeft - slides[0].offsetLeft, track_.scrollWidth - track_.clientWidth);
  const nearest = () => slides.reduce((best, _, i) =>
    Math.abs(posOf(i) - track_.scrollLeft) < Math.abs(posOf(best) - track_.scrollLeft) ? i : best, 0);
  const mark = (i) => {
    current = i;
    thumbs.forEach((t, j) => t.classList.toggle("active", j === i));
    if (counter) counter.textContent = `${i + 1} / ${slides.length}`;
  };
  // If a slide gets interrupted, jump to the right photo so picture and counter always match
  const settled = () => {
    if (target !== null && Math.abs(track_.scrollLeft - posOf(target)) > 2) track_.scrollTo({ left: posOf(target), behavior: "instant" });
    target = null;
    mark(nearest());
  };
  const go = (i) => {
    target = (i + slides.length) % slides.length;
    slides[target].loading = "eager";
    slides[(target + 1) % slides.length].loading = "eager"; // have the following photo ready
    mark(target);
    track_.scrollTo({ left: posOf(target), behavior: "smooth" });
    clearTimeout(settle);
    settle = setTimeout(settled, 600);
  };
  track_.addEventListener("scroll", () => {
    if (target === null) mark(nearest());
    clearTimeout(settle);
    settle = setTimeout(settled, 200);
  }, { passive: true });
  window.addEventListener("resize", () => track_.scrollTo({ left: posOf(current), behavior: "instant" }));

  // Next photo every 3.5 seconds. After a swipe or tap it waits 8 seconds; picking a colour stops it.
  let visible = true;
  let nextAt = Date.now() + 3500;
  const rest = () => (nextAt = Date.now() + 8000);
  const canHover = matchMedia("(hover: hover)");
  const timer = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : setInterval(() => {
    if (!visible || document.hidden || (canHover.matches && gallery.matches(":hover")) || $(":focus-visible", gallery)) nextAt = Math.max(nextAt, Date.now() + 1500);
    if (Date.now() < nextAt) return;
    nextAt = Date.now() + 3500;
    go(current + 1);
  }, 250);
  ["touchstart", "touchmove", "touchend", "wheel"].forEach((e) => track_.addEventListener(e, () => { target = null; rest(); }, { passive: true }));
  if ("IntersectionObserver" in window) new IntersectionObserver(([e]) => (visible = e.isIntersecting), { threshold: .3 }).observe(track_);

  showSlide = (colour) => { const i = slides.findIndex((s) => s.dataset.colour === colour); if (i >= 0) { clearInterval(timer); go(i); } };
  $$("[data-gal]").forEach((b) => b.addEventListener("click", () => { rest(); go(current + Number(b.dataset.gal)); }));
  track_.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    rest();
    go(current + (e.key === "ArrowRight" ? 1 : -1));
  });
  if (colourFromLink) showSlide(selectedColour());
}

// ---------- Sticky mobile buy bar ----------
const sticky = $("[data-sticky-buy]");
const atc = $("#atc") || $("[data-sticky-anchor]");
if (sticky && atc && "IntersectionObserver" in window) {
  new IntersectionObserver(([entry]) => {
    const show = !entry.isIntersecting && entry.boundingClientRect.top < 0;
    sticky.classList.toggle("show", show);
    sticky.setAttribute("aria-hidden", String(!show));
    sticky.inert = !show;
    $(".btn", sticky).tabIndex = show ? 0 : -1;
  }).observe(atc);
}

// ---------- Scroll reveal ----------
if ("IntersectionObserver" in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    });
  }, { threshold: 0.15 });
  $$(".reveal").forEach((el) => io.observe(el));
} else {
  $$(".reveal").forEach((el) => el.classList.add("in"));
}

// ---------- Christmas deadline (real last order date) ----------
(() => {
  const el = $("[data-xmas]");
  if (!el || !CONFIG.christmas) return;
  const now = new Date(), from = new Date(CONFIG.christmas.showFrom), last = new Date(CONFIG.christmas.lastOrder);
  if (now < from || now > last) return;
  const day = last.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "Europe/Malta" });
  el.innerHTML = `🎁 <strong>Christmas:</strong> order by ${day}, 6pm for delivery before Christmas`;
  el.hidden = false;
})();

// ---------- Launch discount note under the price ----------
$$("[data-code-hint]").forEach((el) => {
  const d = activeDiscount();
  el.hidden = !d;
  if (d) el.innerHTML = `<strong>Launch offer:</strong> ${d.percent}% off is applied for you at checkout. One use per customer.`;
});

// ---------- Structured data: back to the normal prices once the offer ends ----------
if (!welcomeLive()) {
  const ld = $('script[type="application/ld+json"]');
  if (ld && ld.textContent.includes('"Product"')) {
    const data = JSON.parse(ld.textContent);
    const product = data["@graph"].find((n) => n["@type"] === "Product");
    product.offers.forEach((o, i) => {
      o.price = CONFIG.packs[i + 1].price.toFixed(2);
      delete o.priceValidUntil;
    });
    ld.textContent = JSON.stringify(data);
  }
}

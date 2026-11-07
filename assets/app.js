// ================= SETTINGS: edit before going live =================
const CONFIG = {
  // Contact details shown on the site
  whatsapp: "35699031202",          // international format, digits only
  phoneDisplay: "+356 9903 1202",

  // Packs. Prices must match the structured data in products/steam-brush/index.html.
  packs: {
    1: { name: "1 brush",   sub: "Try it out",       price: 58.32, sku: "PG-STEAM-X1" },
    2: { name: "2 brushes", sub: "One for each pet", price: 99.98, sku: "PG-STEAM-X2" },
    3: { name: "3 brushes", sub: "Spares and gifts", price: 133.32, sku: "PG-STEAM-X3" },
  },
  colours: {
    orange: { name: "Orange", image: "/assets/img/steam-brush-orange.webp" },
    white:  { name: "White",  image: "/assets/img/steam-brush-white.webp" },
  },

  // Delivery cut-off (Malta time). Orders before cutoffHour on a delivery day arrive the next delivery day.
  // Keep this true to how you actually deliver: the countdown promises it to customers.
  delivery: { cutoffHour: 18, days: [1, 2, 3, 4, 5] }, // 0 = Sunday ... 6 = Saturday

  // Real offers only. Leave text empty to hide. endsAt must be the genuine end of the offer.
  // e.g. offer: { text: "Christmas: Buy 2, get 1 FREE", endsAt: "2026-12-24T23:59:00+01:00" },
  offer: { text: "🐾 Launch offer: 40% OFF, 1 brush just €34.99", endsAt: "2026-12-31T23:59:00+01:00" },

  // "Brush away the fur" launch discount. Create the same code in Shopify (Discounts) before going live.
  // It is only offered and applied until endsAt. Set code to "" to switch the scratch card off.
  welcome: { code: "GROOM40", percent: 40, endsAt: "2026-12-31T23:59:00+01:00", delaySeconds: 10 },

  // Christmas deadline line on the product page, shown from showFrom until lastOrder.
  christmas: { showFrom: "2026-11-15T00:00:00+01:00", lastOrder: "2026-12-22T18:00:00+01:00" },

  // Real stock only. Set to the number of brushes you actually have left, or null to hide.
  stockLeft: null,

  // Shopify checkout. Fill in once the product exists in Shopify:
  //   shopifyDomain: your-store.myshopify.com
  //   variantIds: from Shopify admin > Products > variant URL (the number at the end), one per pack and colour
  // Until then, checkout sends the order to WhatsApp instead.
  shopifyDomain: "",
  variantIds: { "1-orange": "", "1-white": "", "2-orange": "", "2-white": "", "3-orange": "", "3-white": "" },
};
// ====================================================================

const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const euro = (n) => "€" + n.toFixed(2);
const track = (event, data) => { if (window.fbq) window.fbq("track", event, data); };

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
const activeDiscount = () => (welcomeLive() && ls.get("pg_code") === W.code ? W : null);

// ---------- Contact links, year ----------
const waLink = (text) => `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(text)}`;
$$("[data-whatsapp]").forEach((a) => {
  a.href = waLink(a.dataset.whatsapp || "Hi Pet Groomers Malta!");
  a.target = "_blank";
  a.rel = "noopener";
});
$$("[data-contact=phone]").forEach((el) => (el.textContent = CONFIG.phoneDisplay));
$$("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));

// ---------- Contact form: sends the message to WhatsApp (no server needed) ----------
const contactForm = $("[data-contact-form]");
if (contactForm) {
  contactForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(contactForm));
    const err = $("[data-form-error]", contactForm);
    const problem = !f.name.trim() ? ["name", "Please add your name."]
      : !f.comment.trim() ? ["comment", "Please write your message."]
      : !f.email.trim() && !f.phone.trim() ? ["email", "Please add an email or phone number so we can reply."]
      : f.email.trim() && !/^\S+@\S+\.\S+$/.test(f.email.trim()) ? ["email", "That email doesn't look right."]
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
    const msg = [
      "Hi Pet Groomers Malta!",
      "",
      f.comment.trim(),
      "",
      `Name: ${f.name.trim()}`,
      f.email.trim() ? `Email: ${f.email.trim()}` : null,
      f.phone.trim() ? `Phone: ${f.phone.trim()}` : null,
    ].filter((l) => l !== null).join("\n");
    window.open(waLink(msg), "_blank", "noopener");
    track("Contact");
    showToast("Opening WhatsApp…");
  });
}

// ---------- Urgency: delivery cut-off, real offer end, real stock ----------
const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const maltaNow = () => new Date(new Date().toLocaleString("en-US", { timeZone: "Europe/Malta" }));
const isDeliveryDay = (d) => CONFIG.delivery.days.includes(d.getDay());
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const nextDeliveryDay = (d) => { let x = addDays(d, 1); while (!isDeliveryDay(x)) x = addDays(x, 1); return x; };
const fmtLeft = (ms) => {
  const m = Math.max(1, Math.ceil(ms / 60000));
  const h = Math.floor(m / 60);
  return h >= 24 ? `${Math.floor(h / 24)}d ${h % 24}h` : h ? `${h}h ${m % 60}m` : `${m}m`;
};

function deliveryCutoff() {
  const now = maltaNow();
  let orderDay = new Date(now);
  const cutoffOn = (d) => { const c = new Date(d); c.setHours(CONFIG.delivery.cutoffHour, 0, 0, 0); return c; };
  if (!isDeliveryDay(orderDay) || now >= cutoffOn(orderDay)) {
    orderDay = nextDeliveryDay(orderDay);
  }
  const deadline = cutoffOn(orderDay);
  const arrives = nextDeliveryDay(orderDay);
  const tomorrow = addDays(now, 1).toDateString() === arrives.toDateString();
  const label = tomorrow ? "tomorrow" : `${DAY_NAMES[arrives.getDay()].slice(0, 3)} ${arrives.getDate()} ${arrives.toLocaleString("en-GB", { month: "short" })}`;
  return { left: deadline - now, label, sameDay: deadline.toDateString() === now.toDateString() };
}

const pad = (n) => String(n).padStart(2, "0");
function renderUrgency() {
  const c = deliveryCutoff();
  const secs = Math.max(0, Math.floor(c.left / 1000));
  const h = Math.floor(secs / 3600), m = Math.floor((secs % 3600) / 60), sec = secs % 60;
  const clock = `${pad(h)}:${pad(m)}:${pad(sec)}`;
  const short = h ? `${h}h ${pad(m)}m` : `${m}m ${pad(sec)}s`;

  $$("[data-cutoff-day]").forEach((el) => (el.textContent = c.label));
  $$("[data-clock]").forEach((el) => (el.textContent = clock));
  $$("[data-urgency-bar], [data-cutoff-big]").forEach((el) => (el.hidden = false));
  $$("[data-cd-h]").forEach((el) => (el.textContent = pad(h)));
  $$("[data-cd-m]").forEach((el) => (el.textContent = pad(m)));
  $$("[data-cd-s]").forEach((el) => (el.textContent = pad(sec)));
  $$("[data-cutoff]").forEach((el) => {
    $("[data-cutoff-text]", el).innerHTML = `Order within <strong>${short}</strong> for free delivery <strong>${c.label}</strong>`;
    el.hidden = false;
  });
  $$("[data-cutoff-mini]").forEach((el) => (el.innerHTML = `Order in ${short} · arrives ${c.label}`));

  const ends = CONFIG.offer.endsAt ? new Date(CONFIG.offer.endsAt) - new Date() : 0;
  $$("[data-offer]").forEach((el) => {
    const on = CONFIG.offer.text && ends > 0;
    el.hidden = !on;
    if (on) {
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
const selectedPack = () => (packInputs.find((i) => i.checked) || { value: "2" }).value;
const selectedColour = () => (colourInputs.find((i) => i.checked) || { value: "orange" }).value;
const colourFromLink = new URLSearchParams(location.search).get("colour");
let showSlide = () => {};

// Prices: with a claimed launch code, show the real discounted price and strike the normal price
const discountOff = (price, d) => (d ? Math.round(price * d.percent) / 100 : 0);
function renderPrices() {
  const d = activeDiscount();
  // "From" price: the launch price while anyone can still claim the code, then the normal price
  $$("[data-from-price]").forEach((el) => {
    const p = CONFIG.packs[1].price;
    el.textContent = euro(p - discountOff(p, welcomeLive() ? W : null));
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

// Price per brush (after any claimed launch discount)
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
      ? `${d.percent}% OFF with ${d.code}`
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
  track("ViewContent", { content_ids: [CONFIG.packs[selectedPack()].sku], currency: "EUR", value: CONFIG.packs[selectedPack()].price });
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
  Object.entries(cart).forEach(([key, q]) => {
    const p = packOf(key);
    const c = colourOf(key);
    if (!p || !c) return;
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
        <span class="ci-price">${euro(p.price * q)}</span>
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
  const d = activeDiscount();
  const off = d ? Math.round(sub * d.percent) / 100 : 0;
  $("[data-cart-subtotal]", drawer).textContent = euro(sub);
  $("[data-cart-discount]", drawer).hidden = !off;
  if (off) {
    $("[data-cart-code]", drawer).textContent = d.code;
    $("[data-cart-discount-amt]", drawer).textContent = "−" + euro(off);
  }
  $("[data-cart-total]", drawer).textContent = euro(sub - off);
  $$("[data-open-scratch].cart-claim", drawer).forEach((b) => (b.hidden = empty || !welcomeLive() || Boolean(d)));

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
  document.body.style.overflow = "hidden";
  $("[data-close-cart]", drawer).focus();
}
function closeCart() {
  if (!drawer) return;
  overlay.classList.remove("show");
  drawer.classList.remove("open");
  drawer.setAttribute("aria-hidden", "true");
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
    track("AddToCart", { content_ids: [CONFIG.packs[pack].sku], currency: "EUR", value: CONFIG.packs[pack].price * q });
    openCart();
  })
);

// ---------- Checkout ----------
$$("[data-checkout]").forEach((b) =>
  b.addEventListener("click", () => {
    const items = Object.entries(cart);
    if (!items.length) return;
    const d = activeDiscount();
    const total = cartTotal() - (d ? Math.round(cartTotal() * d.percent) / 100 : 0);
    track("InitiateCheckout", { currency: "EUR", value: total, num_items: cartCount() });

    const ready = CONFIG.shopifyDomain && items.every(([k]) => CONFIG.variantIds[k]);
    if (ready) {
      // Shopify cart permalink: hands the cart to Shopify's secure checkout
      const lines = items.map(([k, q]) => `${CONFIG.variantIds[k]}:${q}`).join(",");
      location.href = `https://${CONFIG.shopifyDomain}/cart/${lines}` + (d ? `?discount=${encodeURIComponent(d.code)}` : "");
      return;
    }
    // Fallback until Shopify is connected: order via WhatsApp
    const msg = [
      "Hi Pet Groomers Malta! I'd like to order:",
      ...items.map(([k, q]) => `• ${q} × Steam Brush, ${packOf(k).name}, ${colourOf(k).name} (${euro(packOf(k).price * q)})`),
      d ? `Discount code: ${d.code} (−${d.percent}%)` : null,
      `Total: ${euro(total)} (free delivery)`,
      "",
      "Name:",
      "Address:",
      "Payment (cash on delivery / card):",
    ].filter((l) => l !== null).join("\n");
    window.open(waLink(msg), "_blank", "noopener");
  })
);

renderCart();

// ---------- Gallery (manual only, never auto-rotates) ----------
const track_ = $("#gallery-track");
const thumbsWrap = $("[data-thumbs]");
if (track_ && thumbsWrap) {
  const slides = $$("img", track_);
  const thumbs = slides.map((img, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "thumb" + (i === 0 ? " active" : "");
    b.setAttribute("aria-label", `Show image ${i + 1}: ${img.alt}`);
    b.innerHTML = `<img src="${img.getAttribute("src")}" alt="" width="76" height="76" loading="lazy">`;
    b.addEventListener("click", () => go(i));
    thumbsWrap.appendChild(b);
    return b;
  });
  let current = 0;
  const go = (i) => {
    current = (i + slides.length) % slides.length;
    track_.scrollTo({ left: track_.clientWidth * current, behavior: "smooth" });
  };
  showSlide = (colour) => { const i = slides.findIndex((s) => s.dataset.colour === colour); if (i >= 0) go(i); };
  $$("[data-gal]").forEach((b) => b.addEventListener("click", () => go(current + Number(b.dataset.gal))));
  track_.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") go(current + 1);
    if (e.key === "ArrowLeft") go(current - 1);
  });
  track_.addEventListener("scroll", () => {
    const i = Math.round(track_.scrollLeft / track_.clientWidth);
    if (i !== current) current = i;
    thumbs.forEach((t, j) => t.classList.toggle("active", j === i));
  }, { passive: true });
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

// ---------- "Brush away the fur" launch discount ----------
const scratch = $("[data-scratch]");
function updateCodeHint() {
  const d = activeDiscount();
  $$("[data-code-hint]").forEach((el) => {
    el.hidden = !welcomeLive();
    el.innerHTML = d
      ? `🎉 <strong>${d.code}</strong> applied: ${d.percent}% off at checkout`
      : `🐾 Launch offer: <button type="button" class="link-btn" data-open-scratch>brush away the fur to unlock ${W.percent}% off</button> (1 brush just ${euro(CONFIG.packs[1].price - discountOff(CONFIG.packs[1].price, W))})`;
    $$("[data-open-scratch]", el).forEach((b) => b.addEventListener("click", openScratch));
  });
}
function openScratch() {
  if (!scratch || !welcomeLive() || !scratch.hidden) return;
  lastFocus = document.activeElement;
  scratch.hidden = false;
  document.body.style.overflow = "hidden";
  requestAnimationFrame(() => { scratch.classList.add("show"); paintFur(); });
  $("[data-scratch-close]", scratch).focus();
}
function closeScratch() {
  if (!scratch || scratch.hidden) return;
  ls.set("pg_scratch_closed", String(Date.now()));
  scratch.classList.remove("show");
  document.body.style.overflow = "";
  setTimeout(() => (scratch.hidden = true), 250);
  if (lastFocus) lastFocus.focus();
}
function revealPrize() {
  const cv = $("[data-scratch-canvas]", scratch);
  cv.classList.add("gone");
  $("[data-scratch-apply]", scratch).hidden = false;
  $("[data-scratch-reveal]", scratch).hidden = true;
}
function paintFur() {
  const area = $("[data-scratch-area]", scratch);
  const cv = $("[data-scratch-canvas]", scratch);
  if (cv.dataset.painted) return;
  cv.dataset.painted = "1";
  const r = area.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  cv.width = r.width * dpr; cv.height = r.height * dpr;
  const ctx = cv.getContext("2d");
  ctx.scale(dpr, dpr);
  ctx.fillStyle = "#c98a4b";
  ctx.fillRect(0, 0, r.width, r.height);
  ctx.lineCap = "round";
  for (let i = 0; i < 900; i++) {
    const x = Math.random() * r.width, y = Math.random() * r.height, a = 1.1 + Math.random() * .9, len = 12 + Math.random() * 18;
    ctx.strokeStyle = ["#b87638", "#dca566", "#a9682e", "#e8bb82"][i % 4];
    ctx.lineWidth = 1.5 + Math.random() * 2;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); ctx.stroke();
  }
  ctx.font = "700 19px Poppins, sans-serif";
  ctx.textAlign = "center";
  ctx.lineWidth = 5;
  ctx.strokeStyle = "#5a3413";
  ctx.strokeText("Brush the fur away here", r.width / 2, r.height / 2 + 7);
  ctx.fillStyle = "#fff";
  ctx.fillText("Brush the fur away here", r.width / 2, r.height / 2 + 7);
  ctx.globalCompositeOperation = "destination-out";
  let down = false, moves = 0;
  const pos = (e) => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  const rub = (e) => {
    if (!down) return;
    const [x, y] = pos(e);
    ctx.beginPath(); ctx.arc(x, y, 22, 0, Math.PI * 2); ctx.fill();
    if (++moves % 8 === 0) {
      const px = ctx.getImageData(0, 0, cv.width, cv.height).data;
      let clear = 0, n = 0;
      for (let i = 3; i < px.length; i += 64) { n++; if (px[i] === 0) clear++; }
      if (clear / n > 0.45) revealPrize();
    }
  };
  cv.addEventListener("pointerdown", (e) => { down = true; cv.setPointerCapture(e.pointerId); rub(e); });
  cv.addEventListener("pointermove", rub);
  cv.addEventListener("pointerup", () => (down = false));
}
if (scratch) {
  $("[data-scratch-percent]", scratch).textContent = W.percent;
  $("[data-scratch-code]", scratch).textContent = W.code;
  $("[data-scratch-apply]", scratch).textContent = `Apply ${W.percent}% off to my order`;
  $("[data-scratch-ends]", scratch).textContent = W.endsAt
    ? `Launch offer ends ${new Date(W.endsAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "Europe/Malta" })}. One use per customer.`
    : "";
  $("[data-scratch-close]", scratch).addEventListener("click", closeScratch);
  $("[data-scratch-reveal]", scratch).addEventListener("click", revealPrize);
  scratch.addEventListener("click", (e) => { if (e.target === scratch) closeScratch(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeScratch(); });
  $("[data-scratch-apply]", scratch).addEventListener("click", () => {
    ls.set("pg_code", W.code);
    closeScratch();
    ls.set("pg_scratch_closed", String(Date.now()));
    showToast(`${W.percent}% off applied: ${W.code}`);
    track("Lead");
    renderCart();
    renderPrices();
    renderPerBrush();
    if (packInputs.length) updatePack();
    updateCodeHint();
  });
  $$("[data-open-scratch]").forEach((b) => {
    b.addEventListener("click", openScratch);
    b.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openScratch(); } });
  });
  // Show after a short delay, or when the mouse heads for the tabs/address bar.
  // Once closed, it rests for 24 hours. Add ?scratch=1 to any URL to force it open (for testing).
  const closedAt = Number(ls.get("pg_scratch_closed")) || 0;
  const forced = new URLSearchParams(location.search).has("scratch");
  if (forced) setTimeout(openScratch, 300);
  else if (welcomeLive() && !ls.get("pg_code") && Date.now() - closedAt > 864e5) {
    const t = setTimeout(openScratch, W.delaySeconds * 1000);
    document.addEventListener("mouseout", function exit(e) {
      if (!e.relatedTarget && e.clientY <= 0) { clearTimeout(t); document.removeEventListener("mouseout", exit); openScratch(); }
    });
  }
}
updateCodeHint();
renderCart();

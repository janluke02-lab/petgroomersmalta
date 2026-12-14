# Pet Groomers Malta website

One-product store (petgroomersmalta.com) for the 3-in-1 pet steam brush, in orange and white. Plain HTML/CSS/JS, no build step.

## Run it locally
In a terminal (WSL):

    cd /mnt/c/Users/tempu/Desktop/petgroomers-site
    python3 -m http.server 8080

Then open http://localhost:8080 in your browser.

## Files
- index.html: landing homepage
- products/steam-brush/index.html: product page (gallery, colours, packs, add to cart)
- contact/, terms/, policies/: contact form, terms, delivery/returns/privacy
- assets/app.js: SETTINGS at the top (prices, colours, offer, contact form, Shopify)
- assets/styles.css: design. Colours: logo teal #034e4e, logo mint #d7ede4, orange #d6490a (buy buttons, urgency) and #f47a1f (accents). Fonts: Poppins (headings), Inter (body).
- assets/img/: product photos, logo, icons, share image
- robots.txt, sitemap.xml: for Google

## Logo and photos
- assets/img/logo.png, logo.webp (teal, header) and logo-white.png (footer) are transparent cut-outs of the real logo. The favicon and app icons use the logo's cat.
- steam-brush-*.webp are transparent cut-outs used on the site. The .jpg versions keep their grey background and are used for Google product data. Replace both when you get better photos.

## To do before launch
1. Check every product claim against a real sample: the mist is not hot, plain water only, the button and handle work as described, and what is in the box. The FAQ and "How to use" say these things to customers.
2. Confirm the importer paperwork with the supplier: CE marking and declaration of conformity. It is a rechargeable electrical product, so the battery and WEEE rules apply to you as the EU importer.
3. Photos: the current ones are cropped from a supplier screenshot, so they are low resolution. Replace with the supplier's originals or your own, keeping the file names (square, about 1200x1200).
4. Prices in assets/app.js are provisional. If you change them, also change them in the structured data at the top of products/steam-brush/index.html, in `offer.text`, and the "from" fallbacks.
5. Dates: `offer` and `welcome` end 31 Dec 2026, and the countdowns count down to that. After it ends, the normal prices apply automatically. Christmas last order date: `christmas.lastOrder` (18 Dec, to fit 1-3 working days).
6. Shopify (store v40rkt-qb.myshopify.com) is set up: product "3-in-1 Steam Brush" (6 variants, IDs in assets/app.js), free Malta delivery, discount GROOM40 (40%, once per customer, ends 31 Dec 2026). The website's Checkout button needs `shopifyLive: true` in assets/app.js, but only after the store has a plan, a payment method (card + Cash on Delivery) and its password turned off.
7. Meta Pixel: `pixelId` in assets/app.js. It loads only on petgroomersmalta.com and only after the visitor accepts cookies. The cookie choice is passed to Shopify when the checkout is created. Purchases are reported by the Facebook & Instagram app in Shopify, which must use the same Pixel.
8. Footer and Terms: add the registered business name, address and VAT number once registered.
9. Reviews: only add real customer reviews.

## SEO checklist (done)
- Unique title (under 60 chars) and meta description (under 160) on every page
- Self-referencing canonical with trailing slash; hreflang en-MT + x-default on every page and in sitemap.xml
- `<html lang="en-MT">`, one H1 per page, no skipped heading levels
- Open Graph / Twitter tags per page; JSON-LD: Organization, WebSite, Product (offers, shipping, returns), BreadcrumbList
- sitemap.xml with lastmod (update the date when pages change) and robots.txt

## Snippets

### Review card (home page, inside `<div class="reviews">`, real reviews only)
```html
          <article class="review">
            <img src="/assets/img/reviews/NAME.jpg" alt="Customer's dog" width="600" height="600" loading="lazy">
            <div class="review-body">
              <div class="stars" aria-label="5 out of 5 stars">★★★★★</div>
              <p>"Review text, in the customer's own words (English or Maltese)."</p>
              <p class="review-who"><strong>First name</strong> · Locality · Verified buyer</p>
            </div>
          </article>
```

## Urgency (assets/app.js CONFIG)
- `delivery.time`: the delivery promise shown everywhere ("1-3 working days"). Delivery is free. If this changes, also update the wording in the HTML pages and the shipping times in the product structured data.
- `welcome`: the launch discount. Applied automatically to all prices and to the Shopify checkout link (`?discount=CODE`) until `endsAt`, then normal prices return by themselves.
- `christmas`: last order date for Christmas delivery, shown on the product page from `showFrom`.
- `offer`: text + real end date shows the top bar with a countdown. Leave text empty to hide.
- `stockLeft`: real number of brushes left shows "Only N brushes left in this batch". `null` hides it.
- Never use fake timers, fake stock or sales that never end: it's illegal under EU consumer law and gets Meta ads rejected.

## Hosting (GitHub Pages)
- The site is a public GitHub repository with GitHub Pages turned on (Settings > Pages > Deploy from branch: main, folder: / root).
- `CNAME` holds the domain (petgroomersmalta.com). `.nojekyll` makes GitHub serve the files as they are.
- DNS at the domain registrar:
  - 4 x `A` records for `@`: 185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153
  - `CNAME` record for `www` pointing to `janluke02-lab.github.io`
- After DNS works, tick "Enforce HTTPS" in Settings > Pages.
- Media: `assets/img/steam-brush-in-hand|loose-hair|calm-dog` are stills from our own videos; `assets/video/steam-brush-in-action.mp4` is a muted 10-second clip.

## SEO notes
- When the offer text or end date changes, update it in assets/app.js AND in the HTML pages (the `data-offer-text` bar and the small script after `</header>`), so the page doesn't jump while loading.
- Prices are also written in the HTML of index.html and products/steam-brush/ (with the 40% off) and in the product page's JSON-LD. Keep them in step with assets/app.js, and put the normal prices in when the offer ends on 31 Dec 2026.
- After real content changes, update `<lastmod>` for that page in sitemap.xml.
- Every gallery image needs a small `-160.webp` version (used for thumbnails).
- Fonts are in assets/fonts (no Google Fonts request). 404.html is the "page not found" page.

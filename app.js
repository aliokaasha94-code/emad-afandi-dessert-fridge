(function () {
  "use strict";

  // Cafe WhatsApp Number (Ali will confirm — keep empty until confirmed)
  // Example format when confirmed: "2010XXXXXXXX" (Egyptian international without "+")
  const CAFE_WHATSAPP_NUMBER = "";

  const ITEM_IMAGE_MAP = {
    // San Sebastian (10) — generated studio cutout on matching wooden tray
    "سان سيباستيان سادة": "images/vitrine/san_sebastian.webp",
    "سان سيباستيان كراميل": "images/vitrine/san_sebastian.webp",
    "سان سيباستيان رافيلو": "images/vitrine/san_sebastian.webp",
    "سان سيباستيان لوتس": "images/vitrine/san_sebastian.webp",
    "سان سيباستيان نوتيلا": "images/vitrine/san_sebastian.webp",
    "سان سيباستيان أوريو": "images/vitrine/san_sebastian.webp",
    "سان سيباستيان بلوبيري": "images/vitrine/san_sebastian.webp",
    "سان سيباستيان شوكليت": "images/vitrine/san_sebastian.webp",
    "سان سيباستيان كيندر": "images/vitrine/san_sebastian.webp",
    "سان سيباستيان فستق": "images/vitrine/san_sebastian.webp",
    // Cheesecake (11) — real official Emad Afandi studio photos
    "تشيز كيك أوريو": "images/vitrine/oreo_cheesecake.webp",
    "تشيز كيك كراميل": "images/vitrine/caramel_cheesecake.webp",
    "تشيز كيك شوكليت": "images/vitrine/chocolate_cheesecake.webp",
    "تشيز كيك فراولة": "images/vitrine/strawberry_cheesecake.webp",
    "تشيز كيك لوتس": "images/vitrine/lotus_cheesecake.webp",
    "تشيز كيك نوتيلا": "images/vitrine/nutella_cheesecake.webp",
    "تشيز كيك بلوبيري": "images/vitrine/blueberry_cheesecake.webp",
    "تشيز كيك رافيلو": "images/vitrine/raffaello_cheesecake.webp",
    "تشيز كيك مانجا": "images/vitrine/mango_cheesecake.webp",
    "تشيز كيك كيندر": "images/vitrine/kinder_bueno_cheesecake.webp",
    "تشيز كيك بستاشيو": "images/vitrine/pistachio_cheesecake.webp",
    // Cakes (5) — studio cutouts on matching wooden trays
    "هاني كيك": "images/vitrine/honey_cake.webp",
    "ريد فيلفيت": "images/vitrine/red_velvet.webp",
    "ماتيلدا كيك": "images/vitrine/matilda_cake.webp",
    "مولتن كيك": "images/vitrine/molten_cake.webp",
    "ميجا ستيك": "images/vitrine/mega_stick.webp",
    // Trompe l'oeil (29) — all 29 real official studio photos
    "ترومب لوي مانجا": "images/vitrine/mango_trompe_l_oeil.webp",
    "ترومب لوي راسبيري": "images/vitrine/raspberry_trompe_l_oeil.webp",
    "ترومب لوي قهوة": "images/vitrine/coffee_bean_trompe_l_oeil.webp",
    "ترومب لوي ليمون": "images/vitrine/lemon_trompe_l_oeil.webp",
    "ترومب لوي برتقال": "images/vitrine/orange_trompe_l_oeil.webp",
    "ترومب لوي تفاح أحمر": "images/vitrine/red_apple_trompe_l_oeil.webp",
    "ترومب لوي بطيخ": "images/vitrine/watermelon_trompe_l_oeil.webp",
    "ترومب لوي موز": "images/vitrine/banana_trompe_l_oeil.webp",
    "ترومب لوي جوز هند": "images/vitrine/coconut_trompe_l_oeil.webp",
    "ترومب لوي يوسفي": "images/vitrine/tangerine_trompe_l_oeil.webp",
    "ترومب لوي كمثرى": "images/vitrine/pear_trompe_l_oeil.webp",
    "ترومب لوي كرز": "images/vitrine/giant_cherry_trompe_l_oeil.webp",
    "ترومب لوي تين": "images/vitrine/fig_trompe_l_oeil.webp",
    "ترومب لوي خوخ": "images/vitrine/peach_trompe_l_oeil.webp",
    "ترومب لوي أفوكادو": "images/vitrine/avocado_trompe_l_oeil.webp",
    "ترومب لوي بندق": "images/vitrine/hazelnut_trompe_l_oeil.webp",
    "ترومب لوي فستق": "images/vitrine/pistachio_trompe_l_oeil.webp",
    "ترومب لوي جوز عين الجمل": "images/vitrine/walnut_trompe_l_oeil.webp",
    "ترومب لوي تفاح أخضر": "images/vitrine/green_apple_trompe_l_oeil.webp",
    "ترومب لوي فراولة": "images/vitrine/strawberry_trompe_l_oeil.webp",
    "ترومب لوي توت أزرق": "images/vitrine/blueberry_trompe_l_oeil.webp",
    "ترومب لوي روشيه": "images/vitrine/giant_rocher_trompe_l_oeil.webp",
    "ترومب لوي جوز هند مانجو": "images/vitrine/coconut_mango_trompe_l_oeil.webp",
    "ترومب لوي جوز هند باشون": "images/vitrine/coconut_passion_fruit_trompe_l_oeil.webp",
    "ترومب لوي رافيلو": "images/vitrine/giant_raffaello_trompe_l_oeil.webp",
    "ترومب لوي كوب قهوة": "images/vitrine/coffee_cup_trompe_l_oeil.webp",
    "ترومب لوي حجر نرد": "images/vitrine/dice_trompe_l_oeil.webp",
    "ترومب لوي فول سوداني": "images/vitrine/peanut_trompe_l_oeil.webp",
    "ترومب لوي كرواسون": "images/vitrine/croissant_trompe_l_oeil.webp",
    // Tiramisu Cups (11)
    "تيراميسو علب أوريو": "images/vitrine/oreo_tiramisu.webp",
    "تيراميسو علب جلاكسي": "images/vitrine/classic_tiramisu_cup.webp",
    "تيراميسو علب نوتيلا": "images/vitrine/nutella_tiramisu.webp",
    "تيراميسو علب فريرو روشيه": "images/vitrine/ferrero_rocher_tiramisu_cup.webp",
    "تيراميسو علب لوتس": "images/vitrine/lotus_tiramisu.webp",
    "تيراميسو علب كلاسيك": "images/vitrine/classic_tiramisu_cup.webp",
    "تيراميسو علب سنيكرز": "images/vitrine/snickers_tiramisu_cup.webp",
    "تيراميسو علب كيندر": "images/vitrine/classic_tiramisu_cup.webp",
    "تيراميسو علب بلوبيري": "images/vitrine/blueberry_tiramisu_cup.webp",
    "تيراميسو علب تروبيكل": "images/vitrine/passion_fruit_tiramisu_cup.webp",
    "تيراميسو علب فراولة": "images/vitrine/strawberry_tiramisu_cup.webp"
  };

  const FAMILIES = [
    { id: "san_sebastian", title: "سان سيباستيان", prefix: "سان سيباستيان ", shelf: "top", shelfLabel: "الرف العلوي", hero: "images/vitrine/san_sebastian.webp", match: (n) => n.startsWith("سان سيباستيان") },
    { id: "cheesecake", title: "تشيز كيك", prefix: "تشيز كيك ", shelf: "top", shelfLabel: "الرف العلوي", hero: "images/vitrine/strawberry_cheesecake.webp", match: (n) => n.startsWith("تشيز كيك") },
    { id: "honey_cake", title: "هاني كيك", prefix: "", shelf: "top", shelfLabel: "الرف العلوي", hero: "images/vitrine/honey_cake.webp", match: (n) => n === "هاني كيك" },
    { id: "red_velvet", title: "ريد فيلفيت", prefix: "", shelf: "top", shelfLabel: "الرف العلوي", hero: "images/vitrine/red_velvet.webp", match: (n) => n === "ريد فيلفيت" },
    { id: "matilda_cake", title: "ماتيلدا كيك", prefix: "", shelf: "top", shelfLabel: "الرف العلوي", hero: "images/vitrine/matilda_cake.webp", match: (n) => n === "ماتيلدا كيك" },
    { id: "trompe_loeil", title: "ترومب لوي", prefix: "ترومب لوي ", shelf: "bottom", shelfLabel: "الرف السفلي", hero: "images/vitrine/mango_trompe_l_oeil.webp", match: (n) => n.startsWith("ترومب لوي") },
    { id: "molten_cake", title: "مولتن كيك", prefix: "", shelf: "bottom", shelfLabel: "الرف السفلي", hero: "images/vitrine/molten_cake.webp", match: (n) => n === "مولتن كيك" },
    { id: "mega_stick", title: "ميجا ستيك", prefix: "", shelf: "bottom", shelfLabel: "الرف السفلي", hero: "images/vitrine/mega_stick.webp", match: (n) => n === "ميجا ستيك" },
    { id: "tiramisu_cups", title: "تيراميسو علب", prefix: "تيراميسو علب ", shelf: "bottom", shelfLabel: "الرف السفلي", hero: "images/vitrine/classic_tiramisu_cup.webp", match: (n) => n.startsWith("تيراميسو علب") }
  ];

  function shortLabel(name, family) {
    if (family.prefix && name.startsWith(family.prefix)) return name.slice(family.prefix.length).trim();
    return name;
  }

  function formatVariantBadge(family, count) {
    if (count === 1) return "قطعة واحدة";
    if (family.id === "trompe_loeil") return `${count} شكل`;
    if (count >= 3 && count <= 10) return `${count} نكهات`;
    return `${count} نكهة`;
  }

  const state = {
    items: [],
    groups: [],
    activeGroup: null,
    activeItemIndex: 0
  };

  const els = {
    topShelfRail: document.getElementById("topShelfRail"),
    bottomShelfRail: document.getElementById("bottomShelfRail"),
    sectionsRail: document.getElementById("sectionsRail"),
    dialog: document.getElementById("productDialog"),
    cardCloseBtn: document.getElementById("cardCloseBtn"),
    cardCategory: document.getElementById("cardCategory"),
    cardShelf: document.getElementById("cardShelf"),
    cardStageViewport: document.getElementById("cardStageViewport"),
    cardStageInner: document.getElementById("cardStageInner"),
    cardStageSheen: document.getElementById("cardStageSheen"),
    cardImage: document.getElementById("cardImage"),
    cardName: document.getElementById("cardName"),
    cardPrice: document.getElementById("cardPrice"),
    cardVariantsSection: document.getElementById("cardVariantsSection"),
    cardVariantsTitle: document.getElementById("cardVariantsTitle"),
    cardVariantsCount: document.getElementById("cardVariantsCount"),
    cardVariantsRail: document.getElementById("cardVariantsRail"),
    cardIngredients: document.getElementById("cardIngredients"),
    cardCalories: document.getElementById("cardCalories"),
    cardWhatsappBtn: document.getElementById("cardWhatsappBtn"),
    waNotice: document.getElementById("waNotice")
  };

  function applyPhotoToImg(imgEl, src, altText) {
    imgEl.src = src;
    imgEl.alt = altText;
  }

  function attachTilt(btn, visual) {
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    btn.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      const r = btn.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      visual.style.setProperty("--ry", `${(x * 14).toFixed(2)}deg`);
      visual.style.setProperty("--rx", `${(-y * 10).toFixed(2)}deg`);
    });
    btn.addEventListener("pointerleave", () => {
      visual.style.setProperty("--ry", "0deg");
      visual.style.setProperty("--rx", "0deg");
    });
  }

  function renderVitrine() {
    els.topShelfRail.innerHTML = "";
    els.bottomShelfRail.innerHTML = "";
    els.sectionsRail.innerHTML = "";

    state.groups.forEach((group) => {
      // Pure real photography slot on shelf (NO text stickers over food!)
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "dessert-slot" + (group.id === "tiramisu_cups" ? " is-cup" : "");
      btn.dataset.familyId = group.id;
      btn.setAttribute("aria-label", `${group.title} — ${formatVariantBadge(group, group.items.length)}`);

      const visual = document.createElement("div");
      visual.className = "dessert-visual";

      const img = document.createElement("img");
      img.className = "dessert-photo";
      img.loading = "eager";
      applyPhotoToImg(img, group.hero, group.title);
      visual.appendChild(img);

      const glow = document.createElement("div");
      glow.className = "slot-glow";

      btn.append(visual, glow);
      attachTilt(btn, visual);
      btn.addEventListener("click", () => openGroupCard(group, 0));

      if (group.shelf === "top") els.topShelfRail.appendChild(btn);
      else els.bottomShelfRail.appendChild(btn);

      // Fixed 9-section bottom pill
      const pill = document.createElement("button");
      pill.type = "button";
      pill.className = "section-pill";
      pill.dataset.familyId = group.id;

      const label = document.createElement("span");
      label.textContent = group.title;
      pill.appendChild(label);

      if (group.items.length > 1) {
        const cnt = document.createElement("span");
        cnt.className = "sec-count";
        cnt.textContent = String(group.items.length);
        pill.appendChild(cnt);
      }

      pill.addEventListener("click", () => {
        btn.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
        openGroupCard(group, 0);
      });
      els.sectionsRail.appendChild(pill);
    });
  }

  function highlightActiveFamily(familyId) {
    document.querySelectorAll(".dessert-slot").forEach((el) => {
      el.classList.toggle("is-active", el.dataset.familyId === familyId);
    });
    document.querySelectorAll(".section-pill").forEach((el) => {
      const act = el.dataset.familyId === familyId;
      el.classList.toggle("is-active", act);
      if (act) el.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
    });
  }

  function buildWhatsappMessage(item) {
    return `مرحبًا كافيه عماد أفندي، حابب أطلب / أستفسر عن: ${item.name} (${item.price} ج.م) من تلاجة الديزرت.`;
  }

  function renderActiveVariant(animate) {
    const group = state.activeGroup;
    const item = group && group.items[state.activeItemIndex];
    if (!group || !item) return;

    els.waNotice.hidden = true;
    els.cardCategory.textContent = group.title;
    els.cardShelf.textContent = group.shelfLabel;
    els.cardName.textContent = item.name;
    els.cardPrice.textContent = `${item.price} ج.م`;

    const photoSrc = item.image || group.hero;
    applyPhotoToImg(els.cardImage, photoSrc, item.name);

    if (animate) {
      els.cardImage.classList.remove("is-swapping");
      void els.cardImage.offsetWidth;
      els.cardImage.classList.add("is-swapping");
    }

    // Also update the real shelf photo live when customer picks a different flavor!
    const slotImg = document.querySelector(`.dessert-slot[data-family-id="${group.id}"] .dessert-photo`);
    if (slotImg && photoSrc) {
      applyPhotoToImg(slotImg, photoSrc, item.name);
    }

    els.cardIngredients.textContent =
      item.ingredients && String(item.ingredients).trim() !== "" ? String(item.ingredients).trim() : "— بانتظار البيانات";

    if (item.calories !== undefined && item.calories !== null && String(item.calories).trim() !== "") {
      const cal = String(item.calories).trim();
      els.cardCalories.textContent = /سعر/.test(cal) ? cal : `${cal} سعرة`;
    } else {
      els.cardCalories.textContent = "— بانتظار البيانات";
    }

    els.cardVariantsRail.querySelectorAll(".variant-chip").forEach((chip, idx) => {
      const active = idx === state.activeItemIndex;
      chip.classList.toggle("is-active", active);
      chip.setAttribute("aria-selected", String(active));
      if (active && animate) chip.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
    });
  }

  function openGroupCard(group, initialIndex) {
    state.activeGroup = group;
    state.activeItemIndex = initialIndex || 0;
    highlightActiveFamily(group.id);
    resetCardTilt();

    const hasVariants = group.items.length > 1;
    els.cardVariantsSection.hidden = !hasVariants;
    els.cardVariantsRail.innerHTML = "";

    if (hasVariants) {
      els.cardVariantsTitle.textContent = group.id === "trompe_loeil" ? "اختر الشكل" : "اختر الطعم";
      els.cardVariantsCount.textContent = formatVariantBadge(group, group.items.length);

      group.items.forEach((item, idx) => {
        const chip = document.createElement("button");
        chip.type = "button";
        chip.className = "variant-chip";
        chip.setAttribute("role", "option");

        const n = document.createElement("span");
        n.className = "variant-chip-name";
        n.textContent = item.shortLabel;

        const p = document.createElement("span");
        p.className = "variant-chip-price";
        p.textContent = `${item.price} ج.م`;

        chip.append(n, p);
        chip.addEventListener("click", () => {
          if (state.activeItemIndex === idx) return;
          state.activeItemIndex = idx;
          renderActiveVariant(true);
        });
        els.cardVariantsRail.appendChild(chip);
      });
    }

    renderActiveVariant(false);

    if (typeof els.dialog.showModal === "function") {
      if (!els.dialog.open) els.dialog.showModal();
    } else {
      els.dialog.setAttribute("open", "open");
    }

    if (hasVariants) {
      const activeChip = els.cardVariantsRail.querySelector(".variant-chip.is-active");
      if (activeChip) requestAnimationFrame(() => activeChip.scrollIntoView({ inline: "center", block: "nearest", behavior: "auto" }));
    }
  }

  function closeCard() {
    if (typeof els.dialog.close === "function" && els.dialog.open) els.dialog.close();
    else els.dialog.removeAttribute("open");
    highlightActiveFamily(null);
    state.activeGroup = null;
  }

  els.cardCloseBtn.addEventListener("click", closeCard);
  els.dialog.addEventListener("click", (e) => { if (e.target === els.dialog) closeCard(); });
  els.dialog.addEventListener("close", () => { highlightActiveFamily(null); state.activeGroup = null; });

  els.cardWhatsappBtn.addEventListener("click", () => {
    const group = state.activeGroup;
    const item = group && group.items[state.activeItemIndex];
    if (!item) return;

    const message = buildWhatsappMessage(item);
    const cleanNum = CAFE_WHATSAPP_NUMBER.replace(/[^\d]/g, "");
    if (cleanNum) {
      window.open(`https://wa.me/${cleanNum}?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
      els.waNotice.hidden = true;
    } else {
      els.waNotice.innerHTML = "";
      const b = document.createElement("strong");
      b.textContent = "رقم واتساب الكافيه بانتظار تأكيد علي — ";
      const t = document.createElement("span");
      t.textContent = `الرسالة جاهزة: «${message}»`;
      els.waNotice.append(b, t);
      els.waNotice.hidden = false;
    }
  });

  /* Interactive 3D-Tilt on Large Product Photo Stage */
  let drag = { active: false, x: 0, y: 0 };
  function resetCardTilt() {
    els.cardStageInner.style.setProperty("--drag-rx", "0deg");
    els.cardStageInner.style.setProperty("--drag-ry", "0deg");
    els.cardStageSheen.style.setProperty("--sx", "50%");
    els.cardStageSheen.style.setProperty("--sy", "30%");
  }

  els.cardStageViewport.addEventListener("pointerdown", (e) => {
    drag = { active: true, x: e.clientX, y: e.clientY };
    els.cardStageViewport.classList.add("is-dragging");
    els.cardStageViewport.setPointerCapture(e.pointerId);
  });

  els.cardStageViewport.addEventListener("pointermove", (e) => {
    if (!drag.active) return;
    const ry = Math.max(-18, Math.min(18, (e.clientX - drag.x) * 0.22));
    const rx = Math.max(-12, Math.min(12, -(e.clientY - drag.y) * 0.16));
    els.cardStageInner.style.setProperty("--drag-ry", `${ry.toFixed(1)}deg`);
    els.cardStageInner.style.setProperty("--drag-rx", `${rx.toFixed(1)}deg`);
    els.cardStageSheen.style.setProperty("--sx", `${(50 + ry * 1.4).toFixed(1)}%`);
    els.cardStageSheen.style.setProperty("--sy", `${(35 - rx * 1.6).toFixed(1)}%`);
  });

  function endDrag() {
    if (!drag.active) return;
    drag.active = false;
    els.cardStageViewport.classList.remove("is-dragging");
    resetCardTilt();
  }
  els.cardStageViewport.addEventListener("pointerup", endDrag);
  els.cardStageViewport.addEventListener("pointercancel", endDrag);

  /* Load data.json (with byte-identical fallback for file://) */
  function hydrate(raw) {
    const list = Array.isArray(raw && raw.items) ? raw.items : [];
    const grouped = new Map(FAMILIES.map((f) => [f.id, []]));

    state.items = list.map((entry, idx) => {
      const family = FAMILIES.find((f) => f.match(entry.name));
      if (!family) { console.error("Unclassified:", entry.name); return null; }
      const obj = {
        index: idx,
        name: entry.name,
        shortLabel: shortLabel(entry.name, family),
        price: entry.price,
        familyId: family.id,
        shelf: family.shelf,
        image: entry.image || ITEM_IMAGE_MAP[entry.name] || family.hero,
        ingredients: entry.ingredients || "",
        calories: entry.calories ?? null
      };
      grouped.get(family.id).push(obj);
      return obj;
    }).filter(Boolean);

    state.groups = FAMILIES.map((f) => ({ ...f, items: grouped.get(f.id) })).filter((g) => g.items.length > 0);
    renderVitrine();
  }

  async function init() {
    try {
      const res = await fetch("data.json", { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      hydrate(await res.json());
    } catch (_e) {
      if (window.DESSERT_FRIDGE_DATA) hydrate(window.DESSERT_FRIDGE_DATA);
    }
  }
  init();
})();

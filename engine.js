/**
 * Kiln & Crumb — Pure Domain Engine (ES2022 Module)
 * Shared between browser UI (app.js) and automated Node unit tests (tests/engine.test.mjs).
 */

export const STORAGE_KEY = "kiln_and_crumb_state_v1";
export const SCHEMA_VERSION = 1;
export const MAX_LOAVES_PER_ORDER = 6;
export const SLOT_CAPACITY_DEFAULT = 24;

export const CATEGORIES = Object.freeze([
  { id: "all", label: "All Bakes" },
  { id: "country_loaves", label: "Country Loaves" },
  { id: "viennoiserie", label: "Viennoiserie" },
  { id: "focaccia", label: "Focaccia & Savoury" },
  { id: "seasonal_rye", label: "Seasonal Ryes" },
]);

export const DECKS = Object.freeze(["Deck A · Hearth", "Deck B · Steam", "Deck C · Pastry"]);

export const OVEN_STAGES = Object.freeze([
  { id: "scheduled", label: "Scheduled", tone: "neutral" },
  { id: "mixing", label: "Mixing", tone: "neutral" },
  { id: "bulk_ferment", label: "Bulk Ferment", tone: "amber" },
  { id: "proofing", label: "Cold Proofing", tone: "amber" },
  { id: "baking", label: "In Deck Oven", tone: "amber" },
  { id: "cooling", label: "Cooling", tone: "sage" },
  { id: "ready", label: "Ready for Pickup", tone: "sage" },
  { id: "sold_out", label: "Sold Out", tone: "plum" },
]);

export const PICKUP_SLOTS = Object.freeze([
  { id: "0830", label: "08:30 – 10:00", startHour: 8, startMin: 30, endHour: 10, endMin: 0, capacity: 24 },
  { id: "1000", label: "10:00 – 12:00", startHour: 10, startMin: 0, endHour: 12, endMin: 0, capacity: 28 },
  { id: "1200", label: "12:00 – 14:00", startHour: 12, startMin: 0, endHour: 14, endMin: 0, capacity: 24 },
  { id: "1400", label: "14:00 – 16:30", startHour: 14, startMin: 0, endHour: 16, endMin: 30, capacity: 20 },
]);

export const BAKE_DATES = Object.freeze([
  "2026-12-29",
  "2026-12-30",
  "2026-12-31",
  "2027-01-01",
  "2027-01-02",
]);

export function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function formatDateParts(isoDate) {
  const [y, m, d] = String(isoDate).split("-").map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  const weekdayShort = new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: "UTC" }).format(dt);
  const weekdayLong = new Intl.DateTimeFormat("en-US", { weekday: "long", timeZone: "UTC" }).format(dt);
  const monthShort = new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" }).format(dt);
  return {
    iso: isoDate,
    weekdayShort,
    weekdayLong,
    dayNum: String(d || 1).padStart(2, "0"),
    monthShort,
    label: `${weekdayShort}, ${monthShort} ${d || 1}`,
  };
}

export function formatCurrency(amount) {
  const num = Number(amount) || 0;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: num % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(num);
}

export function formatWeight(grams) {
  const g = Math.max(0, Math.round(Number(grams) || 0));
  if (g >= 1000) {
    return `${(g / 1000).toFixed(g % 100 === 0 ? 1 : 2)} kg`;
  }
  return `${g} g`;
}

export function getStageMeta(stageId) {
  return OVEN_STAGES.find((s) => s.id === stageId) || OVEN_STAGES[0];
}

export function getCategoryLabel(catId) {
  return CATEGORIES.find((c) => c.id === catId)?.label || catId;
}

export function getSlotMeta(slotId) {
  return PICKUP_SLOTS.find((s) => s.id === slotId) || PICKUP_SLOTS[0];
}

export function createSeedState() {
  return {
    schemaVersion: SCHEMA_VERSION,
    bakeryName: "Kiln & Crumb",
    neighborhood: "Millstone Row",
    updatedAt: "2026-12-29T06:00:00Z",
    drops: [
      {
        id: "drop-country-tue",
        name: "Millstone Country Boule",
        category: "country_loaves",
        date: "2026-12-29",
        readyTime: "08:30",
        cutoffTime: "06:30",
        deck: "Deck A · Hearth",
        price: 11,
        capacity: 30,
        unitWeightG: 920,
        hydrationPct: 80,
        levainPct: 20,
        saltPct: 2.2,
        fermentHours: 36,
        levainAge: "9 yr rye mother",
        flourBlend: "70% Stone-milled T65 · 20% Red Fife · 10% Whole Rye",
        allergens: ["Wheat", "Rye"],
        tastingNotes: "Blistered chestnut crust, lactic creaminess, custardy open crumb built to slice for days.",
        reheatGuide: "Mist lightly with water and crisp in a 200°C oven for 6 minutes; cool 10 minutes before slicing.",
        ovenStage: "ready",
        sliceable: true,
        featured: true,
      },
      {
        id: "drop-cardamom-tue",
        name: "Brown Butter Cardamom Knot",
        category: "viennoiserie",
        date: "2026-12-29",
        readyTime: "08:30",
        cutoffTime: "06:00",
        deck: "Deck C · Pastry",
        price: 6.5,
        capacity: 24,
        unitWeightG: 135,
        hydrationPct: 58,
        levainPct: 18,
        saltPct: 1.8,
        fermentHours: 48,
        levainAge: "4 yr stiff pasta madre",
        flourBlend: "85% High-protein T55 · 15% Emmer",
        allergens: ["Wheat", "Dairy", "Eggs"],
        tastingNotes: "Cultured Normandy-style butter laminate wound with freshly cracked green cardamom pods and demerara.",
        reheatGuide: "Enjoy at room temperature within 6 hours or warm gently at 165°C for 4 minutes.",
        ovenStage: "cooling",
        sliceable: false,
        featured: false,
      },
      {
        id: "drop-focaccia-tue",
        name: "Charred Leek & Rosemary Slab",
        category: "focaccia",
        date: "2026-12-29",
        readyTime: "10:00",
        cutoffTime: "07:30",
        deck: "Deck B · Steam",
        price: 9.5,
        capacity: 18,
        unitWeightG: 620,
        hydrationPct: 86,
        levainPct: 16,
        saltPct: 2.5,
        fermentHours: 42,
        levainAge: "9 yr rye mother",
        flourBlend: "80% Tipo 00 · 20% Stone-milled Semolina",
        allergens: ["Wheat"],
        tastingNotes: "Crisp olive-oil fried underside, blistered top dimples, sweet winter leeks, flaky sea salt.",
        reheatGuide: "Toast cut-side down in a dry cast-iron skillet for 3 minutes to restore shattering crust.",
        ovenStage: "baking",
        sliceable: true,
        featured: false,
      },
      {
        id: "drop-sesame-tue",
        name: "Toasted Black Sesame Batard",
        category: "country_loaves",
        date: "2026-12-29",
        readyTime: "11:00",
        cutoffTime: "08:00",
        deck: "Deck A · Hearth",
        price: 12,
        capacity: 12,
        unitWeightG: 880,
        hydrationPct: 78,
        levainPct: 20,
        saltPct: 2.1,
        fermentHours: 38,
        levainAge: "9 yr rye mother",
        flourBlend: "75% Bread Flour · 25% Khorasan",
        allergens: ["Wheat", "Sesame"],
        tastingNotes: "Nutty golden interior marbled with warm toasted white and black sesame seeds and honeyed crust.",
        reheatGuide: "Brilliant sliced thick and toasted dry for morning salted butter.",
        ovenStage: "sold_out",
        sliceable: true,
        featured: false,
      },
      {
        id: "drop-rye-tue",
        name: "Seeded Baltic Dark Rye",
        category: "seasonal_rye",
        date: "2026-12-29",
        readyTime: "12:00",
        cutoffTime: "09:00",
        deck: "Deck B · Steam",
        price: 11.5,
        capacity: 16,
        unitWeightG: 980,
        hydrationPct: 84,
        levainPct: 28,
        saltPct: 2.3,
        fermentHours: 40,
        levainAge: "9 yr rye mother",
        flourBlend: "60% Whole Dark Rye · 40% First Clear Wheat",
        allergens: ["Wheat", "Rye", "Sesame"],
        tastingNotes: "Aromatic flax, sunflower, and caraway soak with malt depth; improves for 24 hours after baking.",
        reheatGuide: "Store wrapped in linen and slice thin with smoked fish, sharp cheddar, or cultured butter.",
        ovenStage: "proofing",
        sliceable: true,
        featured: false,
      },
      {
        id: "drop-spelt-wed",
        name: "Porridge Oat & Honey Spelt",
        category: "country_loaves",
        date: "2026-12-30",
        readyTime: "08:30",
        cutoffTime: "06:30",
        deck: "Deck A · Hearth",
        price: 12,
        capacity: 26,
        unitWeightG: 910,
        hydrationPct: 82,
        levainPct: 20,
        saltPct: 2.0,
        fermentHours: 36,
        levainAge: "9 yr rye mother",
        flourBlend: "65% T65 · 25% Whole Spelt · 10% Rolled Oat Porridge",
        allergens: ["Wheat", "Oats"],
        tastingNotes: "Silky moist crumb folded with toasted oat porridge and wildflower honey.",
        reheatGuide: "Slice once fully cool; freezes cleanly in airtight parchment bundles.",
        ovenStage: "bulk_ferment",
        sliceable: true,
        featured: true,
      },
      {
        id: "drop-kouign-wed",
        name: "Buckwheat Kouign-Amann",
        category: "viennoiserie",
        date: "2026-12-30",
        readyTime: "09:00",
        cutoffTime: "06:00",
        deck: "Deck C · Pastry",
        price: 7,
        capacity: 20,
        unitWeightG: 140,
        hydrationPct: 56,
        levainPct: 16,
        saltPct: 2.0,
        fermentHours: 48,
        levainAge: "4 yr stiff pasta madre",
        flourBlend: "85% T55 · 15% Toasted Buckwheat",
        allergens: ["Wheat", "Dairy"],
        tastingNotes: "Shattering caramelized sugar shell around deeply nutty laminated buckwheat layers.",
        reheatGuide: "Best served warm the morning of baking; do not refrigerate.",
        ovenStage: "mixing",
        sliceable: false,
        featured: false,
      },
      {
        id: "drop-olive-wed",
        name: "Castelvetrano & Lemon Focaccia",
        category: "focaccia",
        date: "2026-12-30",
        readyTime: "10:30",
        cutoffTime: "08:00",
        deck: "Deck B · Steam",
        price: 10,
        capacity: 20,
        unitWeightG: 640,
        hydrationPct: 88,
        levainPct: 15,
        saltPct: 2.4,
        fermentHours: 44,
        levainAge: "9 yr rye mother",
        flourBlend: "100% High-extraction Italian Tipo 0",
        allergens: ["Wheat"],
        tastingNotes: "Bright preserved lemon peel, crushed green olives, cold-pressed early-harvest olive oil.",
        reheatGuide: "Warm at 190°C for 5 minutes before tearing beside soups or aperitivo plates.",
        ovenStage: "scheduled",
        sliceable: true,
        featured: false,
      },
      {
        id: "drop-einkorn-thu",
        name: "Heritage Einkorn Tin Loaf",
        category: "seasonal_rye",
        date: "2026-12-31",
        readyTime: "08:30",
        cutoffTime: "06:30",
        deck: "Deck A · Hearth",
        price: 13,
        capacity: 22,
        unitWeightG: 860,
        hydrationPct: 76,
        levainPct: 22,
        saltPct: 2.1,
        fermentHours: 30,
        levainAge: "9 yr rye mother",
        flourBlend: "50% Fresh-milled Einkorn · 50% Red Fife",
        allergens: ["Wheat"],
        tastingNotes: "Golden butterscotch aroma, tender sliceable tin shape tailored for holiday morning toast.",
        reheatGuide: "Keeps exceptionally soft for 4 days in a beeswax wrap or linen sack.",
        ovenStage: "scheduled",
        sliceable: true,
        featured: true,
      },
      {
        id: "drop-fig-thu",
        name: "Black Mission Fig & Walnut Miche",
        category: "country_loaves",
        date: "2026-12-31",
        readyTime: "10:00",
        cutoffTime: "07:00",
        deck: "Deck A · Hearth",
        price: 14,
        capacity: 14,
        unitWeightG: 1050,
        hydrationPct: 81,
        levainPct: 20,
        saltPct: 2.2,
        fermentHours: 38,
        levainAge: "9 yr rye mother",
        flourBlend: "65% T65 · 25% Whole Wheat · 10% Dark Rye",
        allergens: ["Wheat", "Rye", "Tree Nuts"],
        tastingNotes: "New Year's Eve table centerpiece packed with jammy dried figs and roasted Oregon walnuts.",
        reheatGuide: "Pair with triple-cream brie, aged comté, or salted mascarpone.",
        ovenStage: "scheduled",
        sliceable: true,
        featured: false,
      },
      {
        id: "drop-croissant-fri",
        name: "Cultured Levain Croissant",
        category: "viennoiserie",
        date: "2027-01-01",
        readyTime: "09:00",
        cutoffTime: "06:30",
        deck: "Deck C · Pastry",
        price: 6,
        capacity: 32,
        unitWeightG: 110,
        hydrationPct: 54,
        levainPct: 14,
        saltPct: 1.9,
        fermentHours: 60,
        levainAge: "4 yr stiff pasta madre",
        flourBlend: "100% French T45 Gruau",
        allergens: ["Wheat", "Dairy", "Eggs"],
        tastingNotes: "27 crisp honeycomb layers fermented slowly over three mornings for clean dairy sweetness.",
        reheatGuide: "Re-crisp in a warm oven for 3 minutes before serving.",
        ovenStage: "scheduled",
        sliceable: false,
        featured: true,
      },
      {
        id: "drop-potato-fri",
        name: "Roasted Potato & Garlic Slab",
        category: "focaccia",
        date: "2027-01-01",
        readyTime: "11:00",
        cutoffTime: "08:00",
        deck: "Deck B · Steam",
        price: 10.5,
        capacity: 20,
        unitWeightG: 680,
        hydrationPct: 87,
        levainPct: 16,
        saltPct: 2.3,
        fermentHours: 40,
        levainAge: "9 yr rye mother",
        flourBlend: "80% Tipo 00 · 20% Stone-milled Durum",
        allergens: ["Wheat"],
        tastingNotes: "Whipped Yukons folded straight into the dough, crowned with confit garlic cloves and thyme.",
        reheatGuide: "Slice horizontally for warm winter sandwiches or crisp under the broiler.",
        ovenStage: "scheduled",
        sliceable: true,
        featured: false,
      },
      {
        id: "drop-weekend-sat",
        name: "Saturday Hearth Table Bundle",
        category: "country_loaves",
        date: "2027-01-02",
        readyTime: "08:30",
        cutoffTime: "06:30",
        deck: "Deck A · Hearth",
        price: 22,
        capacity: 18,
        unitWeightG: 1540,
        hydrationPct: 81,
        levainPct: 20,
        saltPct: 2.2,
        fermentHours: 36,
        levainAge: "9 yr rye mother",
        flourBlend: "Country Boule + Rosemary Focaccia paired batch",
        allergens: ["Wheat", "Rye"],
        tastingNotes: "One full Millstone Country Boule plus a half-slab Rosemary Focaccia timed for one pickup run.",
        reheatGuide: "Focaccia shines day-of; boule keeps fresh through Tuesday morning.",
        ovenStage: "scheduled",
        sliceable: true,
        featured: true,
      },
      {
        id: "drop-rye-sat",
        name: "Apple Cider & Caraway Rye",
        category: "seasonal_rye",
        date: "2027-01-02",
        readyTime: "10:00",
        cutoffTime: "07:30",
        deck: "Deck B · Steam",
        price: 12.5,
        capacity: 16,
        unitWeightG: 960,
        hydrationPct: 83,
        levainPct: 26,
        saltPct: 2.2,
        fermentHours: 42,
        levainAge: "9 yr rye mother",
        flourBlend: "55% Whole Rye · 45% Hard Red Wheat",
        allergens: ["Wheat", "Rye"],
        tastingNotes: "Subtle orchard acidity with cracked fennel, toasted caraway, and glossy rye glaze.",
        reheatGuide: "Let rest overnight after bake for clean wafer-thin slicing.",
        ovenStage: "scheduled",
        sliceable: true,
        featured: false,
      },
    ],
    reservations: [
      {
        id: "res-101",
        code: "KC-401",
        dropId: "drop-country-tue",
        date: "2026-12-29",
        slotId: "0830",
        customerName: "Mira Desai",
        contactEmail: "mira.desai@example.com",
        qty: 2,
        sliced: true,
        note: "Paper bag only, picking up after yoga.",
        unitPrice: 11,
        status: "reserved",
        createdAt: "2026-12-28T14:20:00Z",
      },
      {
        id: "res-102",
        code: "KC-402",
        dropId: "drop-country-tue",
        date: "2026-12-29",
        slotId: "1000",
        customerName: "Tomasz Novak",
        contactEmail: "tomasz.novak@example.com",
        qty: 1,
        sliced: false,
        note: "Whole loaf please.",
        unitPrice: 11,
        status: "picked_up",
        createdAt: "2026-12-28T15:05:00Z",
      },
      {
        id: "res-103",
        code: "KC-403",
        dropId: "drop-sesame-tue",
        date: "2026-12-29",
        slotId: "1200",
        customerName: "Hannah Okafor",
        contactEmail: "hannah.okafor@example.com",
        qty: 6,
        sliced: false,
        note: "Studio brunch table.",
        unitPrice: 12,
        status: "reserved",
        createdAt: "2026-12-28T16:10:00Z",
      },
      {
        id: "res-104",
        code: "KC-404",
        dropId: "drop-sesame-tue",
        date: "2026-12-29",
        slotId: "1200",
        customerName: "David Chen",
        contactEmail: "david.chen@example.com",
        qty: 6,
        sliced: true,
        note: "Thick cafe slices.",
        unitPrice: 12,
        status: "reserved",
        createdAt: "2026-12-28T17:15:00Z",
      },
      {
        id: "res-105",
        code: "KC-405",
        dropId: "drop-cardamom-tue",
        date: "2026-12-29",
        slotId: "0830",
        customerName: "Nadia Al-Mansoor",
        contactEmail: "nadia@example.com",
        qty: 4,
        sliced: false,
        note: "Boxed separately.",
        unitPrice: 6.5,
        status: "reserved",
        createdAt: "2026-12-28T18:00:00Z",
      },
      {
        id: "res-106",
        code: "KC-406",
        dropId: "drop-focaccia-tue",
        date: "2026-12-29",
        slotId: "1000",
        customerName: "Samira Patel",
        contactEmail: "samira@example.com",
        qty: 2,
        sliced: false,
        note: "Extra crisp corner piece if possible.",
        unitPrice: 9.5,
        status: "reserved",
        createdAt: "2026-12-28T18:45:00Z",
      },
    ],
    waitlist: [
      {
        id: "wl-201",
        dropId: "drop-sesame-tue",
        date: "2026-12-29",
        customerName: "Elena Rossi",
        contactEmail: "elena.rossi@example.com",
        qty: 1,
        preferredSlotId: "1200",
        status: "waiting",
        createdAt: "2026-12-28T19:00:00Z",
      },
      {
        id: "wl-202",
        dropId: "drop-sesame-tue",
        date: "2026-12-29",
        customerName: "Owen Brooks",
        contactEmail: "owen.brooks@example.com",
        qty: 2,
        preferredSlotId: "1400",
        status: "waiting",
        createdAt: "2026-12-28T19:30:00Z",
      },
    ],
  };
}

export function activeReservedQty(state, dropId) {
  return (state.reservations || [])
    .filter((r) => r.dropId === dropId && (r.status === "reserved" || r.status === "picked_up"))
    .reduce((sum, r) => sum + (Number(r.qty) || 0), 0);
}

export function remainingForDrop(state, dropId) {
  const drop = (state.drops || []).find((d) => d.id === dropId);
  if (!drop) return 0;
  return Math.max(0, (Number(drop.capacity) || 0) - activeReservedQty(state, dropId));
}

export function slotUsage(state, date, slotId) {
  const meta = getSlotMeta(slotId);
  const used = (state.reservations || [])
    .filter(
      (r) =>
        r.date === date &&
        r.slotId === slotId &&
        (r.status === "reserved" || r.status === "picked_up")
    )
    .reduce((sum, r) => sum + (Number(r.qty) || 0), 0);
  const cap = meta.capacity || SLOT_CAPACITY_DEFAULT;
  return { used, capacity: cap, remaining: Math.max(0, cap - used) };
}

export function effectiveOvenStage(state, drop) {
  const rem = remainingForDrop(state, drop.id);
  if (rem === 0) return "sold_out";
  if (drop.ovenStage === "sold_out" && rem > 0) return "ready";
  return drop.ovenStage || "scheduled";
}

function generatePickupCode(state) {
  const used = new Set((state.reservations || []).map((r) => r.code));
  for (let n = 407; n < 9999; n += 1) {
    const candidate = `KC-${n}`;
    if (!used.has(candidate)) return candidate;
  }
  return `KC-${Date.now().toString().slice(-5)}`;
}

function cloneState(state) {
  return JSON.parse(JSON.stringify(state));
}

export function isValidEmail(email) {
  const s = String(email || "").trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s);
}

export function createReservation(state, input) {
  const drop = (state.drops || []).find((d) => d.id === input.dropId);
  if (!drop) return { ok: false, error: "Selected batch drop was not found." };

  const name = String(input.customerName || "").trim();
  const email = String(input.contactEmail || "").trim();
  const qty = Math.floor(Number(input.qty) || 0);
  const slotId = String(input.slotId || PICKUP_SLOTS[0].id);

  if (name.length < 2) return { ok: false, error: "Enter a pickup name (at least 2 characters)." };
  if (!isValidEmail(email)) return { ok: false, error: "Enter a valid email address for your pickup pass." };
  if (qty < 1 || qty > MAX_LOAVES_PER_ORDER) {
    return { ok: false, error: `Quantity must be between 1 and ${MAX_LOAVES_PER_ORDER} loaves per pass.` };
  }

  const remaining = remainingForDrop(state, drop.id);
  if (qty > remaining) {
    return {
      ok: false,
      error: remaining === 0 ? "This batch is sold out. Join the waitlist below." : `Only ${remaining} left in this oven batch.`,
    };
  }

  const slot = slotUsage(state, drop.date, slotId);
  if (qty > slot.remaining) {
    return { ok: false, error: `Pickup window only has ${slot.remaining} loaves of counter space remaining.` };
  }

  const next = cloneState(state);
  const reservation = {
    id: `res-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    code: generatePickupCode(next),
    dropId: drop.id,
    date: drop.date,
    slotId,
    customerName: name,
    contactEmail: email,
    qty,
    sliced: Boolean(input.sliced && drop.sliceable),
    note: String(input.note || "").trim().slice(0, 180),
    unitPrice: drop.price,
    status: "reserved",
    createdAt: new Date().toISOString(),
  };
  next.reservations.unshift(reservation);
  const nextDrop = next.drops.find((d) => d.id === drop.id);
  if (nextDrop && remainingForDrop(next, drop.id) === 0) {
    nextDrop.ovenStage = "sold_out";
  }
  next.updatedAt = new Date().toISOString();
  return { ok: true, state: next, reservation };
}

export function updateReservationStatus(state, reservationId, newStatus) {
  if (!["reserved", "picked_up", "cancelled", "released"].includes(newStatus)) {
    return { ok: false, error: "Invalid reservation status." };
  }
  const idx = (state.reservations || []).findIndex((r) => r.id === reservationId);
  if (idx === -1) return { ok: false, error: "Reservation not found." };

  const next = cloneState(state);
  const target = next.reservations[idx];
  const prevStatus = target.status;

  if (newStatus === "reserved" && (prevStatus === "cancelled" || prevStatus === "released")) {
    const rem = remainingForDrop(next, target.dropId);
    if (target.qty > rem) {
      return { ok: false, error: `Cannot restore pass — only ${rem} loaves remain in this batch.` };
    }
  }

  target.status = newStatus;
  target.updatedAt = new Date().toISOString();
  const drop = next.drops.find((d) => d.id === target.dropId);
  if (drop) {
    const rem = remainingForDrop(next, drop.id);
    if (rem === 0) drop.ovenStage = "sold_out";
    else if (drop.ovenStage === "sold_out" && rem > 0) drop.ovenStage = "ready";
  }
  next.updatedAt = new Date().toISOString();
  return { ok: true, state: next, previousStatus: prevStatus, reservation: target };
}

export function joinWaitlist(state, input) {
  const drop = (state.drops || []).find((d) => d.id === input.dropId);
  if (!drop) return { ok: false, error: "Batch drop not found." };
  const name = String(input.customerName || "").trim();
  const email = String(input.contactEmail || "").trim();
  const qty = Math.floor(Number(input.qty) || 0);
  if (name.length < 2) return { ok: false, error: "Enter your name for the waitlist." };
  if (!isValidEmail(email)) return { ok: false, error: "Enter a valid email address." };
  if (qty < 1 || qty > 4) return { ok: false, error: "Waitlist requests are limited to 1–4 loaves." };

  const next = cloneState(state);
  const entry = {
    id: `wl-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    dropId: drop.id,
    date: drop.date,
    customerName: name,
    contactEmail: email,
    qty,
    preferredSlotId: String(input.preferredSlotId || PICKUP_SLOTS[0].id),
    status: "waiting",
    createdAt: new Date().toISOString(),
  };
  next.waitlist.unshift(entry);
  next.updatedAt = new Date().toISOString();
  return { ok: true, state: next, entry };
}

export function promoteWaitlistEntry(state, waitlistId) {
  const entry = (state.waitlist || []).find((w) => w.id === waitlistId);
  if (!entry || entry.status !== "waiting") return { ok: false, error: "Waitlist entry is no longer waiting." };
  const rem = remainingForDrop(state, entry.dropId);
  if (entry.qty > rem) {
    return { ok: false, error: `Expand batch capacity by at least ${entry.qty - rem} loaf(ves) before promoting.` };
  }
  const slot = slotUsage(state, entry.date, entry.preferredSlotId);
  const slotId = entry.qty <= slot.remaining
    ? entry.preferredSlotId
    : (PICKUP_SLOTS.find((s) => slotUsage(state, entry.date, s.id).remaining >= entry.qty)?.id || entry.preferredSlotId);

  const res = createReservation(state, {
    dropId: entry.dropId,
    customerName: entry.customerName,
    contactEmail: entry.contactEmail,
    qty: entry.qty,
    slotId,
    sliced: false,
    note: "Promoted from waitlist",
  });
  if (!res.ok) return res;
  const wl = res.state.waitlist.find((w) => w.id === waitlistId);
  if (wl) {
    wl.status = "promoted";
    wl.promotedCode = res.reservation.code;
  }
  return { ok: true, state: res.state, reservation: res.reservation };
}

export function upsertDrop(state, input) {
  const name = String(input.name || "").trim();
  const capacity = Math.floor(Number(input.capacity) || 0);
  const price = Number(input.price);
  const unitWeightG = Math.floor(Number(input.unitWeightG) || 0);
  const hydrationPct = Number(input.hydrationPct);
  const levainPct = Number(input.levainPct);
  const saltPct = Number(input.saltPct);
  const fermentHours = Math.floor(Number(input.fermentHours) || 0);

  if (name.length < 3) return { ok: false, error: "Loaf name must be at least 3 characters." };
  if (capacity < 1 || capacity > 240) return { ok: false, error: "Batch capacity must be between 1 and 240." };
  if (!Number.isFinite(price) || price <= 0 || price > 250) return { ok: false, error: "Price must be between $0.01 and $250." };
  if (unitWeightG < 50 || unitWeightG > 5000) return { ok: false, error: "Dough weight must be between 50g and 5000g." };
  if (!Number.isFinite(hydrationPct) || hydrationPct < 40 || hydrationPct > 110) return { ok: false, error: "Hydration must be 40%–110%." };
  if (!Number.isFinite(levainPct) || levainPct < 0 || levainPct > 50) return { ok: false, error: "Levain % must be 0%–50%." };
  if (!Number.isFinite(saltPct) || saltPct < 0 || saltPct > 5) return { ok: false, error: "Salt % must be 0%–5%." };

  const next = cloneState(state);
  const existingIdx = input.id ? next.drops.findIndex((d) => d.id === input.id) : -1;
  if (existingIdx !== -1) {
    const reserved = activeReservedQty(next, input.id);
    if (capacity < reserved) {
      return { ok: false, error: `Cannot reduce capacity below ${reserved} already-reserved loaves.` };
    }
    const existing = next.drops[existingIdx];
    next.drops[existingIdx] = {
      ...existing,
      name,
      category: input.category || existing.category,
      date: input.date || existing.date,
      readyTime: input.readyTime || existing.readyTime,
      cutoffTime: input.cutoffTime || existing.cutoffTime,
      deck: input.deck || existing.deck,
      price,
      capacity,
      unitWeightG,
      hydrationPct,
      levainPct,
      saltPct,
      fermentHours: Math.max(4, fermentHours || existing.fermentHours),
      flourBlend: String(input.flourBlend || existing.flourBlend).trim(),
      tastingNotes: String(input.tastingNotes || existing.tastingNotes).trim(),
      allergens: Array.isArray(input.allergens)
        ? input.allergens
        : String(input.allergens || "").split(",").map((s) => s.trim()).filter(Boolean),
      sliceable: input.sliceable !== undefined ? Boolean(input.sliceable) : existing.sliceable,
    };
    const rem = remainingForDrop(next, input.id);
    if (rem === 0) next.drops[existingIdx].ovenStage = "sold_out";
    else if (next.drops[existingIdx].ovenStage === "sold_out") next.drops[existingIdx].ovenStage = "ready";
    next.updatedAt = new Date().toISOString();
    return { ok: true, state: next, drop: next.drops[existingIdx] };
  }

  const drop = {
    id: `drop-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    name,
    category: input.category || "country_loaves",
    date: input.date || BAKE_DATES[0],
    readyTime: input.readyTime || "09:00",
    cutoffTime: input.cutoffTime || "06:30",
    deck: input.deck || DECKS[0],
    price,
    capacity,
    unitWeightG,
    hydrationPct,
    levainPct,
    saltPct,
    fermentHours: Math.max(4, fermentHours || 36),
    levainAge: String(input.levainAge || "9 yr rye mother").trim(),
    flourBlend: String(input.flourBlend || "Stone-milled T65 wheat blend").trim(),
    allergens: Array.isArray(input.allergens)
      ? input.allergens
      : String(input.allergens || "Wheat").split(",").map((s) => s.trim()).filter(Boolean),
    tastingNotes: String(input.tastingNotes || "Slow-fermented small-batch hearth loaf.").trim(),
    reheatGuide: String(input.reheatGuide || "Refresh in a 200°C oven for 5 minutes and cool slightly.").trim(),
    ovenStage: "scheduled",
    sliceable: input.sliceable !== false,
    featured: false,
  };
  next.drops.push(drop);
  next.updatedAt = new Date().toISOString();
  return { ok: true, state: next, drop };
}

export function deleteDrop(state, dropId) {
  const active = activeReservedQty(state, dropId);
  if (active > 0) {
    return { ok: false, error: `Cannot remove batch with ${active} active reservation(s). Release them first.` };
  }
  const next = cloneState(state);
  next.drops = next.drops.filter((d) => d.id !== dropId);
  next.waitlist = next.waitlist.filter((w) => w.dropId !== dropId);
  next.updatedAt = new Date().toISOString();
  return { ok: true, state: next };
}

export function adjustDropCapacity(state, dropId, delta) {
  const drop = (state.drops || []).find((d) => d.id === dropId);
  if (!drop) return { ok: false, error: "Batch drop not found." };
  const reserved = activeReservedQty(state, dropId);
  const targetCap = Math.max(reserved, Math.min(240, drop.capacity + delta));
  if (targetCap === drop.capacity) {
    return { ok: false, error: delta < 0 ? `Locked at ${reserved} reserved loaves.` : "Maximum batch capacity reached." };
  }
  const next = cloneState(state);
  const d = next.drops.find((item) => item.id === dropId);
  d.capacity = targetCap;
  const rem = remainingForDrop(next, dropId);
  if (rem === 0) d.ovenStage = "sold_out";
  else if (d.ovenStage === "sold_out" && rem > 0) d.ovenStage = "ready";
  next.updatedAt = new Date().toISOString();
  return { ok: true, state: next, drop: d };
}

export function advanceOvenStage(state, dropId, step = 1) {
  const next = cloneState(state);
  const drop = next.drops.find((d) => d.id === dropId);
  if (!drop) return { ok: false, error: "Batch drop not found." };
  const progStages = OVEN_STAGES.filter((s) => s.id !== "sold_out").map((s) => s.id);
  const currentIdx = Math.max(0, progStages.indexOf(drop.ovenStage === "sold_out" ? "ready" : drop.ovenStage));
  const nextIdx = Math.max(0, Math.min(progStages.length - 1, currentIdx + step));
  drop.ovenStage = progStages[nextIdx];
  next.updatedAt = new Date().toISOString();
  return { ok: true, state: next, drop };
}

export function computeBakersFormula(drop) {
  const totalDoughG = Math.max(0, Math.round((Number(drop.capacity) || 0) * (Number(drop.unitWeightG) || 0)));
  const hydrationPct = Number(drop.hydrationPct) || 0;
  const levainPct = Number(drop.levainPct) || 0;
  const saltPct = Number(drop.saltPct) || 0;
  const totalPct = 100 + hydrationPct + levainPct + saltPct;
  const flourG = totalPct > 0 ? Math.round((totalDoughG * 100) / totalPct) : 0;
  const waterG = Math.round((flourG * hydrationPct) / 100);
  const levainG = Math.round((flourG * levainPct) / 100);
  const saltG = Math.max(0, totalDoughG - flourG - waterG - levainG);
  return {
    totalDoughG,
    flourG,
    waterG,
    levainG,
    saltG,
    totalPct: Number(totalPct.toFixed(1)),
  };
}

export function computeDailyProduction(state, date) {
  const drops = (state.drops || []).filter((d) => d.date === date);
  let totalLoaves = 0;
  let reservedLoaves = 0;
  let pickedUpLoaves = 0;
  let estimatedRevenue = 0;
  let totalDoughG = 0;
  let totalFlourG = 0;
  let totalWaterG = 0;
  let totalLevainG = 0;
  let totalSaltG = 0;
  const deckLoad = {};
  const breakdown = [];

  for (const drop of drops) {
    const reserved = activeReservedQty(state, drop.id);
    const picked = (state.reservations || [])
      .filter((r) => r.dropId === drop.id && r.status === "picked_up")
      .reduce((s, r) => s + (Number(r.qty) || 0), 0);
    const formula = computeBakersFormula(drop);
    totalLoaves += drop.capacity;
    reservedLoaves += reserved;
    pickedUpLoaves += picked;
    estimatedRevenue += reserved * drop.price;
    totalDoughG += formula.totalDoughG;
    totalFlourG += formula.flourG;
    totalWaterG += formula.waterG;
    totalLevainG += formula.levainG;
    totalSaltG += formula.saltG;
    deckLoad[drop.deck] = (deckLoad[drop.deck] || 0) + drop.capacity;
    breakdown.push({
      dropId: drop.id,
      name: drop.name,
      deck: drop.deck,
      capacity: drop.capacity,
      reserved,
      remaining: Math.max(0, drop.capacity - reserved),
      ...formula,
      hydrationPct: drop.hydrationPct,
      levainPct: drop.levainPct,
      saltPct: drop.saltPct,
    });
  }

  const totalWaitlistLoaves = (state.waitlist || [])
    .filter((w) => w.date === date && w.status === "waiting")
    .reduce((s, w) => s + (Number(w.qty) || 0), 0);

  return {
    date,
    dropCount: drops.length,
    totalLoaves,
    reservedLoaves,
    remainingLoaves: Math.max(0, totalLoaves - reservedLoaves),
    pickedUpLoaves,
    reservedPct: totalLoaves > 0 ? Math.round((reservedLoaves / totalLoaves) * 100) : 0,
    estimatedRevenue,
    totalWaitlistLoaves,
    totalDoughG,
    totalFlourG,
    totalWaterG,
    totalLevainG,
    totalSaltG,
    deckLoad,
    breakdown,
  };
}

function escapeIcs(text) {
  return String(text || "")
    .replaceAll("\\", "\\\\")
    .replaceAll(";", "\\;")
    .replaceAll(",", "\\,")
    .replaceAll("\n", "\\n");
}

export function generateIcsCalendar(reservation, drop) {
  const slot = getSlotMeta(reservation.slotId);
  const compactDate = String(drop.date).replaceAll("-", "");
  const pad = (n) => String(n).padStart(2, "0");
  const dtStart = `${compactDate}T${pad(slot.startHour)}${pad(slot.startMin)}00`;
  const dtEnd = `${compactDate}T${pad(slot.endHour)}${pad(slot.endMin)}00`;
  const nowStamp = new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Kiln and Crumb//Batch Drop Calendar//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${reservation.code}@kilnandcrumb.local`,
    `DTSTAMP:${nowStamp}`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `SUMMARY:${escapeIcs(`Bakery Pickup ${reservation.code} — ${drop.name}`)}`,
    `DESCRIPTION:${escapeIcs(`${reservation.qty}x ${drop.name} (${reservation.sliced ? "Sliced" : "Whole"}). Total due at counter: ${formatCurrency(reservation.qty * reservation.unitPrice)}.`)}`,
    "LOCATION:Kiln & Crumb — Millstone Row Counter",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n") + "\r\n";
}

function csvSafeCell(value) {
  const s = String(value ?? "");
  const neutralized = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${neutralized.replaceAll('"', '""')}"`;
}

export function exportProductionCsv(production) {
  const header = [
    "Date", "Batch Name", "Deck", "Capacity", "Reserved", "Remaining",
    "Total Dough (g)", "Flour (g)", "Water (g)", "Levain (g)", "Salt (g)", "Hydration (%)",
  ];
  const rows = production.breakdown.map((row) => [
    production.date,
    row.name,
    row.deck,
    row.capacity,
    row.reserved,
    row.remaining,
    row.totalDoughG,
    row.flourG,
    row.waterG,
    row.levainG,
    row.saltG,
    row.hydrationPct,
  ]);
  rows.push([
    production.date,
    "TOTAL",
    "All Decks",
    production.totalLoaves,
    production.reservedLoaves,
    production.remainingLoaves,
    production.totalDoughG,
    production.totalFlourG,
    production.totalWaterG,
    production.totalLevainG,
    production.totalSaltG,
    "",
  ]);
  return [header, ...rows].map((r) => r.map(csvSafeCell).join(",")).join("\n") + "\n";
}

export function exportScheduleJson(state, date) {
  return JSON.stringify(
    {
      bakery: state.bakeryName,
      date,
      exportedAt: new Date().toISOString(),
      production: computeDailyProduction(state, date),
      drops: (state.drops || []).filter((d) => d.date === date),
      reservations: (state.reservations || []).filter((r) => r.date === date),
      waitlist: (state.waitlist || []).filter((w) => w.date === date),
    },
    null,
    2
  );
}

export function encodeViewHash(viewState) {
  const params = new URLSearchParams();
  if (viewState.tab) params.set("view", viewState.tab);
  if (viewState.date) params.set("date", viewState.date);
  if (viewState.category && viewState.category !== "all") params.set("cat", viewState.category);
  return `#${params.toString()}`;
}

export function decodeViewHash(hash) {
  const raw = String(hash || "").replace(/^#/, "");
  const params = new URLSearchParams(raw);
  const tab = params.get("view");
  const date = params.get("date");
  const category = params.get("cat");
  return {
    tab: ["calendar", "passes", "studio"].includes(tab) ? tab : "calendar",
    date: BAKE_DATES.includes(date) ? date : BAKE_DATES[0],
    category: CATEGORIES.some((c) => c.id === category) ? category : "all",
  };
}

export function loadState(storage) {
  try {
    const raw = storage?.getItem(STORAGE_KEY);
    if (!raw) return createSeedState();
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      parsed.schemaVersion === SCHEMA_VERSION &&
      Array.isArray(parsed.drops) &&
      Array.isArray(parsed.reservations) &&
      Array.isArray(parsed.waitlist)
    ) {
      return parsed;
    }
    return createSeedState();
  } catch {
    return createSeedState();
  }
}

export function saveState(storage, state) {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

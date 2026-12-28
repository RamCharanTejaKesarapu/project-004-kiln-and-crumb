import assert from "node:assert/strict";
import test from "node:test";
import {
  BAKE_DATES,
  activeReservedQty,
  adjustDropCapacity,
  advanceOvenStage,
  computeBakersFormula,
  computeDailyProduction,
  createReservation,
  createSeedState,
  decodeViewHash,
  deleteDrop,
  encodeViewHash,
  exportProductionCsv,
  generateIcsCalendar,
  joinWaitlist,
  loadState,
  promoteWaitlistEntry,
  remainingForDrop,
  saveState,
  slotUsage,
  updateReservationStatus,
  upsertDrop,
} from "../engine.js";

test("seed state exposes realistic remaining inventory and sold-out batch", () => {
  const state = createSeedState();
  assert.equal(state.drops.length, 14);
  assert.equal(remainingForDrop(state, "drop-country-tue"), 27);
  assert.equal(activeReservedQty(state, "drop-sesame-tue"), 12);
  assert.equal(remainingForDrop(state, "drop-sesame-tue"), 0);
});

test("createReservation validates fields, caps inventory, and assigns unique code", () => {
  const state = createSeedState();
  const badEmail = createReservation(state, {
    dropId: "drop-country-tue",
    customerName: "Ari",
    contactEmail: "not-an-email",
    qty: 1,
    slotId: "0830",
  });
  assert.equal(badEmail.ok, false);

  const soldOut = createReservation(state, {
    dropId: "drop-sesame-tue",
    customerName: "Ari",
    contactEmail: "ari@example.com",
    qty: 1,
    slotId: "1000",
  });
  assert.equal(soldOut.ok, false);

  const ok = createReservation(state, {
    dropId: "drop-country-tue",
    customerName: "Ari K",
    contactEmail: "ari@example.com",
    qty: 2,
    slotId: "1400",
    sliced: true,
    note: "Corner loaf",
  });
  assert.equal(ok.ok, true);
  assert.match(ok.reservation.code, /^KC-\d+$/);
  assert.equal(remainingForDrop(ok.state, "drop-country-tue"), 25);
  assert.equal(slotUsage(ok.state, "2026-12-29", "1400").used, 2);
});

test("cancel and restore reservation updates inventory safely", () => {
  const state = createSeedState();
  const cancelled = updateReservationStatus(state, "res-103", "cancelled");
  assert.equal(cancelled.ok, true);
  assert.equal(remainingForDrop(cancelled.state, "drop-sesame-tue"), 6);
  const restored = updateReservationStatus(cancelled.state, "res-103", "reserved");
  assert.equal(restored.ok, true);
  assert.equal(remainingForDrop(restored.state, "drop-sesame-tue"), 0);
});

test("waitlist join and baker promotion after capacity expansion", () => {
  const state = createSeedState();
  const wl = joinWaitlist(state, {
    dropId: "drop-sesame-tue",
    customerName: "Maya Lin",
    contactEmail: "maya@example.com",
    qty: 1,
    preferredSlotId: "1400",
  });
  assert.equal(wl.ok, true);

  const blocked = promoteWaitlistEntry(wl.state, wl.entry.id);
  assert.equal(blocked.ok, false);

  const expanded = adjustDropCapacity(wl.state, "drop-sesame-tue", 5);
  assert.equal(expanded.ok, true);
  assert.equal(remainingForDrop(expanded.state, "drop-sesame-tue"), 5);

  const promoted = promoteWaitlistEntry(expanded.state, wl.entry.id);
  assert.equal(promoted.ok, true);
  assert.equal(remainingForDrop(promoted.state, "drop-sesame-tue"), 4);
  const entryAfter = promoted.state.waitlist.find((w) => w.id === wl.entry.id);
  assert.equal(entryAfter.status, "promoted");
});

test("baker CRUD, capacity floor protection, and oven stage progression", () => {
  const state = createSeedState();
  const delBlocked = deleteDrop(state, "drop-country-tue");
  assert.equal(delBlocked.ok, false);

  const created = upsertDrop(state, {
    name: "Smoked Malt Baguette",
    category: "country_loaves",
    date: BAKE_DATES[1],
    price: 7.5,
    capacity: 20,
    unitWeightG: 360,
    hydrationPct: 76,
    levainPct: 18,
    saltPct: 2.1,
    fermentHours: 24,
  });
  assert.equal(created.ok, true);

  const advanced = advanceOvenStage(created.state, created.drop.id, 2);
  assert.equal(advanced.ok, true);
  assert.equal(advanced.drop.ovenStage, "bulk_ferment");

  const deleted = deleteDrop(advanced.state, created.drop.id);
  assert.equal(deleted.ok, true);
});

test("bakers percentage scaling sums exactly to total dough weight", () => {
  const state = createSeedState();
  const country = state.drops.find((d) => d.id === "drop-country-tue");
  const formula = computeBakersFormula(country);
  assert.equal(formula.flourG + formula.waterG + formula.levainG + formula.saltG, formula.totalDoughG);
  assert.equal(formula.totalDoughG, 30 * 920);

  const prod = computeDailyProduction(state, "2026-12-29");
  assert.equal(prod.dropCount, 5);
  assert.equal(prod.totalLoaves, 100);
  assert.ok(prod.totalFlourG > 0 && prod.totalWaterG > 0);
});

test("ICS calendar invite and formula-safe CSV export", () => {
  const state = createSeedState();
  const res = state.reservations[0];
  const drop = state.drops.find((d) => d.id === res.dropId);
  const ics = generateIcsCalendar(res, drop);
  assert.match(ics, /BEGIN:VCALENDAR/);
  assert.match(ics, /KC-401/);
  assert.match(ics, /END:VCALENDAR/);

  const mutated = upsertDrop(state, {
    id: drop.id,
    name: "=SUM(A1:A2)",
    price: drop.price,
    capacity: drop.capacity,
    unitWeightG: drop.unitWeightG,
    hydrationPct: drop.hydrationPct,
    levainPct: drop.levainPct,
    saltPct: drop.saltPct,
  });
  const csv = exportProductionCsv(computeDailyProduction(mutated.state, "2026-12-29"));
  assert.match(csv, /"'=SUM\(A1:A2\)"/);
});

test("hash routing and localStorage persistence recover cleanly from corruption", () => {
  const hash = encodeViewHash({ tab: "studio", date: "2026-12-30", category: "focaccia" });
  const parsed = decodeViewHash(hash);
  assert.deepEqual(parsed, { tab: "studio", date: "2026-12-30", category: "focaccia" });

  const mem = new Map();
  const storage = {
    getItem: (k) => mem.get(k) ?? null,
    setItem: (k, v) => mem.set(k, v),
  };
  const s = createSeedState();
  saveState(storage, s);
  assert.equal(loadState(storage).drops.length, 14);
  storage.setItem("kiln_and_crumb_state_v1", "{corrupt json");
  assert.equal(loadState(storage).drops.length, 14);
});

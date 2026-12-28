/**
 * Kiln & Crumb — Interactive UI Controller (ES2022, Zero Dependencies, CSP-Strict)
 */
import {
  BAKE_DATES,
  CATEGORIES,
  DECKS,
  MAX_LOAVES_PER_ORDER,
  PICKUP_SLOTS,
  STORAGE_KEY,
  activeReservedQty,
  adjustDropCapacity,
  advanceOvenStage,
  computeBakersFormula,
  computeDailyProduction,
  createReservation,
  createSeedState,
  decodeViewHash,
  deleteDrop,
  effectiveOvenStage,
  encodeViewHash,
  escapeHtml,
  exportProductionCsv,
  exportScheduleJson,
  formatCurrency,
  formatDateParts,
  formatWeight,
  generateIcsCalendar,
  getCategoryLabel,
  getSlotMeta,
  getStageMeta,
  joinWaitlist,
  loadState,
  promoteWaitlistEntry,
  remainingForDrop,
  saveState,
  slotUsage,
  updateReservationStatus,
  upsertDrop,
} from "./engine.js";

const mainEl = document.getElementById("main-content");
const overlayRoot = document.getElementById("overlay-root");
const toastRoot = document.getElementById("toast-root");
const passesCountEl = document.getElementById("passes-count");

const initialHash = decodeViewHash(window.location.hash);

let state = loadState(window.localStorage);
let ui = {
  tab: initialHash.tab,
  selectedDate: initialHash.date,
  category: initialHash.category,
  search: "",
  availableOnly: false,
  studioSubtab: "board",
  manifestSlot: "all",
  manifestSearch: "",
  overlay: null, // { type: 'notes'|'reserve'|'waitlist'|'pass'|'drop_form'|'shortcuts'|'reset'|'delete_confirm', ... }
  selectedSlotId: PICKUP_SLOTS[0].id,
  reserveQty: 1,
  formError: "",
  lastConfirmedResId: null,
};

let toastTimer = null;
let lastUndoAction = null;

function persist(nextState) {
  state = nextState;
  saveState(window.localStorage, state);
}

function syncHash() {
  const nextHash = encodeViewHash({
    tab: ui.tab,
    date: ui.selectedDate,
    category: ui.category,
  });
  if (window.location.hash !== nextHash) {
    window.history.replaceState(null, "", nextHash);
  }
}

function showToast(message, undoFn = null, undoLabel = "Undo") {
  clearTimeout(toastTimer);
  lastUndoAction = undoFn;
  toastRoot.innerHTML = `
    <div class="toast" role="status">
      <span>${escapeHtml(message)}</span>
      ${undoFn ? `<button type="button" class="toast-undo" data-action="toast-undo">${escapeHtml(undoLabel)}</button>` : ""}
    </div>
  `;
  toastTimer = setTimeout(() => {
    toastRoot.innerHTML = "";
    lastUndoAction = null;
  }, 5500);
}

function downloadFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 500);
}

function renderPill(stageId) {
  const meta = getStageMeta(stageId);
  return `<span class="pill pill-${escapeHtml(meta.tone)}">${escapeHtml(meta.label)}</span>`;
}

function renderFormulaBarSvg(formula, label) {
  const total = Math.max(1, formula.totalDoughG || formula.flourG + formula.waterG + formula.levainG + formula.saltG);
  const wFlour = (formula.flourG / total) * 100;
  const wWater = (formula.waterG / total) * 100;
  const wLevain = (formula.levainG / total) * 100;
  const wSalt = Math.max(1.2, 100 - wFlour - wWater - wLevain);
  const xWater = wFlour;
  const xLevain = xWater + wWater;
  const xSalt = Math.min(98.8, xLevain + wLevain);
  return `
    <svg viewBox="0 0 100 10" width="100%" height="26" preserveAspectRatio="none" role="img" aria-label="${escapeHtml(label)}" style="display:block;border-radius:3px;overflow:hidden;border:1px solid #D8CCB8;">
      <rect x="0" y="0" width="${wFlour.toFixed(2)}" height="10" fill="#8C6239"/>
      <rect x="${xWater.toFixed(2)}" y="0" width="${wWater.toFixed(2)}" height="10" fill="#4E6D6A"/>
      <rect x="${xLevain.toFixed(2)}" y="0" width="${wLevain.toFixed(2)}" height="10" fill="#B68542"/>
      <rect x="${xSalt.toFixed(2)}" y="0" width="${wSalt.toFixed(2)}" height="10" fill="#3B312A"/>
    </svg>
  `;
}

function updateHeaderNav() {
  const activePasses = state.reservations.filter((r) => r.status === "reserved").length;
  passesCountEl.textContent = String(activePasses);
  document.querySelectorAll(".nav-tab").forEach((btn) => {
    const isActive = btn.dataset.nav === ui.tab;
    btn.classList.toggle("is-active", isActive);
    if (isActive) btn.setAttribute("aria-current", "page");
    else btn.removeAttribute("aria-current");
  });
}

function renderCalendarView() {
  const dayParts = formatDateParts(ui.selectedDate);
  const dayProd = computeDailyProduction(state, ui.selectedDate);
  const dropsForDay = state.drops.filter((d) => d.date === ui.selectedDate);
  const query = ui.search.trim().toLowerCase();

  const visibleDrops = dropsForDay.filter((drop) => {
    if (ui.category !== "all" && drop.category !== ui.category) return false;
    if (ui.availableOnly && remainingForDrop(state, drop.id) === 0) return false;
    if (query) {
      const hay = `${drop.name} ${drop.flourBlend} ${drop.tastingNotes} ${drop.deck}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });

  const nextReadyDrop = dropsForDay.find((d) => remainingForDrop(state, d.id) > 0) || dropsForDay[0];

  const dayRibbonHtml = BAKE_DATES.map((iso) => {
    const p = formatDateParts(iso);
    const prod = computeDailyProduction(state, iso);
    const active = iso === ui.selectedDate;
    return `
      <button type="button" class="day-btn ${active ? "is-active" : ""}" data-action="select-date" data-date="${iso}" aria-pressed="${active}">
        <div class="day-row">
          <span class="day-weekday">${escapeHtml(p.weekdayShort)}</span>
          <span class="day-weekday">${escapeHtml(p.monthShort)}</span>
        </div>
        <div class="day-num">${escapeHtml(p.dayNum)}</div>
        <div class="day-cap">${prod.remainingLoaves > 0 ? `${prod.remainingLoaves} loaves left` : "Waitlist only"}</div>
      </button>
    `;
  }).join("");

  const catChipsHtml = CATEGORIES.map((cat) => {
    const count = cat.id === "all"
      ? dropsForDay.length
      : dropsForDay.filter((d) => d.category === cat.id).length;
    const active = ui.category === cat.id;
    return `<button type="button" class="filter-chip ${active ? "is-active" : ""}" data-action="select-category" data-category="${cat.id}" aria-pressed="${active}">${escapeHtml(cat.label)} (${count})</button>`;
  }).join("");

  const cardsHtml = visibleDrops.length
    ? visibleDrops
        .map((drop) => {
          const rem = remainingForDrop(state, drop.id);
          const pctUsed = drop.capacity > 0 ? Math.min(100, Math.round(((drop.capacity - rem) / drop.capacity) * 100)) : 100;
          const stageId = effectiveOvenStage(state, drop);
          const isFull = rem === 0;
          const isLow = !isFull && rem <= Math.ceil(drop.capacity * 0.25);
          const waitCount = state.waitlist.filter((w) => w.dropId === drop.id && w.status === "waiting").length;
          return `
            <article class="drop-card ${isFull ? "is-sold-out" : ""}">
              <div class="drop-card-top">
                <span class="deck-tag">${escapeHtml(drop.deck)} · ${escapeHtml(drop.readyTime)}</span>
                ${renderPill(stageId)}
              </div>
              <p class="drop-category">${escapeHtml(getCategoryLabel(drop.category))}</p>
              <h3 class="drop-title">${escapeHtml(drop.name)}</h3>
              <p class="drop-notes">${escapeHtml(drop.tastingNotes)}</p>
              <div class="spec-row">
                <span>${drop.hydrationPct}% hydr</span>
                <span>${drop.fermentHours}h ferment</span>
                <span>${drop.unitWeightG}g</span>
                <span>Cutoff ${escapeHtml(drop.cutoffTime)}</span>
              </div>
              <div class="meter-head">
                <span>${isFull ? `Sold out${waitCount ? ` · ${waitCount} waiting` : ""}` : `${rem} of ${drop.capacity} remaining`}</span>
                <span>${pctUsed}% held</span>
              </div>
              <div class="meter-track" aria-hidden="true">
                <div class="meter-fill ${isFull ? "is-full" : isLow ? "is-low" : ""}" style="width:${pctUsed}%"></div>
              </div>
              <div class="drop-footer">
                <span class="price">${formatCurrency(drop.price)}</span>
                <div class="card-actions">
                  <button type="button" class="btn btn-outline btn-sm" data-action="open-notes" data-drop-id="${escapeHtml(drop.id)}">Bake Notes</button>
                  ${isFull
                    ? `<button type="button" class="btn btn-dark btn-sm" data-action="open-waitlist" data-drop-id="${escapeHtml(drop.id)}">Waitlist</button>`
                    : `<button type="button" class="btn btn-primary btn-sm" data-action="open-reserve" data-drop-id="${escapeHtml(drop.id)}">Reserve</button>`}
                </div>
              </div>
            </article>
          `;
        })
        .join("")
    : `
      <div class="empty-state" style="grid-column:1 / -1;">
        <h3>No batches match those filters</h3>
        <p>Clear your search query or switch bake days to explore available hearth releases.</p>
        <button type="button" class="btn btn-outline btn-sm" data-action="clear-filters">Clear filters</button>
      </div>
    `;

  return `
    <section class="hero-banner" aria-label="Featured bake day summary">
      <img src="./assets/visuals/hero-hearth.svg" alt="" class="hero-image" aria-hidden="true">
      <div class="hero-scrim" aria-hidden="true"></div>
      <div class="hero-content">
        <p class="hero-eyebrow">Small-Batch Hearth Drops · ${escapeHtml(dayParts.weekdayLong)}, ${escapeHtml(dayParts.monthShort)} ${escapeHtml(dayParts.dayNum)}</p>
        <h1 class="hero-title">Fresh loaves timed straight from the deck.</h1>
        <p class="hero-desc">Reserve exact bake windows before morning sellout — instant pickup passes, downloadable calendar reminders, and zero restaurant software bloat.</p>
        <div class="hero-actions">
          ${nextReadyDrop && remainingForDrop(state, nextReadyDrop.id) > 0
            ? `<button type="button" class="btn btn-primary" data-action="open-reserve" data-drop-id="${escapeHtml(nextReadyDrop.id)}">Hold ${escapeHtml(nextReadyDrop.name)}</button>`
            : `<button type="button" class="btn btn-primary" data-action="select-date" data-date="${BAKE_DATES[1]}">Browse Tomorrow's Oven</button>`}
          <button type="button" class="btn btn-ghost-inverse" data-action="goto-tab" data-tab="studio">Open Baker Studio</button>
        </div>
      </div>
      <div class="hero-telemetry">
        <div>
          <div class="hero-stat-label">Remaining Today</div>
          <div class="hero-stat-value">${dayProd.remainingLoaves}</div>
        </div>
        <div>
          <div class="hero-stat-label">Oven Batches</div>
          <div class="hero-stat-value">${dayProd.dropCount}</div>
        </div>
        <div>
          <div class="hero-stat-label">Total Flour</div>
          <div class="hero-stat-value">${formatWeight(dayProd.totalFlourG)}</div>
        </div>
        <div>
          <div class="hero-stat-label">Waitlist Queue</div>
          <div class="hero-stat-value">${dayProd.totalWaitlistLoaves}</div>
        </div>
      </div>
    </section>

    <section aria-label="Bake day selector" class="day-ribbon">${dayRibbonHtml}</section>

    <section class="toolbar" aria-label="Filter batch drops">
      <div class="chip-group">${catChipsHtml}</div>
      <div class="search-controls">
        <input type="search" id="catalog-search" class="search-input" placeholder="Search loaves, grain, deck (/)" value="${escapeHtml(ui.search)}" aria-label="Search batch drops">
        <label class="toggle-label">
          <input type="checkbox" id="toggle-available" ${ui.availableOnly ? "checked" : ""}>
          <span>Available only</span>
        </label>
      </div>
    </section>

    <section class="drop-grid" aria-label="Batch drops for ${escapeHtml(dayParts.label)}">${cardsHtml}</section>

    <section class="provenance-band" aria-label="Bakery rhythm and grain standards">
      <div>
        <div class="prov-num">01 · STONE-MILLED GRAIN</div>
        <h3 class="prov-title">36–60 Hour Natural Fermentation</h3>
        <p class="prov-copy">Every country loaf, rye tin, and laminated knot is naturally leavened using our 9-year rye mother and 4-year stiff starter.</p>
      </div>
      <div>
        <div class="prov-num">02 · HONEST INVENTORY</div>
        <h3 class="prov-title">Live Deck-Oven Allocation</h3>
        <p class="prov-copy">Each pickup window enforces hard loaf caps so regulars never queue behind oversold orders and bakers scale dough exactly.</p>
      </div>
      <div>
        <div class="prov-num">03 · PAY AT THE COUNTER</div>
        <h3 class="prov-title">Zero Card Friction, Zero Trackers</h3>
        <p class="prov-copy">Save your pass locally, download an <code>.ics</code> calendar reminder, and settle cleanly when your loaf leaves the cooling rack.</p>
      </div>
    </section>
  `;
}

function renderPassesView() {
  const passes = state.reservations;
  const waitlist = state.waitlist.filter((w) => w.status === "waiting");

  const passesHtml = passes.length
    ? passes
        .map((res) => {
          const drop = state.drops.find((d) => d.id === res.dropId);
          const slot = getSlotMeta(res.slotId);
          const dp = formatDateParts(res.date);
          const badgeTone =
            res.status === "picked_up" ? "sage" : res.status === "cancelled" || res.status === "released" ? "plum" : "amber";
          const statusLabel =
            res.status === "picked_up" ? "Picked Up" : res.status === "released" ? "Released" : res.status === "cancelled" ? "Cancelled" : "Reserved";
          return `
            <article class="pass-card">
              <div class="pass-head">
                <div>
                  <div class="pass-code">${escapeHtml(res.code)}</div>
                  <div style="font-family:var(--font-serif);font-size:1.18rem;margin-top:2px;">${escapeHtml(drop ? drop.name : "Removed Batch")}</div>
                </div>
                <span class="pill pill-${badgeTone}">${statusLabel}</span>
              </div>
              <div class="pass-details">
                <div><span class="pass-label">Pickup Day</span>${escapeHtml(dp.label)}</div>
                <div><span class="pass-label">Window</span><span class="mono-num">${escapeHtml(slot.label)}</span></div>
                <div><span class="pass-label">Order</span>${res.qty}× · ${res.sliced ? "Sliced" : "Whole"}</div>
                <div><span class="pass-label">Due at Counter</span><span class="mono-num">${formatCurrency(res.qty * res.unitPrice)}</span></div>
                <div><span class="pass-label">Name</span>${escapeHtml(res.customerName)}</div>
                <div><span class="pass-label">Deck Status</span>${drop ? escapeHtml(getStageMeta(effectiveOvenStage(state, drop)).label) : "—"}</div>
              </div>
              ${res.note ? `<div style="font-size:0.82rem;color:var(--ink-secondary);background:var(--bg-canvas);padding:8px 10px;border-radius:3px;">Note: ${escapeHtml(res.note)}</div>` : ""}
              <div class="pass-actions">
                ${drop && res.status === "reserved"
                  ? `<button type="button" class="btn btn-outline btn-sm" data-action="download-ics" data-res-id="${escapeHtml(res.id)}">Add to Calendar (.ics)</button>`
                  : ""}
                <button type="button" class="btn btn-outline btn-sm" data-action="print-page">Print Pass</button>
                ${res.status === "reserved"
                  ? `<button type="button" class="btn btn-danger-outline btn-sm" data-action="cancel-res" data-res-id="${escapeHtml(res.id)}">Cancel Hold</button>`
                  : ""}
              </div>
            </article>
          `;
        })
        .join("")
    : `
      <div class="empty-state" style="grid-column:1 / -1;">
        <h3>No pickup passes yet</h3>
        <p>Reserve a batch drop from the calendar to receive your pickup code and calendar reminder.</p>
        <button type="button" class="btn btn-primary btn-sm" data-action="goto-tab" data-tab="calendar">Browse Batch Calendar</button>
      </div>
    `;

  const waitHtml = waitlist.length
    ? `
      <div style="margin-top:32px;">
        <p class="section-eyebrow">Sold-Out Alerts</p>
        <h2 class="section-title" style="font-size:1.35rem;margin-bottom:12px;">Waitlist Requests (${waitlist.length})</h2>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr><th>Batch</th><th>Day</th><th>Regular</th><th>Qty</th><th>Preferred Window</th></tr>
            </thead>
            <tbody>
              ${waitlist
                .map((w) => {
                  const d = state.drops.find((item) => item.id === w.dropId);
                  return `<tr>
                    <td>${escapeHtml(d ? d.name : "Batch")}</td>
                    <td class="mono-num">${escapeHtml(formatDateParts(w.date).label)}</td>
                    <td>${escapeHtml(w.customerName)}</td>
                    <td class="mono-num">${w.qty}</td>
                    <td class="mono-num">${escapeHtml(getSlotMeta(w.preferredSlotId).label)}</td>
                  </tr>`;
                })
                .join("")}
            </tbody>
          </table>
        </div>
      </div>
    `
    : "";

  return `
    <div class="section-head">
      <div>
        <p class="section-eyebrow">Counter Reservations</p>
        <h1 class="section-title">My Pickup Passes</h1>
      </div>
      <button type="button" class="btn btn-outline btn-sm" data-action="goto-tab" data-tab="calendar">+ Reserve Another Loaf</button>
    </div>
    <div class="passes-grid">${passesHtml}</div>
    ${waitHtml}
  `;
}

function renderStudioView() {
  const prod = computeDailyProduction(state, ui.selectedDate);
  const dayParts = formatDateParts(ui.selectedDate);
  const dayDrops = state.drops.filter((d) => d.date === ui.selectedDate);
  const dayReservations = state.reservations.filter((r) => r.date === ui.selectedDate);
  const dayWaitlist = state.waitlist.filter((w) => w.date === ui.selectedDate && w.status === "waiting");

  const dayPicker = BAKE_DATES.map((iso) => {
    const dp = formatDateParts(iso);
    return `<button type="button" class="filter-chip ${iso === ui.selectedDate ? "is-active" : ""}" data-action="select-date" data-date="${iso}">${escapeHtml(dp.weekdayShort)} ${escapeHtml(dp.dayNum)}</button>`;
  }).join("");

  let subContent = "";

  if (ui.studioSubtab === "board") {
    subContent = `
      <div class="section-head" style="margin-bottom:12px;">
        <p style="margin:0;color:var(--ink-secondary);font-size:0.88rem;">Manage deck loads, step oven fermentation stages forward, and expand capacity when waitlists grow.</p>
        <button type="button" class="btn btn-primary btn-sm" data-action="open-drop-form">+ New Batch Drop</button>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr><th>Batch</th><th>Deck &amp; Ready</th><th>Stage</th><th>Capacity</th><th>Inventory</th><th>Actions</th></tr>
          </thead>
          <tbody>
            ${dayDrops.length
              ? dayDrops
                  .map((drop) => {
                    const rem = remainingForDrop(state, drop.id);
                    const resv = activeReservedQty(state, drop.id);
                    const stageId = effectiveOvenStage(state, drop);
                    return `<tr>
                      <td>
                        <div style="font-family:var(--font-serif);font-size:1.05rem;font-weight:600;">${escapeHtml(drop.name)}</div>
                        <div style="font-size:0.76rem;color:var(--ink-muted);">${escapeHtml(getCategoryLabel(drop.category))} · ${formatCurrency(drop.price)}</div>
                      </td>
                      <td>
                        <div class="mono-num" style="font-size:0.8rem;">${escapeHtml(drop.deck)}</div>
                        <div class="mono-num" style="font-size:0.74rem;color:var(--ink-muted);">Ready ${escapeHtml(drop.readyTime)}</div>
                      </td>
                      <td>${renderPill(stageId)}</td>
                      <td>
                        <div class="row-actions">
                          <button type="button" class="btn btn-outline btn-sm" data-action="cap-delta" data-drop-id="${escapeHtml(drop.id)}" data-delta="-5" aria-label="Remove 5 capacity">−5</button>
                          <span class="mono-num" style="min-width:28px;text-align:center;">${drop.capacity}</span>
                          <button type="button" class="btn btn-outline btn-sm" data-action="cap-delta" data-drop-id="${escapeHtml(drop.id)}" data-delta="5" aria-label="Add 5 capacity">+5</button>
                        </div>
                      </td>
                      <td class="mono-num">${resv} held · ${rem} left</td>
                      <td>
                        <div class="row-actions">
                          <button type="button" class="btn btn-outline btn-sm" data-action="stage-step" data-drop-id="${escapeHtml(drop.id)}" data-step="-1" title="Previous stage" aria-label="Previous oven stage">←</button>
                          <button type="button" class="btn btn-dark btn-sm" data-action="stage-step" data-drop-id="${escapeHtml(drop.id)}" data-step="1" title="Advance stage">Advance</button>
                          <button type="button" class="btn btn-outline btn-sm" data-action="edit-drop" data-drop-id="${escapeHtml(drop.id)}">Edit</button>
                          <button type="button" class="btn btn-danger-outline btn-sm" data-action="confirm-delete-drop" data-drop-id="${escapeHtml(drop.id)}">Delete</button>
                        </div>
                      </td>
                    </tr>`;
                  })
                  .join("")
              : `<tr><td colspan="6" style="text-align:center;padding:32px;color:var(--ink-muted);">No batches scheduled on ${escapeHtml(dayParts.label)}. Add your first drop above.</td></tr>`}
          </tbody>
        </table>
      </div>
    `;
  } else if (ui.studioSubtab === "manifest") {
    const q = ui.manifestSearch.trim().toLowerCase();
    const rows = dayReservations.filter((r) => {
      if (ui.manifestSlot !== "all" && r.slotId !== ui.manifestSlot) return false;
      if (q && !`${r.code} ${r.customerName} ${r.contactEmail}`.toLowerCase().includes(q)) return false;
      return true;
    });
    const slotOpts = `<option value="all">All Windows</option>` + PICKUP_SLOTS.map((s) => `<option value="${s.id}" ${ui.manifestSlot === s.id ? "selected" : ""}>${escapeHtml(s.label)}</option>`).join("");
    subContent = `
      <div class="toolbar" style="margin-bottom:14px;">
        <div class="search-controls">
          <input type="search" id="manifest-search" class="search-input" placeholder="Find code or customer…" value="${escapeHtml(ui.manifestSearch)}" aria-label="Search pickup manifest">
          <select id="manifest-slot" class="search-input" style="width:180px;" aria-label="Filter by pickup window">${slotOpts}</select>
        </div>
        <button type="button" class="btn btn-outline btn-sm" data-action="print-page">Print Manifest</button>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr><th>Code</th><th>Customer</th><th>Batch</th><th>Window</th><th>Qty</th><th>Status</th><th>Check-In</th></tr>
          </thead>
          <tbody>
            ${rows.length
              ? rows
                  .map((r) => {
                    const drop = state.drops.find((d) => d.id === r.dropId);
                    const tone = r.status === "picked_up" ? "sage" : r.status === "cancelled" || r.status === "released" ? "plum" : "amber";
                    return `<tr>
                      <td class="mono-num"><strong>${escapeHtml(r.code)}</strong></td>
                      <td>
                        <div>${escapeHtml(r.customerName)}</div>
                        <div style="font-size:0.74rem;color:var(--ink-muted);">${escapeHtml(r.contactEmail)}</div>
                      </td>
                      <td>${escapeHtml(drop ? drop.name : "—")}${r.sliced ? " (sliced)" : ""}</td>
                      <td class="mono-num">${escapeHtml(getSlotMeta(r.slotId).label)}</td>
                      <td class="mono-num">${r.qty}</td>
                      <td><span class="pill pill-${tone}">${escapeHtml(r.status.replace("_", " "))}</span></td>
                      <td>
                        <div class="row-actions">
                          ${r.status === "reserved"
                            ? `<button type="button" class="btn btn-dark btn-sm" data-action="res-status" data-res-id="${escapeHtml(r.id)}" data-status="picked_up">Picked Up</button>
                               <button type="button" class="btn btn-outline btn-sm" data-action="res-status" data-res-id="${escapeHtml(r.id)}" data-status="released">Release</button>`
                            : `<button type="button" class="btn btn-outline btn-sm" data-action="res-status" data-res-id="${escapeHtml(r.id)}" data-status="reserved">Re-open</button>`}
                        </div>
                      </td>
                    </tr>`;
                  })
                  .join("")
              : `<tr><td colspan="7" style="text-align:center;padding:32px;color:var(--ink-muted);">No matching reservations for this pickup filter.</td></tr>`}
          </tbody>
        </table>
      </div>
    `;
  } else if (ui.studioSubtab === "scaling") {
    const totalsFormula = {
      totalDoughG: prod.totalDoughG,
      flourG: prod.totalFlourG,
      waterG: prod.totalWaterG,
      levainG: prod.totalLevainG,
      saltG: prod.totalSaltG,
    };
    subContent = `
      <div class="scaling-card">
        <div class="section-head" style="margin-bottom:12px;">
          <div>
            <p class="section-eyebrow">Automated Baker's Percentages</p>
            <h2 class="section-title" style="font-size:1.3rem;">Total Dough Mix — ${formatWeight(prod.totalDoughG)}</h2>
          </div>
          <div class="row-actions">
            <button type="button" class="btn btn-outline btn-sm" data-action="export-csv">Export CSV</button>
            <button type="button" class="btn btn-outline btn-sm" data-action="export-json">Export JSON</button>
            <button type="button" class="btn btn-dark btn-sm" data-action="print-page">Print Bake Sheet</button>
          </div>
        </div>
        ${renderFormulaBarSvg(totalsFormula, "Total flour, water, levain, and salt proportion bar")}
        <div class="scaling-legend">
          <span><i class="legend-dot" style="background:#8C6239"></i>Flour: <strong>${formatWeight(prod.totalFlourG)}</strong></span>
          <span><i class="legend-dot" style="background:#4E6D6A"></i>Water: <strong>${formatWeight(prod.totalWaterG)}</strong></span>
          <span><i class="legend-dot" style="background:#B68542"></i>Levain: <strong>${formatWeight(prod.totalLevainG)}</strong></span>
          <span><i class="legend-dot" style="background:#3B312A"></i>Sea Salt: <strong>${formatWeight(prod.totalSaltG)}</strong></span>
        </div>
      </div>

      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr><th>Batch</th><th>Loaves</th><th>Total Dough</th><th>Flour</th><th>Water</th><th>Levain</th><th>Salt</th><th>Hydr %</th></tr>
          </thead>
          <tbody>
            ${prod.breakdown
              .map(
                (row) => `<tr>
                  <td><strong>${escapeHtml(row.name)}</strong><div style="font-size:0.74rem;color:var(--ink-muted);">${escapeHtml(row.deck)}</div></td>
                  <td class="mono-num">${row.capacity}</td>
                  <td class="mono-num">${formatWeight(row.totalDoughG)}</td>
                  <td class="mono-num">${formatWeight(row.flourG)}</td>
                  <td class="mono-num">${formatWeight(row.waterG)}</td>
                  <td class="mono-num">${formatWeight(row.levainG)}</td>
                  <td class="mono-num">${formatWeight(row.saltG)}</td>
                  <td class="mono-num">${row.hydrationPct}%</td>
                </tr>`
              )
              .join("")}
          </tbody>
        </table>
      </div>
    `;
  } else {
    subContent = `
      <p style="margin:0 0 14px;color:var(--ink-secondary);font-size:0.88rem;">Expand capacity on the Oven Board first if a batch is full, then promote waiting regulars into confirmed passes with one click.</p>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr><th>Regular</th><th>Requested Batch</th><th>Qty</th><th>Preferred Slot</th><th>Available Now</th><th>Action</th></tr>
          </thead>
          <tbody>
            ${dayWaitlist.length
              ? dayWaitlist
                  .map((w) => {
                    const drop = state.drops.find((d) => d.id === w.dropId);
                    const rem = drop ? remainingForDrop(state, drop.id) : 0;
                    return `<tr>
                      <td><strong>${escapeHtml(w.customerName)}</strong><div style="font-size:0.74rem;color:var(--ink-muted);">${escapeHtml(w.contactEmail)}</div></td>
                      <td>${escapeHtml(drop ? drop.name : "Batch")}</td>
                      <td class="mono-num">${w.qty}</td>
                      <td class="mono-num">${escapeHtml(getSlotMeta(w.preferredSlotId).label)}</td>
                      <td class="mono-num">${rem}</td>
                      <td><button type="button" class="btn btn-primary btn-sm" data-action="promote-waitlist" data-wl-id="${escapeHtml(w.id)}">Promote to Pass</button></td>
                    </tr>`;
                  })
                  .join("")
              : `<tr><td colspan="6" style="text-align:center;padding:32px;color:var(--ink-muted);">Waitlist clear for ${escapeHtml(dayParts.label)}.</td></tr>`}
          </tbody>
        </table>
      </div>
    `;
  }

  return `
    <div class="section-head">
      <div>
        <p class="section-eyebrow">Bakery Operations Console · ${escapeHtml(dayParts.label)}</p>
        <h1 class="section-title">Baker Studio</h1>
      </div>
      <div class="chip-group">${dayPicker}</div>
    </div>

    <div class="kpi-ledger" role="region" aria-label="Daily production KPIs">
      <div class="kpi-cell">
        <div class="kpi-label">Scheduled</div>
        <div class="kpi-value">${prod.totalLoaves}</div>
        <div class="kpi-sub">${prod.dropCount} deck batches</div>
      </div>
      <div class="kpi-cell">
        <div class="kpi-label">Reserved</div>
        <div class="kpi-value">${prod.reservedPct}%</div>
        <div class="kpi-sub">${prod.reservedLoaves} held · ${prod.pickedUpLoaves} out</div>
      </div>
      <div class="kpi-cell">
        <div class="kpi-label">Est. Revenue</div>
        <div class="kpi-value">${formatCurrency(prod.estimatedRevenue)}</div>
        <div class="kpi-sub">Paid at pickup</div>
      </div>
      <div class="kpi-cell">
        <div class="kpi-label">Total Dough</div>
        <div class="kpi-value">${formatWeight(prod.totalDoughG)}</div>
        <div class="kpi-sub">${formatWeight(prod.totalFlourG)} flour</div>
      </div>
      <div class="kpi-cell">
        <div class="kpi-label">Waitlist</div>
        <div class="kpi-value">${prod.totalWaitlistLoaves}</div>
        <div class="kpi-sub">${dayWaitlist.length} waiting ${dayWaitlist.length === 1 ? "regular" : "regulars"}</div>
      </div>
    </div>

    <div class="studio-subtabs" role="tablist" aria-label="Studio modules">
      <button type="button" class="studio-subtab ${ui.studioSubtab === "board" ? "is-active" : ""}" data-action="studio-tab" data-subtab="board" role="tab">Oven Board</button>
      <button type="button" class="studio-subtab ${ui.studioSubtab === "manifest" ? "is-active" : ""}" data-action="studio-tab" data-subtab="manifest" role="tab">Pickup Manifest (${dayReservations.length})</button>
      <button type="button" class="studio-subtab ${ui.studioSubtab === "scaling" ? "is-active" : ""}" data-action="studio-tab" data-subtab="scaling" role="tab">Baker's Scaling</button>
      <button type="button" class="studio-subtab ${ui.studioSubtab === "waitlist" ? "is-active" : ""}" data-action="studio-tab" data-subtab="waitlist" role="tab">Waitlist (${dayWaitlist.length})</button>
    </div>

    ${subContent}
  `;
}

function renderOverlay() {
  if (!ui.overlay) {
    overlayRoot.innerHTML = "";
    return;
  }

  const ov = ui.overlay;
  let contentHtml = "";
  let isModal = false;

  if (ov.type === "notes") {
    const drop = state.drops.find((d) => d.id === ov.dropId);
    if (!drop) {
      ui.overlay = null;
      overlayRoot.innerHTML = "";
      return;
    }
    const formula = computeBakersFormula({ ...drop, capacity: 1 });
    const rem = remainingForDrop(state, drop.id);
    contentHtml = `
      <div class="drawer-panel" role="dialog" aria-modal="true" aria-labelledby="drawer-title">
        <div class="panel-head">
          <div>
            <p class="section-eyebrow">${escapeHtml(getCategoryLabel(drop.category))} · ${escapeHtml(drop.deck)}</p>
            <h2 class="panel-title" id="drawer-title">${escapeHtml(drop.name)}</h2>
          </div>
          <button type="button" class="icon-btn" data-action="close-overlay" aria-label="Close">✕</button>
        </div>
        <div class="panel-body">
          <p style="margin-top:0;color:var(--ink-secondary);">${escapeHtml(drop.tastingNotes)}</p>
          <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:12px;margin:18px 0;padding:14px;background:var(--bg-canvas);border:1px solid var(--border-hairline);border-radius:4px;">
            <div><span class="pass-label">Hydration</span><strong class="mono-num">${drop.hydrationPct}%</strong></div>
            <div><span class="pass-label">Fermentation</span><strong class="mono-num">${drop.fermentHours} hours</strong></div>
            <div><span class="pass-label">Levain Starter</span>${escapeHtml(drop.levainAge)}</div>
            <div><span class="pass-label">Unit Weight</span><strong class="mono-num">${drop.unitWeightG} g</strong></div>
          </div>
          <h3 style="font-family:var(--font-serif);font-size:1.1rem;margin:16px 0 6px;">Grain &amp; Flour Blend</h3>
          <p style="margin:0 0 14px;font-size:0.88rem;color:var(--ink-secondary);">${escapeHtml(drop.flourBlend)}</p>
          <h3 style="font-family:var(--font-serif);font-size:1.1rem;margin:16px 0 8px;">Single-Loaf Baker's Composition</h3>
          ${renderFormulaBarSvg(formula, "Single loaf flour, water, levain, and salt composition")}
          <div class="scaling-legend" style="margin-bottom:16px;">
            <span><i class="legend-dot" style="background:#8C6239"></i>Flour ${formula.flourG}g</span>
            <span><i class="legend-dot" style="background:#4E6D6A"></i>Water ${formula.waterG}g</span>
            <span><i class="legend-dot" style="background:#B68542"></i>Levain ${formula.levainG}g</span>
            <span><i class="legend-dot" style="background:#3B312A"></i>Salt ${formula.saltG}g</span>
          </div>
          <h3 style="font-family:var(--font-serif);font-size:1.1rem;margin:16px 0 6px;">Allergens</h3>
          <div class="chip-group" style="margin-bottom:16px;">
            ${drop.allergens.map((a) => `<span class="pill pill-neutral">${escapeHtml(a)}</span>`).join("")}
          </div>
          <h3 style="font-family:var(--font-serif);font-size:1.1rem;margin:16px 0 6px;">Serving &amp; Reheat Guide</h3>
          <p style="margin:0;font-size:0.88rem;color:var(--ink-secondary);">${escapeHtml(drop.reheatGuide)}</p>
        </div>
        <div class="panel-foot">
          <span class="price">${formatCurrency(drop.price)}</span>
          ${rem > 0
            ? `<button type="button" class="btn btn-primary" data-action="open-reserve" data-drop-id="${escapeHtml(drop.id)}">Reserve (${rem} left)</button>`
            : `<button type="button" class="btn btn-dark" data-action="open-waitlist" data-drop-id="${escapeHtml(drop.id)}">Join Waitlist</button>`}
        </div>
      </div>
    `;
  } else if (ov.type === "reserve") {
    const drop = state.drops.find((d) => d.id === ov.dropId);
    if (!drop) { ui.overlay = null; overlayRoot.innerHTML = ""; return; }
    const rem = remainingForDrop(state, drop.id);
    const maxQty = Math.min(MAX_LOAVES_PER_ORDER, rem);
    if (ui.reserveQty > maxQty) ui.reserveQty = Math.max(1, maxQty);

    const slotButtons = PICKUP_SLOTS.map((slot) => {
      const su = slotUsage(state, drop.date, slot.id);
      const disabled = su.remaining < ui.reserveQty;
      const selected = ui.selectedSlotId === slot.id && !disabled;
      return `
        <button type="button" class="slot-option ${selected ? "is-selected" : ""}" data-action="pick-slot" data-slot-id="${slot.id}" ${disabled ? "disabled" : ""}>
          <span class="slot-time">${escapeHtml(slot.label)}</span>
          <span class="slot-rem">${su.remaining > 0 ? `${su.remaining} counter spots left` : "Window full"}</span>
        </button>
      `;
    }).join("");

    contentHtml = `
      <form class="drawer-panel" id="reserve-form" role="dialog" aria-modal="true" aria-labelledby="drawer-title" novalidate>
        <div class="panel-head">
          <div>
            <p class="section-eyebrow">Hold From Oven · ${escapeHtml(formatDateParts(drop.date).label)}</p>
            <h2 class="panel-title" id="drawer-title">${escapeHtml(drop.name)}</h2>
          </div>
          <button type="button" class="icon-btn" data-action="close-overlay" aria-label="Close">✕</button>
        </div>
        <div class="panel-body">
          ${ui.formError ? `<div class="form-error" role="alert">${escapeHtml(ui.formError)}</div>` : ""}
          <div class="field">
            <label for="res-qty">Loaves (max ${maxQty} available)</label>
            <div style="display:flex;align-items:center;gap:10px;">
              <button type="button" class="btn btn-outline btn-sm" data-action="qty-step" data-delta="-1" aria-label="Decrease quantity">−</button>
              <input type="number" id="res-qty" name="qty" min="1" max="${maxQty}" value="${ui.reserveQty}" style="width:72px;text-align:center;" readonly>
              <button type="button" class="btn btn-outline btn-sm" data-action="qty-step" data-delta="1" aria-label="Increase quantity">+</button>
              <span class="mono-num" style="margin-left:auto;font-weight:600;">${formatCurrency(ui.reserveQty * drop.price)} due at counter</span>
            </div>
          </div>
          <div class="field">
            <label>Pickup Window</label>
            <div class="slot-grid">${slotButtons}</div>
          </div>
          <div class="field">
            <label for="res-name">Your Name</label>
            <input type="text" id="res-name" name="customerName" placeholder="e.g. Mira Desai" required autocomplete="name">
          </div>
          <div class="field">
            <label for="res-email">Email for Pass Confirmation</label>
            <input type="email" id="res-email" name="contactEmail" placeholder="you@example.com" required autocomplete="email">
          </div>
          ${drop.sliceable
            ? `<label class="toggle-label" style="margin-bottom:14px;"><input type="checkbox" name="sliced"><span>Slice loaf at pickup counter</span></label>`
            : ""}
          <div class="field">
            <label for="res-note">Baker Note (Optional)</label>
            <textarea id="res-note" name="note" maxlength="180" placeholder="Paper bag only, extra crisp corner, etc."></textarea>
          </div>
        </div>
        <div class="panel-foot">
          <button type="button" class="btn btn-outline" data-action="close-overlay">Cancel</button>
          <button type="submit" class="btn btn-primary">Confirm Hold</button>
        </div>
      </form>
    `;
  } else if (ov.type === "waitlist") {
    const drop = state.drops.find((d) => d.id === ov.dropId);
    if (!drop) { ui.overlay = null; overlayRoot.innerHTML = ""; return; }
    contentHtml = `
      <form class="drawer-panel" id="waitlist-form" role="dialog" aria-modal="true" aria-labelledby="drawer-title" novalidate>
        <div class="panel-head">
          <div>
            <p class="section-eyebrow">Sold-Out Queue · ${escapeHtml(formatDateParts(drop.date).label)}</p>
            <h2 class="panel-title" id="drawer-title">Waitlist — ${escapeHtml(drop.name)}</h2>
          </div>
          <button type="button" class="icon-btn" data-action="close-overlay" aria-label="Close">✕</button>
        </div>
        <div class="panel-body">
          <p style="margin-top:0;color:var(--ink-secondary);font-size:0.88rem;">If the baker expands deck capacity or someone releases a hold, your name sits directly in the Baker Studio queue.</p>
          ${ui.formError ? `<div class="form-error" role="alert">${escapeHtml(ui.formError)}</div>` : ""}
          <div class="field">
            <label for="wl-name">Your Name</label>
            <input type="text" id="wl-name" name="customerName" required placeholder="e.g. Elena Rossi">
          </div>
          <div class="field">
            <label for="wl-email">Email</label>
            <input type="email" id="wl-email" name="contactEmail" required placeholder="you@example.com">
          </div>
          <div class="form-grid">
            <div class="field">
              <label for="wl-qty">Quantity (1–4)</label>
              <input type="number" id="wl-qty" name="qty" min="1" max="4" value="1">
            </div>
            <div class="field">
              <label for="wl-slot">Preferred Window</label>
              <select id="wl-slot" name="preferredSlotId">
                ${PICKUP_SLOTS.map((s) => `<option value="${s.id}">${escapeHtml(s.label)}</option>`).join("")}
              </select>
            </div>
          </div>
        </div>
        <div class="panel-foot">
          <button type="button" class="btn btn-outline" data-action="close-overlay">Close</button>
          <button type="submit" class="btn btn-dark">Join Waitlist</button>
        </div>
      </form>
    `;
  } else if (ov.type === "pass") {
    const res = state.reservations.find((r) => r.id === ov.resId);
    const drop = res ? state.drops.find((d) => d.id === res.dropId) : null;
    if (!res || !drop) { ui.overlay = null; overlayRoot.innerHTML = ""; return; }
    isModal = true;
    contentHtml = `
      <div class="modal-panel" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div class="panel-head">
          <div>
            <p class="section-eyebrow">Hold Confirmed</p>
            <h2 class="panel-title" id="modal-title">Pickup Pass ${escapeHtml(res.code)}</h2>
          </div>
          <button type="button" class="icon-btn" data-action="close-overlay" aria-label="Close">✕</button>
        </div>
        <div class="panel-body">
          <div class="pass-card" style="background:var(--bg-canvas);">
            <div class="pass-head">
              <div>
                <div class="pass-code">${escapeHtml(res.code)}</div>
                <div style="font-family:var(--font-serif);font-size:1.25rem;">${escapeHtml(drop.name)}</div>
              </div>
              <span class="pill pill-sage">Held</span>
            </div>
            <div class="pass-details">
              <div><span class="pass-label">Bake Day</span>${escapeHtml(formatDateParts(drop.date).label)}</div>
              <div><span class="pass-label">Window</span><span class="mono-num">${escapeHtml(getSlotMeta(res.slotId).label)}</span></div>
              <div><span class="pass-label">Quantity</span>${res.qty}× · ${res.sliced ? "Sliced" : "Whole"}</div>
              <div><span class="pass-label">Counter Total</span><span class="mono-num">${formatCurrency(res.qty * res.unitPrice)}</span></div>
            </div>
          </div>
        </div>
        <div class="panel-foot">
          <button type="button" class="btn btn-outline" data-action="download-ics" data-res-id="${escapeHtml(res.id)}">Download .ics</button>
          <button type="button" class="btn btn-primary" data-action="view-all-passes">View My Passes</button>
        </div>
      </div>
    `;
  } else if (ov.type === "drop_form") {
    isModal = true;
    const editing = ov.dropId ? state.drops.find((d) => d.id === ov.dropId) : null;
    contentHtml = `
      <form class="modal-panel" id="drop-form" role="dialog" aria-modal="true" aria-labelledby="modal-title" novalidate>
        <div class="panel-head">
          <div>
            <p class="section-eyebrow">Baker Studio Scheduler</p>
            <h2 class="panel-title" id="modal-title">${editing ? "Edit Batch Drop" : "New Batch Drop"}</h2>
          </div>
          <button type="button" class="icon-btn" data-action="close-overlay" aria-label="Close">✕</button>
        </div>
        <div class="panel-body">
          ${ui.formError ? `<div class="form-error" role="alert">${escapeHtml(ui.formError)}</div>` : ""}
          <input type="hidden" name="id" value="${editing ? escapeHtml(editing.id) : ""}">
          <div class="form-grid">
            <div class="field field-full">
              <label for="df-name">Loaf / Batch Name</label>
              <input id="df-name" name="name" required value="${editing ? escapeHtml(editing.name) : ""}" placeholder="e.g. Smoked Spelt Batard">
            </div>
            <div class="field">
              <label for="df-cat">Category</label>
              <select id="df-cat" name="category">
                ${CATEGORIES.filter((c) => c.id !== "all").map((c) => `<option value="${c.id}" ${editing?.category === c.id ? "selected" : ""}>${escapeHtml(c.label)}</option>`).join("")}
              </select>
            </div>
            <div class="field">
              <label for="df-date">Bake Day</label>
              <select id="df-date" name="date">
                ${BAKE_DATES.map((iso) => `<option value="${iso}" ${(editing?.date || ui.selectedDate) === iso ? "selected" : ""}>${escapeHtml(formatDateParts(iso).label)}</option>`).join("")}
              </select>
            </div>
            <div class="field">
              <label for="df-deck">Oven Deck</label>
              <select id="df-deck" name="deck">
                ${DECKS.map((deck) => `<option value="${escapeHtml(deck)}" ${editing?.deck === deck ? "selected" : ""}>${escapeHtml(deck)}</option>`).join("")}
              </select>
            </div>
            <div class="field">
              <label for="df-ready">Ready Time</label>
              <input id="df-ready" name="readyTime" value="${escapeHtml(editing?.readyTime || "09:00")}">
            </div>
            <div class="field">
              <label for="df-price">Unit Price ($)</label>
              <input id="df-price" name="price" type="number" step="0.5" min="1" value="${editing?.price ?? 11}">
            </div>
            <div class="field">
              <label for="df-cap">Batch Capacity</label>
              <input id="df-cap" name="capacity" type="number" min="1" max="240" value="${editing?.capacity ?? 20}">
            </div>
            <div class="field">
              <label for="df-weight">Dough Weight (g)</label>
              <input id="df-weight" name="unitWeightG" type="number" min="50" max="5000" value="${editing?.unitWeightG ?? 900}">
            </div>
            <div class="field">
              <label for="df-hydr">Hydration (%)</label>
              <input id="df-hydr" name="hydrationPct" type="number" min="40" max="110" value="${editing?.hydrationPct ?? 78}">
            </div>
            <div class="field">
              <label for="df-lev">Levain (%)</label>
              <input id="df-lev" name="levainPct" type="number" min="0" max="50" value="${editing?.levainPct ?? 20}">
            </div>
            <div class="field">
              <label for="df-salt">Salt (%)</label>
              <input id="df-salt" name="saltPct" type="number" step="0.1" min="0" max="5" value="${editing?.saltPct ?? 2.2}">
            </div>
            <div class="field field-full">
              <label for="df-blend">Flour Blend</label>
              <input id="df-blend" name="flourBlend" value="${escapeHtml(editing?.flourBlend || "75% Stone-milled T65 · 25% Whole Wheat")}">
            </div>
            <div class="field field-full">
              <label for="df-notes">Tasting Notes</label>
              <textarea id="df-notes" name="tastingNotes">${escapeHtml(editing?.tastingNotes || "Naturally leavened small-batch hearth loaf with caramelized crust.")}</textarea>
            </div>
          </div>
        </div>
        <div class="panel-foot">
          <button type="button" class="btn btn-outline" data-action="close-overlay">Cancel</button>
          <button type="submit" class="btn btn-primary">${editing ? "Save Changes" : "Publish Drop"}</button>
        </div>
      </form>
    `;
  } else if (ov.type === "shortcuts") {
    isModal = true;
    contentHtml = `
      <div class="modal-panel" role="dialog" aria-modal="true" aria-labelledby="modal-title" style="max-width:440px;">
        <div class="panel-head">
          <h2 class="panel-title" id="modal-title">Keyboard Shortcuts</h2>
          <button type="button" class="icon-btn" data-action="close-overlay" aria-label="Close">✕</button>
        </div>
        <div class="panel-body">
          <div style="display:grid;gap:10px;font-size:0.9rem;">
            <div style="display:flex;justify-content:space-between;"><span>Focus catalog search</span><kbd class="pill pill-neutral">/</kbd></div>
            <div style="display:flex;justify-content:space-between;"><span>Open shortcuts panel</span><kbd class="pill pill-neutral">?</kbd></div>
            <div style="display:flex;justify-content:space-between;"><span>Close drawer or dialog</span><kbd class="pill pill-neutral">Esc</kbd></div>
            <div style="display:flex;justify-content:space-between;"><span>Switch views</span><kbd class="pill pill-neutral">1 / 2 / 3</kbd></div>
          </div>
        </div>
      </div>
    `;
  } else if (ov.type === "reset") {
    isModal = true;
    contentHtml = `
      <div class="modal-panel" role="dialog" aria-modal="true" aria-labelledby="modal-title" style="max-width:440px;">
        <div class="panel-head">
          <h2 class="panel-title" id="modal-title">Reset Demo Schedule?</h2>
          <button type="button" class="icon-btn" data-action="close-overlay" aria-label="Close">✕</button>
        </div>
        <div class="panel-body">
          <p style="margin:0;color:var(--ink-secondary);">This restores the 14 default bake drops, initial pickup passes, and waitlist entries stored in this browser.</p>
        </div>
        <div class="panel-foot">
          <button type="button" class="btn btn-outline" data-action="close-overlay">Keep Current Data</button>
          <button type="button" class="btn btn-danger-outline" data-action="confirm-reset">Restore Defaults</button>
        </div>
      </div>
    `;
  } else if (ov.type === "delete_confirm") {
    isModal = true;
    const drop = state.drops.find((d) => d.id === ov.dropId);
    contentHtml = `
      <div class="modal-panel" role="dialog" aria-modal="true" aria-labelledby="modal-title" style="max-width:440px;">
        <div class="panel-head">
          <h2 class="panel-title" id="modal-title">Remove Batch Drop?</h2>
          <button type="button" class="icon-btn" data-action="close-overlay" aria-label="Close">✕</button>
        </div>
        <div class="panel-body">
          <p style="margin:0;color:var(--ink-secondary);">Remove <strong>${escapeHtml(drop ? drop.name : "this batch")}</strong> from the bake calendar?</p>
        </div>
        <div class="panel-foot">
          <button type="button" class="btn btn-outline" data-action="close-overlay">Cancel</button>
          <button type="button" class="btn btn-danger-outline" data-action="delete-drop-exec" data-drop-id="${escapeHtml(ov.dropId)}">Remove Batch</button>
        </div>
      </div>
    `;
  }

  overlayRoot.innerHTML = `<div class="overlay-backdrop is-open ${isModal ? "is-modal" : ""}" data-action="backdrop-close">${contentHtml}</div>`;
}

function render() {
  updateHeaderNav();
  if (ui.tab === "calendar") mainEl.innerHTML = renderCalendarView();
  else if (ui.tab === "passes") mainEl.innerHTML = renderPassesView();
  else mainEl.innerHTML = renderStudioView();
  renderOverlay();
  syncHash();
}

/* Global Delegated Events */
document.addEventListener("click", (ev) => {
  const el = ev.target.closest("[data-action],[data-nav],#btn-shortcuts,#btn-quick-reserve,#btn-reset-demo,#brand-home");
  if (!el) return;

  if (el.id === "brand-home") {
    ev.preventDefault();
    ui.tab = "calendar";
    ui.overlay = null;
    render();
    return;
  }
  if (el.id === "btn-shortcuts") {
    ui.overlay = { type: "shortcuts" };
    renderOverlay();
    return;
  }
  if (el.id === "btn-reset-demo") {
    ui.overlay = { type: "reset" };
    renderOverlay();
    return;
  }
  if (el.id === "btn-quick-reserve") {
    const first = state.drops.find((d) => d.date === ui.selectedDate && remainingForDrop(state, d.id) > 0)
      || state.drops.find((d) => remainingForDrop(state, d.id) > 0);
    if (first) {
      ui.selectedDate = first.date;
      ui.reserveQty = 1;
      ui.formError = "";
      ui.selectedSlotId = PICKUP_SLOTS.find((s) => slotUsage(state, first.date, s.id).remaining >= 1)?.id || PICKUP_SLOTS[0].id;
      ui.overlay = { type: "reserve", dropId: first.id };
      render();
    } else {
      showToast("All scheduled batches are currently sold out.");
    }
    return;
  }

  if (el.dataset.nav) {
    ui.tab = el.dataset.nav;
    ui.overlay = null;
    render();
    return;
  }

  const action = el.dataset.action;
  if (action === "backdrop-close" && ev.target === el) {
    ui.overlay = null;
    ui.formError = "";
    renderOverlay();
    return;
  }
  if (action === "close-overlay") {
    ui.overlay = null;
    ui.formError = "";
    renderOverlay();
    return;
  }
  if (action === "toast-undo" && lastUndoAction) {
    lastUndoAction();
    lastUndoAction = null;
    toastRoot.innerHTML = "";
    return;
  }
  if (action === "goto-tab") {
    ui.tab = el.dataset.tab;
    ui.overlay = null;
    render();
    return;
  }
  if (action === "select-date") {
    ui.selectedDate = el.dataset.date;
    render();
    return;
  }
  if (action === "select-category") {
    ui.category = el.dataset.category;
    render();
    return;
  }
  if (action === "clear-filters") {
    ui.category = "all";
    ui.search = "";
    ui.availableOnly = false;
    render();
    return;
  }
  if (action === "studio-tab") {
    ui.studioSubtab = el.dataset.subtab;
    render();
    return;
  }
  if (action === "open-notes") {
    ui.overlay = { type: "notes", dropId: el.dataset.dropId };
    renderOverlay();
    return;
  }
  if (action === "open-reserve") {
    const drop = state.drops.find((d) => d.id === el.dataset.dropId);
    if (!drop) return;
    ui.reserveQty = 1;
    ui.formError = "";
    ui.selectedSlotId = PICKUP_SLOTS.find((s) => slotUsage(state, drop.date, s.id).remaining >= 1)?.id || PICKUP_SLOTS[0].id;
    ui.overlay = { type: "reserve", dropId: drop.id };
    renderOverlay();
    return;
  }
  if (action === "open-waitlist") {
    ui.formError = "";
    ui.overlay = { type: "waitlist", dropId: el.dataset.dropId };
    renderOverlay();
    return;
  }
  if (action === "pick-slot") {
    ui.selectedSlotId = el.dataset.slotId;
    const savedName = document.getElementById("res-name")?.value || "";
    const savedEmail = document.getElementById("res-email")?.value || "";
    const savedNote = document.getElementById("res-note")?.value || "";
    renderOverlay();
    if (document.getElementById("res-name")) document.getElementById("res-name").value = savedName;
    if (document.getElementById("res-email")) document.getElementById("res-email").value = savedEmail;
    if (document.getElementById("res-note")) document.getElementById("res-note").value = savedNote;
    return;
  }
  if (action === "qty-step" && ui.overlay?.type === "reserve") {
    const drop = state.drops.find((d) => d.id === ui.overlay.dropId);
    const maxQty = Math.min(MAX_LOAVES_PER_ORDER, remainingForDrop(state, drop.id));
    ui.reserveQty = Math.max(1, Math.min(maxQty, ui.reserveQty + Number(el.dataset.delta)));
    const savedName = document.getElementById("res-name")?.value || "";
    const savedEmail = document.getElementById("res-email")?.value || "";
    const savedNote = document.getElementById("res-note")?.value || "";
    renderOverlay();
    if (document.getElementById("res-name")) document.getElementById("res-name").value = savedName;
    if (document.getElementById("res-email")) document.getElementById("res-email").value = savedEmail;
    if (document.getElementById("res-note")) document.getElementById("res-note").value = savedNote;
    return;
  }
  if (action === "view-all-passes") {
    ui.overlay = null;
    ui.tab = "passes";
    render();
    return;
  }
  if (action === "download-ics") {
    const res = state.reservations.find((r) => r.id === el.dataset.resId);
    const drop = res ? state.drops.find((d) => d.id === res.dropId) : null;
    if (res && drop) {
      downloadFile(`${res.code}-pickup.ics`, generateIcsCalendar(res, drop), "text/calendar;charset=utf-8");
      showToast(`Calendar reminder saved for ${res.code}.`);
    }
    return;
  }
  if (action === "print-page") {
    window.print();
    return;
  }
  if (action === "cancel-res") {
    const resId = el.dataset.resId;
    const prevSnapshot = state;
    const out = updateReservationStatus(state, resId, "cancelled");
    if (out.ok) {
      persist(out.state);
      render();
      showToast(`Hold ${out.reservation.code} cancelled; loaves returned to shelf.`, () => {
        persist(prevSnapshot);
        render();
        showToast(`Restored ${out.reservation.code}.`);
      });
    } else showToast(out.error);
    return;
  }
  if (action === "res-status") {
    const out = updateReservationStatus(state, el.dataset.resId, el.dataset.status);
    if (out.ok) {
      persist(out.state);
      render();
      showToast(`${out.reservation.code} marked ${el.dataset.status.replace("_", " ")}.`);
    } else showToast(out.error);
    return;
  }
  if (action === "cap-delta") {
    const out = adjustDropCapacity(state, el.dataset.dropId, Number(el.dataset.delta));
    if (out.ok) {
      persist(out.state);
      render();
      showToast(`${out.drop.name} capacity updated to ${out.drop.capacity}.`);
    } else showToast(out.error);
    return;
  }
  if (action === "stage-step") {
    const out = advanceOvenStage(state, el.dataset.dropId, Number(el.dataset.step));
    if (out.ok) {
      persist(out.state);
      render();
      showToast(`${out.drop.name}: ${getStageMeta(out.drop.ovenStage).label}.`);
    }
    return;
  }
  if (action === "open-drop-form") {
    ui.formError = "";
    ui.overlay = { type: "drop_form", dropId: null };
    renderOverlay();
    return;
  }
  if (action === "edit-drop") {
    ui.formError = "";
    ui.overlay = { type: "drop_form", dropId: el.dataset.dropId };
    renderOverlay();
    return;
  }
  if (action === "confirm-delete-drop") {
    ui.overlay = { type: "delete_confirm", dropId: el.dataset.dropId };
    renderOverlay();
    return;
  }
  if (action === "delete-drop-exec") {
    const out = deleteDrop(state, el.dataset.dropId);
    if (out.ok) {
      persist(out.state);
      ui.overlay = null;
      render();
      showToast("Batch drop removed.");
    } else {
      ui.overlay = null;
      renderOverlay();
      showToast(out.error);
    }
    return;
  }
  if (action === "promote-waitlist") {
    const out = promoteWaitlistEntry(state, el.dataset.wlId);
    if (out.ok) {
      persist(out.state);
      render();
      showToast(`Promoted to pickup pass ${out.reservation.code}.`);
    } else showToast(out.error);
    return;
  }
  if (action === "export-csv") {
    const prod = computeDailyProduction(state, ui.selectedDate);
    downloadFile(`kiln-and-crumb-${ui.selectedDate}-scaling.csv`, exportProductionCsv(prod), "text/csv;charset=utf-8");
    showToast("Exported baker's percentage CSV sheet.");
    return;
  }
  if (action === "export-json") {
    downloadFile(`kiln-and-crumb-${ui.selectedDate}-schedule.json`, exportScheduleJson(state, ui.selectedDate), "application/json");
    showToast("Exported JSON production schedule.");
    return;
  }
  if (action === "confirm-reset") {
    persist(createSeedState());
    ui.overlay = null;
    ui.category = "all";
    ui.search = "";
    ui.availableOnly = false;
    render();
    showToast("Demo bake schedule restored.");
  }
});

document.addEventListener("input", (ev) => {
  if (ev.target.id === "catalog-search") {
    ui.search = ev.target.value;
    const pos = ev.target.selectionStart;
    mainEl.innerHTML = renderCalendarView();
    const fresh = document.getElementById("catalog-search");
    if (fresh) {
      fresh.focus();
      fresh.setSelectionRange(pos, pos);
    }
  } else if (ev.target.id === "manifest-search") {
    ui.manifestSearch = ev.target.value;
    const pos = ev.target.selectionStart;
    mainEl.innerHTML = renderStudioView();
    const fresh = document.getElementById("manifest-search");
    if (fresh) {
      fresh.focus();
      fresh.setSelectionRange(pos, pos);
    }
  }
});

document.addEventListener("change", (ev) => {
  if (ev.target.id === "toggle-available") {
    ui.availableOnly = ev.target.checked;
    render();
  } else if (ev.target.id === "manifest-slot") {
    ui.manifestSlot = ev.target.value;
    render();
  }
});

document.addEventListener("submit", (ev) => {
  if (ev.target.id === "reserve-form" && ui.overlay?.type === "reserve") {
    ev.preventDefault();
    const fd = new FormData(ev.target);
    const out = createReservation(state, {
      dropId: ui.overlay.dropId,
      customerName: fd.get("customerName"),
      contactEmail: fd.get("contactEmail"),
      qty: ui.reserveQty,
      slotId: ui.selectedSlotId,
      sliced: fd.get("sliced") === "on",
      note: fd.get("note"),
    });
    if (!out.ok) {
      ui.formError = out.error;
      renderOverlay();
      return;
    }
    persist(out.state);
    ui.formError = "";
    ui.overlay = { type: "pass", resId: out.reservation.id };
    render();
    showToast(`Reserved! Your pickup code is ${out.reservation.code}.`);
  } else if (ev.target.id === "waitlist-form" && ui.overlay?.type === "waitlist") {
    ev.preventDefault();
    const fd = new FormData(ev.target);
    const out = joinWaitlist(state, {
      dropId: ui.overlay.dropId,
      customerName: fd.get("customerName"),
      contactEmail: fd.get("contactEmail"),
      qty: Number(fd.get("qty")),
      preferredSlotId: fd.get("preferredSlotId"),
    });
    if (!out.ok) {
      ui.formError = out.error;
      renderOverlay();
      return;
    }
    persist(out.state);
    ui.formError = "";
    ui.overlay = null;
    render();
    showToast("Added to the bake waitlist.");
  } else if (ev.target.id === "drop-form") {
    ev.preventDefault();
    const fd = new FormData(ev.target);
    const out = upsertDrop(state, {
      id: fd.get("id") || undefined,
      name: fd.get("name"),
      category: fd.get("category"),
      date: fd.get("date"),
      deck: fd.get("deck"),
      readyTime: fd.get("readyTime"),
      price: Number(fd.get("price")),
      capacity: Number(fd.get("capacity")),
      unitWeightG: Number(fd.get("unitWeightG")),
      hydrationPct: Number(fd.get("hydrationPct")),
      levainPct: Number(fd.get("levainPct")),
      saltPct: Number(fd.get("saltPct")),
      flourBlend: fd.get("flourBlend"),
      tastingNotes: fd.get("tastingNotes"),
    });
    if (!out.ok) {
      ui.formError = out.error;
      renderOverlay();
      return;
    }
    persist(out.state);
    ui.selectedDate = out.drop.date;
    ui.formError = "";
    ui.overlay = null;
    render();
    showToast(`${out.drop.name} saved to schedule.`);
  }
});

document.addEventListener("keydown", (ev) => {
  const inField = ["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName);
  if (ev.key === "Escape" && ui.overlay) {
    ui.overlay = null;
    ui.formError = "";
    renderOverlay();
    return;
  }
  if (inField) return;
  if (ev.key === "/") {
    const search = document.getElementById("catalog-search") || document.getElementById("manifest-search");
    if (search) {
      ev.preventDefault();
      search.focus();
    }
  } else if (ev.key === "?") {
    ui.overlay = { type: "shortcuts" };
    renderOverlay();
  } else if (ev.key === "1") { ui.tab = "calendar"; render(); }
  else if (ev.key === "2") { ui.tab = "passes"; render(); }
  else if (ev.key === "3") { ui.tab = "studio"; render(); }
});

window.addEventListener("storage", (ev) => {
  if (ev.key === STORAGE_KEY) {
    state = loadState(window.localStorage);
    render();
  }
});

render();

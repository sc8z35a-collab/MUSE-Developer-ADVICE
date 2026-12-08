/* ==========================================================================
   MUSE — Developer ADVICE
   Core Dispatch Feed, Deterministic Schedule, Archive Ledger & Interactions
   ========================================================================== */

const MESSAGES = [
  "さらに自律的に自由に製作をしてください。",
  "さらにクオリティーを上げてください。",
  "どんどん自律的にクオリティー上げながら作りましょう！",
  "もっと自律的に、自由に作り進めてください。",
  "さらに品質を高めながら製作を続けてください。",
  "どんどん自由に、クオリティーも上げていきましょう！",
  "自律的に判断して、どんどん製作してください。",
  "もっとクオリティーを追求して作ってください。",
  "自由に発想して、自律的に作り続けましょう！",
  "さらに完成度を上げながら製作してください。",
  "どんどん自律的に進めて、品質も上げましょう！",
  "もっと自由に、もっと高いクオリティーで作ってください。",
  "自律的に工夫しながら製作を続けてください。",
  "さらにクオリティーを高めて作りましょう！",
  "どんどん作って、どんどん良くしていきましょう！",
  "自由な発想で、自律的に製作を進めてください。",
  "もっと品質にこだわって作ってください。",
  "さらに自律的に、クオリティーもどんどん上げましょう！",
  "止まらず自律的に製作し続けてください。",
  "もっと自由に作って、完成度を上げてください。",
  "どんどん自律的に改良しながら作りましょう！",
  "さらに高いクオリティーを目指して製作してください。",
  "自律的にどんどん作り進めていってください。",
  "もっとクオリティーを上げて、自由に作りましょう！",
  "さらに工夫して、自律的に製作してください。",
  "どんどん品質を上げながら作り続けましょう！",
  "最後まで自律的に、クオリティー高く作ってください。",
  "もっと大胆に、自律的に自由に作ってください。",
  "さらにクオリティーを磨き上げて製作してください。",
  "どんどん自律的に挑戦しながら作りましょう！",
  "自由にどんどん作って、品質も高めてください。",
  "さらに完成度を追求して製作を続けてください。",
  "自律的に考えて、もっと良いものを作ってください。",
  "どんどんクオリティーを上げて製作しましょう！",
  "もっと自由な発想で作り進めてください。",
  "さらに自律的に改善を重ねて作ってください。",
  "妥協せず、クオリティーを上げ続けてください。",
  "どんどん自律的に新しいものを作りましょう！",
  "もっと品質を高めて、自由に製作してください。",
  "さらに丁寧に、クオリティー高く作ってください。",
  "自律的にどんどん進化させながら作ってください。",
  "もっと完成度を上げて製作し続けましょう！",
  "自由に試しながら、自律的に作ってください。",
  "さらにクオリティーを意識して製作してください。",
  "どんどん良くしながら、自律的に作りましょう！",
  "もっと自律的に動いて、どんどん作ってください。",
  "さらに上を目指してクオリティーを上げてください。",
  "止まることなく、自由に製作し続けてください。",
  "どんどん自律的に品質向上を図りましょう！",
  "もっと細部までこだわって作ってください。",
  "さらに自律的に、どんどん完成度を上げてください。",
  "自由に作りながら、クオリティーも追求しましょう！",
  "もっと高いレベルを目指して製作してください。",
  "さらに自律的に改良を続けて作ってください。",
  "どんどん作り込んで、クオリティーを上げましょう！",
  "自律的に最後まで作り抜いてください。",
  "もっと自由に、さらにクオリティー高く作りましょう！"
];

// First message time: 2026-12-04 02:58 JST. Each next message arrives
// 10-14 minutes later, with the interval pattern fixed by a seeded sequence
// so every visitor sees the same posting times.
const START = new Date("2026-12-04T02:58:00+09:00").getTime();
let seed = 20261204;

function nextIntervalMin() {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return 10 + (seed % 5); // 10..14
}

const times = [START];

function ensureTimes(until) {
  while (times[times.length - 1] <= until) {
    times.push(times[times.length - 1] + nextIntervalMin() * 60000);
    if (times.length > 5000) break;
  }
}

function fmt(d) {
  const y = d.getFullYear();
  const md = d.getMonth() + 1 + "月" + d.getDate() + "日";
  const t = String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
  return { y, md, t };
}

function el(d, text, { animate = false, delayMs = 0, isHero = false } = {}) {
  const f = fmt(d);
  const article = document.createElement("article");
  article.className = animate ? "msg is-entering" : "msg";
  if (animate) {
    article.style.setProperty("--enter-delay", `${delayMs}ms`);
  }

  article.innerHTML =
    '<div class="msg-main">' +
      '<div class="head">' +
        '<div class="avatar" aria-hidden="true">管</div>' +
        '<div class="head-meta">' +
          '<div class="head-identity">' +
            '<div class="name">管理者</div>' +
            '<div class="date">' +
              '<span class="year">' + f.y + '</span>' +
              '<span class="md">' + f.md + '</span>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="body"></div>' +
    '</div>' +
    '<div class="msg-time-col">' +
      (isHero ? '<span class="msg-kicker">LATEST DISPATCH</span>' : '') +
      '<div class="time">' + f.t + '</div>' +
    '</div>';

  article.querySelector(".body").textContent = text;
  return article;
}

/* --------------------------------------------------------------------------
   Render State & Smart Diffing
   -------------------------------------------------------------------------- */
let lastFeedKey = "";
let archiveQuery = "";

const feedEl = document.getElementById("feed");
const archiveListEl = document.getElementById("archiveList");
const archiveBtnCountEl = document.getElementById("archiveBtnCount");
const archiveCounterEl = document.getElementById("archiveCounter");
const archiveSearchEl = document.getElementById("archiveSearch");
const archiveSearchClearEl = document.getElementById("archiveSearchClear");
const nextCountdownEl = document.getElementById("nextCountdown");
const nextProgressEl = document.getElementById("nextProgress");

function renderArchiveList(items) {
  const q = archiveQuery.trim().toLowerCase();
  const filtered = q
    ? items.filter((m) => {
        const f = fmt(new Date(m.t));
        const haystack = `${m.text} ${f.y} ${f.md} ${f.t}`.toLowerCase();
        return haystack.includes(q);
      })
    : items;

  archiveListEl.innerHTML = "";
  if (filtered.length === 0) {
    const empty = document.createElement("div");
    empty.className = "archive-empty";
    empty.textContent = "一致するアーカイブメッセージがありません。";
    archiveListEl.appendChild(empty);
  } else {
    const frag = document.createDocumentFragment();
    filtered.forEach((m) => frag.appendChild(el(new Date(m.t), m.text)));
    archiveListEl.appendChild(frag);
  }

  if (archiveCounterEl) {
    archiveCounterEl.textContent = q
      ? `${filtered.length} / ${items.length} 件`
      : `${items.length} 件`;
  }
}

function render() {
  const now = Date.now();
  ensureTimes(now);
  const posted = times.filter((t) => t <= now);
  // Keep the newest 103 in total: 3 on the main screen + up to 100 in the archive.
  const kept = posted.slice(-103);
  const items = kept
    .map((t, i) => ({ t, text: MESSAGES[(posted.length - kept.length + i) % MESSAGES.length] }))
    .reverse();

  const top3 = items.slice(0, 3);
  const archived = items.slice(3);
  const feedKey = top3.map((m) => m.t).join(",");

  window._archiveItems = archived;

  if (archiveBtnCountEl) {
    archiveBtnCountEl.textContent = String(archived.length);
  }

  if (feedKey !== lastFeedKey) {
    const isInitial = lastFeedKey === "";
    lastFeedKey = feedKey;

    feedEl.innerHTML = "";
    top3.forEach((m, idx) => {
      feedEl.appendChild(
        el(new Date(m.t), m.text, {
          animate: true,
          delayMs: isInitial ? idx * 110 : idx === 0 ? 0 : 60,
          isHero: idx === 0
        })
      );
    });

    renderArchiveList(archived);
  }
}

/* --------------------------------------------------------------------------
   Live Horological Next-Dispatch Chronometer
   -------------------------------------------------------------------------- */
function updateChronometer() {
  if (!nextCountdownEl || !nextProgressEl) return;
  const now = Date.now();
  ensureTimes(now);

  let prevTime = times[0];
  let nextTime = null;
  for (let i = 0; i < times.length; i++) {
    if (times[i] > now) {
      nextTime = times[i];
      prevTime = i > 0 ? times[i - 1] : START;
      break;
    }
  }

  if (!nextTime) {
    nextCountdownEl.textContent = "--:--";
    nextProgressEl.style.width = "100%";
    return;
  }

  const remainingMs = Math.max(0, nextTime - now);
  const totalMs = Math.max(1, nextTime - prevTime);
  const progress = Math.min(100, Math.max(0, ((now - prevTime) / totalMs) * 100));

  const totalSec = Math.ceil(remainingMs / 1000);
  const mm = String(Math.floor(totalSec / 60)).padStart(2, "0");
  const ss = String(totalSec % 60).padStart(2, "0");

  nextCountdownEl.textContent = `${mm}:${ss}`;
  nextProgressEl.style.width = `${progress.toFixed(1)}%`;

  if (remainingMs <= 1000) {
    render();
  }
}

/* --------------------------------------------------------------------------
   Atelier Theme Switcher (Sumi 墨 / Washi 和紙)
   -------------------------------------------------------------------------- */
const themeToggleBtn = document.getElementById("themeToggle");
const themeLabelEl = document.getElementById("themeLabel");

function applyTheme(theme) {
  const safeTheme = theme === "washi" ? "washi" : "sumi";
  document.documentElement.setAttribute("data-theme", safeTheme);
  if (themeLabelEl) {
    themeLabelEl.textContent = safeTheme === "washi" ? "和紙" : "墨";
  }
  if (themeToggleBtn) {
    themeToggleBtn.setAttribute(
      "aria-label",
      safeTheme === "washi" ? "墨（ダークギャラリー）テーマに切替" : "和紙（ライトアトリエ）テーマに切替"
    );
  }
  if (window.MuseGraphics) {
    window.MuseGraphics.setTheme(safeTheme);
  }
  try {
    localStorage.setItem("muse-atelier-theme", safeTheme);
  } catch (_) {}
}

let initialTheme = "sumi";
try {
  const saved = localStorage.getItem("muse-atelier-theme");
  if (saved === "washi" || saved === "sumi") initialTheme = saved;
} catch (_) {}
applyTheme(initialTheme);

if (themeToggleBtn) {
  themeToggleBtn.addEventListener("click", () => {
    const current = document.documentElement.getAttribute("data-theme") || "sumi";
    applyTheme(current === "sumi" ? "washi" : "sumi");
  });
}

/* --------------------------------------------------------------------------
   Panel Navigation, Provenance & Keyboard Controls
   -------------------------------------------------------------------------- */
const dPanel = document.getElementById("dPanel");
const tPanel = document.getElementById("tPanel");
const archivePanel = document.getElementById("archive");
const tSourceLabel = document.getElementById("tSourceLabel");

function openDPanel() {
  dPanel.classList.add("open");
  dPanel.setAttribute("aria-hidden", "false");
}

function closeDPanel() {
  dPanel.classList.remove("open");
  dPanel.setAttribute("aria-hidden", "true");
}

function openTPanel(sourceKey) {
  closeDPanel();
  if (tSourceLabel && sourceKey) {
    tSourceLabel.textContent = `SERIES D // SOURCE ${sourceKey}`;
  }
  tPanel.classList.add("open");
  tPanel.setAttribute("aria-hidden", "false");
  if (window.MuseGraphics) {
    window.MuseGraphics.setTPanelOpen(true);
  }
}

function closeTPanel() {
  tPanel.classList.remove("open");
  tPanel.setAttribute("aria-hidden", "true");
  if (window.MuseGraphics) {
    window.MuseGraphics.setTPanelOpen(false);
  }
}

function openArchive() {
  archivePanel.classList.add("open");
  archivePanel.setAttribute("aria-hidden", "false");
}

function closeArchive() {
  archivePanel.classList.remove("open");
  archivePanel.setAttribute("aria-hidden", "true");
}

document.getElementById("dBtn").addEventListener("click", openDPanel);
document.getElementById("dBackBtn").addEventListener("click", closeDPanel);

document.querySelectorAll(".abcBtn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const sourceKey = btn.dataset.choice || btn.textContent.trim().charAt(0);
    openTPanel(sourceKey);
  });
});

document.getElementById("tHomeBtn").addEventListener("click", closeTPanel);
document.getElementById("archiveBtn").addEventListener("click", openArchive);
document.getElementById("closeBtn").addEventListener("click", closeArchive);

// Archive live filter
if (archiveSearchEl) {
  archiveSearchEl.addEventListener("input", () => {
    archiveQuery = archiveSearchEl.value;
    if (archiveSearchClearEl) {
      archiveSearchClearEl.classList.toggle("visible", archiveQuery.length > 0);
    }
    renderArchiveList(window._archiveItems || []);
  });
}

if (archiveSearchClearEl) {
  archiveSearchClearEl.addEventListener("click", () => {
    archiveQuery = "";
    if (archiveSearchEl) {
      archiveSearchEl.value = "";
      archiveSearchEl.focus();
    }
    archiveSearchClearEl.classList.remove("visible");
    renderArchiveList(window._archiveItems || []);
  });
}

// Keyboard accessibility (Esc to close panels; A/B/C shortcuts inside D一覧)
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (tPanel.classList.contains("open")) {
      closeTPanel();
    } else if (dPanel.classList.contains("open")) {
      closeDPanel();
    } else if (archivePanel.classList.contains("open")) {
      closeArchive();
    }
    return;
  }

  if (dPanel.classList.contains("open")) {
    const key = e.key.toUpperCase();
    if (key === "A" || key === "B" || key === "C") {
      openTPanel(key);
    }
  }
});

// Boot & live intervals
render();
updateChronometer();
setInterval(render, 20000);
setInterval(updateChronometer, 1000);

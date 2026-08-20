console.log("✅ load content.js");

// ==============================
// 📏 WIDTH CONTROL
// ==============================

let currentWidth = 540;
let currentHeight = 600; // 👈 NUEVO

chrome.storage.local.get(["panelWidth", "panelHeight"], (res) => {
  if (res.panelWidth) currentWidth = Number(res.panelWidth);
  if (res.panelHeight) currentHeight = Number(res.panelHeight);

  applySize(); // 👈 unificamos
});

function applySize() {
  const panel = document.querySelector(".page-left");
  if (!panel) return;

  panel.style.border = "3px solid #b0f3";

  panel.style.setProperty("width", currentWidth + "px", "important");
  panel.style.setProperty("height", currentHeight + "px", "important"); // 👈 NUEVO
}

chrome.runtime.onMessage.addListener((msg) => {
  if (msg.type === "SET_SIZE") {
    currentWidth = Number(msg.width);
    currentHeight = Number(msg.height);

    chrome.storage.local.set({
      panelWidth: currentWidth,
      panelHeight: currentHeight,
    });

    applySize();
  }
});

// ==============================
// 📋 DATA EXTRACTION
// ==============================

function getCallData() {
  const get = (sel) => document.querySelector(sel)?.textContent?.trim() || "--";

  return {
    status: get(".sign-icon-status"),
    SN_ID: get(".aicc-user-info-verify .user-info"),
    lineNumber: get(".user-info-name"),
    clientName:
      document.querySelectorAll(".custinfo-content .msg-item")[2]?.querySelector(".item-content")?.textContent.trim() ||
      "--",
    DocumentId: get(".custinfo-content .msg-item .doc-number"),
  };
}

// ==============================
// 📋 COPY SYSTEM (SIN ESTADO VIEJO)
// ==============================

function setupCopyHandlers(doc) {
  const toast = doc.createElement("div");

  toast.style.position = "fixed";
  toast.style.bottom = "10px";
  toast.style.left = "50%";
  toast.style.transform = "translateX(-50%)";
  toast.style.background = "#22c55e";
  toast.style.color = "#fff";
  toast.style.padding = "6px 10px";
  toast.style.borderRadius = "6px";
  toast.style.fontSize = "12px";
  toast.style.opacity = "0";
  toast.style.transition = "opacity 0.3s";

  doc.body.appendChild(toast);

  function showToast(text) {
    toast.textContent = text;
    toast.style.opacity = "1";
    setTimeout(() => (toast.style.opacity = "0"), 1200);
  }

  function copy(text, isPassword = false) {
    const ta = doc.createElement("textarea");
    ta.value = text;
    doc.body.appendChild(ta);
    ta.select();

    try {
      doc.execCommand("copy");
      showToast(isPassword ? "Copiado: ****" : `Copiado: ${text}`);
    } catch (err) {
      console.error("❌ Copy error", err);
    }

    doc.body.removeChild(ta);
  }

  doc.body.addEventListener("click", async (e) => {
    const el = e.target.closest("[data-copy]");
    if (!el) return;

    const value = el.dataset.copy;

    if (value === "__ALL__") {
      const data = getCallData();

      const textAll = `
SN: ${data.SN_ID}
Linea: ${data.lineNumber}
Cliente: ${data.clientName}
DNI: ${data.DocumentId}
`.trim();

      copy(textAll);
      return;
    }

    if (value === "__USER__" || value === "__PASS__") {
      const res = await chrome.storage.local.get(["user_from_storage", "password_of_storage"]);

      const user = res.user_from_storage || "--";
      const pass = res.password_of_storage || "--";

      if (value === "__USER__") copy(user);
      if (value === "__PASS__") copy(pass, true);

      return;
    }

    copy(value);
  });
}

// ==============================
// 📺 PICTURE-IN-PICTURE
// ==============================

let pipWindow = null;

async function openPiP() {
  pipWindow = await documentPictureInPicture.requestWindow({
    width: 280,
    height: 220,
  });

  const doc = pipWindow.document;

  doc.body.style.margin = "0";

  const style = doc.createElement("style");
  style.textContent = `
    body {
      margin: 0;
      background: #0f172a;
      font-family: Arial, sans-serif;
      color: #e2e8f0;
    }

    #pipContent {
      padding: 12px;
      display: flex;
      flex-direction: column;
      gap: 6px;
      font-size: 13px;
    }

    .row {
      padding: 6px 8px;
      background: #1e293b;
      border-radius: 6px;
      cursor: pointer;
    }

    #statusRow {
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 6px 8px;
      border-radius: 6px;
      font-weight: bold;
      cursor: pointer;
    }

    .status-ok {
      background: #16a34a;
      color: #fff;
    }

    .status-idle {
      background: #1e293b;
    }

    hr {
      border: none;
      border-top: 1px solid #334155;
      margin: 6px 0;
    }
  `;
  doc.head.appendChild(style);

  doc.body.innerHTML = `<div id="pipContent"></div>`;

  setupCopyHandlers(doc);

  renderPiP();
}

// ==============================
// 🔄 RENDER PiP (ÚNICO PUNTO)
// ==============================

async function renderPiP() {
  if (!pipWindow) return;

  const doc = pipWindow.document;
  const el = doc.getElementById("pipContent");
  if (!el) return;

  const data = getCallData();

  const res = await chrome.storage.local.get(["user_from_storage", "password_of_storage"]);

  const user = res.user_from_storage || "--";
  const pass = res.password_of_storage || "--";

  el.innerHTML = `
    <div id="statusRow" data-copy="__ALL__">
      📊 Estado: ${data.status} 🧾
    </div>

    <div class="row" data-copy="${data.SN_ID}">🆔 SN: ${data.SN_ID}</div>
    <div class="row" data-copy="${data.lineNumber}">📞 Linea: ${data.lineNumber}</div>
    <div class="row" data-copy="${data.clientName}">👤 Cliente: ${data.clientName}</div>
    <div class="row" data-copy="${data.DocumentId}">🪪 DNI: ${data.DocumentId}</div>

    <hr>

    <div class="row" data-copy="__USER__">💻 Usuario: ${user}</div>
    <div class="row" data-copy="__PASS__">🔑 Password: ${"*".repeat(pass.length)}</div>
  `;

  applyStatusStyle(doc, data.status);

  animateStatus(doc);
}

// ==============================
// 🎨 STATUS + ANIMACIÓN
// ==============================

function applyStatusStyle(doc, status) {
  const el = doc.getElementById("statusRow");
  if (!el) return;

  el.classList.remove("status-ok", "status-idle");

  if (status.toLowerCase() === "disponible") {
    el.classList.add("status-ok");
  } else {
    el.classList.add("status-idle");
  }
}

function animateStatus(doc) {
  const el = doc.getElementById("statusRow");
  if (!el) return;

  el.style.transition = "transform 0.05s";
  el.style.transform = "translateX(-4px)";
  setTimeout(() => (el.style.transform = "translateX(4px)"), 50);
  setTimeout(() => (el.style.transform = "translateX(0)"), 100);
}

// ==============================
// 🔄 LIVE UPDATE (SPA FIX)
// ==============================

const targets = {
  number: { selector: ".user-info-name", node: null, observer: null, last: null },
  status: { selector: ".sign-icon-status", node: null, observer: null, last: null },
};

setTimeout(() => {
  Object.keys(targets).forEach((key) => {
    const node = document.querySelector(targets[key].selector);
    if (node) connectTarget(key, node);
  });
}, 1000);

function connectTarget(key, node) {
  const t = targets[key];

  if (t.observer) t.observer.disconnect();

  t.node = node;
  t.last = node.textContent.trim();

  t.observer = new MutationObserver(() => {
    const newValue = node.textContent.trim();

    if (!newValue || newValue === t.last) return;

    t.last = newValue;

    console.log(`🔄 Cambio en ${key}:`, newValue);

    renderPiP(); // 🔥 FIX REAL
  });

  t.observer.observe(node, {
    childList: true,
    subtree: true,
    characterData: true,
  });
}

let ticking = false;

const app = document.querySelector("#app");

if (app) {
  new MutationObserver(() => {
    if (ticking) return;
    ticking = true;

    requestAnimationFrame(() => {
      Object.keys(targets).forEach((key) => {
        const t = targets[key];
        const node = document.querySelector(t.selector);

        if (node && node !== t.node) {
          console.log(`♻️ Nuevo nodo: ${key}`);
          connectTarget(key, node);
        }
      });

      applySize();
      ticking = false;
    });
  }).observe(app, {
    childList: true,
    subtree: true,
  });
}

// ==============================
// 📡 DETECCIÓN "FIBRA ÓPTICA" (claroterecomienda.com.pe)
// ==============================

(function fibraOpticaWatcher() {
  const TARGET_HOST = "claroterecomienda.com.pe";
  const TARGET_PATH = "consultaoferta";
  const KEYWORD = "fibra optica";
  const LOG = (...args) => console.log("[FGP-Fibra]", ...args);

  // Si ni siquiera es el dominio correcto, no hacemos nada en absoluto
  if (!location.hostname.includes(TARGET_HOST)) return;

  LOG("content script cargado en:", location.href);

  function isTargetPage() {
    return location.pathname.toLowerCase().includes(TARGET_PATH);
  }

  let alreadyShown = false;
  let modalEl = null;
  let scanTimeout = null;

  function normalize(text) {
    return (text || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, ""); // quita tildes (Óptica -> optica)
  }

  function closeModal() {
    if (modalEl) {
      modalEl.remove();
      modalEl = null;
    }
  }

  function showFibraModal() {
    if (modalEl) return; // ya está visible

    const overlay = document.createElement("div");
    overlay.id = "fgp-fibra-overlay";

    overlay.innerHTML = `
      <div id="fgp-fibra-modal" role="alertdialog" aria-live="assertive">
        <div class="fgp-fibra-icon">📡</div>
        <h2>¡Fibra Óptica detectada!</h2>
        <p>Se encontró la palabra <strong>"Fibra Óptica"</strong> en la oferta consultada.</p>
        <button id="fgp-fibra-close" type="button">Entendido</button>
      </div>
    `;

    document.body.appendChild(overlay);
    modalEl = overlay;

    overlay.querySelector("#fgp-fibra-close").addEventListener("click", closeModal);
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) closeModal();
    });
  }

  function scanForFibra() {
    if (!isTargetPage()) {
      LOG("ruta actual no es consultaoferta, se omite escaneo:", location.pathname);
      return;
    }

    if (!document.body) return;

    const bodyText = normalize(document.body.innerText);
    const found = bodyText.includes(KEYWORD);

    LOG("escaneando... ¿encontrado?", found);

    if (found && !alreadyShown) {
      alreadyShown = true;
      LOG("✅ 'Fibra Óptica' detectada, mostrando modal");
      showFibraModal();
    }

    // Si la oferta cambia y ya no aparece la palabra, permite volver a detectar
    if (!found && alreadyShown) {
      alreadyShown = false;
    }
  }

  function scheduleScan(delay = 300) {
    clearTimeout(scanTimeout);
    scanTimeout = setTimeout(scanForFibra, delay);
  }

  // Escaneo inicial (con delay porque la página carga resultados dinámicamente)
  scheduleScan(1000);

  // La página consulta ofertas vía AJAX/SPA, así que observamos cambios en el DOM.
  // Observamos documentElement (no solo body) por si Angular reemplaza <app-root>.
  function startObserver() {
    if (!document.body) {
      // El body aún no existe (script corriendo muy temprano); reintentamos
      setTimeout(startObserver, 100);
      return;
    }

    const fibraObserver = new MutationObserver(() => scheduleScan(300));

    fibraObserver.observe(document.documentElement || document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });

    LOG("MutationObserver activo");
  }

  startObserver();

  // Angular usa el History API para navegar sin recargar la página completa.
  // Interceptamos pushState/replaceState + popstate para re-evaluar la ruta
  // y volver a escanear cuando el usuario navega a /consultaoferta sin refrescar.
  ["pushState", "replaceState"].forEach((fnName) => {
    const original = history[fnName];
    history[fnName] = function (...args) {
      const result = original.apply(this, args);
      LOG(`history.${fnName} ->`, location.pathname);
      scheduleScan(400);
      return result;
    };
  });

  window.addEventListener("popstate", () => {
    LOG("popstate ->", location.pathname);
    scheduleScan(400);
  });
})();

// ==============================
// 📩 MESSAGES
// ==============================

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === "OPEN_PIP") openPiP();

  if (msg.type === "GET_DATA") {
    const data = getCallData();

    const text = `
SN ${data.SN_ID}
Linea: ${data.lineNumber}
Cliente: ${data.clientName}
DNI: ${data.DocumentId}
`.trim();

    sendResponse({ text });
    return true;
  }
});

// ==============================
// ⏱️ AUTO REFRESH PiP
// ==============================

// setInterval(() => {
//   if (pipWindow && !pipWindow.closed) {
//     renderPiP();
//   }
// }, 1000);

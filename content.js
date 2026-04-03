console.log("✅ load content.js");

// ==============================
// 📏 WIDTH CONTROL
// ==============================

let currentWidth = 540;

chrome.storage.local.get(["panelWidth"], (res) => {
  if (res.panelWidth) {
    currentWidth = Number(res.panelWidth);
    applyWidth();
  }
});

function applyWidth() {
  const panel = document.querySelector(".page-left");
  if (!panel) return;

  panel.style.border = "3px solid #b0f3";
  panel.style.setProperty("width", currentWidth + "px", "important");
}

chrome.runtime.onMessage.addListener((msg) => {
  if (msg.type === "SET_WIDTH") {
    currentWidth = Number(msg.width);
    chrome.storage.local.set({ panelWidth: currentWidth });
    applyWidth();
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

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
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
// 📺 PICTURE-IN-PICTURE (PiP)
// ==============================

let pipWindow = null;

async function openPiP() {
  const data = getCallData();

  chrome.storage.local.get(["user_from_storage", "password_of_storage"], async (res) => {
    const user = res.user_from_storage || "--";
    const pass = res.password_of_storage || "--";

    pipWindow = await documentPictureInPicture.requestWindow({
      width: 280,
      height: 200,
    });

    const doc = pipWindow.document;

    // 🔹 RESET
    doc.body.style.margin = "0";

    // 🔹 ESTILOS (PRO)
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
      }

      .label {
        opacity: 0.7;
      }

      .value {
        font-weight: normal;
      }

      #statusRow {
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 6px 8px;
        border-radius: 6px;
        font-weight: bold;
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

    // 🔹 HTML limpio
    doc.body.innerHTML = `
      <div id="pipContent">
        <div id="statusRow">${data.status}</div>

        <div class="row"><span class="label">SN:</span> <span class="value">${data.SN_ID}</span></div>
        <div class="row"><span class="label">Linea:</span> <span class="value">${data.lineNumber}</span></div>
        <div class="row"><span class="label">Cliente:</span> <span class="value">${data.clientName}</span></div>
        <div class="row"><span class="label">DNI:</span> <span class="value">${data.DocumentId}</span></div>

        <hr>

        <div class="row"><span class="label">Usuario:</span> <span class="value">${user}</span></div>
        <div class="row"><span class="label">Password:</span> <span class="value">${"*".repeat(pass.length)}</span></div>
      </div>
    `;

    applyStatusStyle(doc, data.status);
  });
}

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

chrome.runtime.onMessage.addListener((msg) => {
  if (msg.type === "OPEN_PIP") {
    openPiP();
  }
});

// ==============================
// 🔄 LIVE UPDATE (SPA - VUE FIX)
// ==============================

let currentTarget = null;
let innerObserver = null;
let lastValue = null;

// 🔹 Cuando cambia el número
function onChange(value) {
  console.log("🔄 Cambio detectado:", value);
  updatePiP();
}

// 🔹 Conectar observer al nodo dinámico
function connect(node) {
  if (innerObserver) innerObserver.disconnect();

  currentTarget = node;
  lastValue = node.textContent.trim();

  innerObserver = new MutationObserver(() => {
    const newValue = node.textContent.trim();

    if (newValue !== lastValue) {
      lastValue = newValue;
      onChange(newValue);
    }
  });

  innerObserver.observe(node, {
    childList: true,
    subtree: true,
    characterData: true,
  });

  console.log("✅ Observando nodo");
}

// 🔹 Observer principal (solo #app)
const app = document.querySelector("#app");

if (app) {
  new MutationObserver(() => {
    const node = document.querySelector(".user-info-name");

    if (node && node !== currentTarget) {
      console.log("♻️ Nodo nuevo detectado");
      connect(node);
    }

    applyWidth(); // mantiene el ancho en SPA
  }).observe(app, {
    childList: true,
    subtree: true,
  });
}

// 🔹 Inicial
const initial = document.querySelector(".user-info-name");
if (initial) connect(initial);

// ==============================
// 🔄 UPDATE PiP
// ==============================

function updatePiP() {
  if (!pipWindow) return;

  const data = getCallData();
  const el = pipWindow.document.getElementById("pipContent");
  if (!el) return;

  el.innerHTML = `
    <div id="statusRow">📊 Estado: <span id="statusText">${data.status}</span></div>
    <div>🧾 SN: ${data.SN_ID}</div>
    <div>📞 Linea: ${data.lineNumber}</div>
    <div>👤 Cliente: ${data.clientName}</div>
    <div>🆔 DNI: ${data.DocumentId}</div>
  `;
}

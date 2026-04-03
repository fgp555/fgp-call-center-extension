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

function setupCopyHandlers(doc, data, user, pass) {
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

  // 🔹 Click handler global
  doc.body.addEventListener("click", (e) => {
    const el = e.target.closest("[data-copy]");
    if (!el) return;

    const value = el.dataset.copy;

    if (value === "__ALL__") {
      const textAll = `
SN: ${data.SN_ID}
Linea: ${data.lineNumber}
Cliente: ${data.clientName}
DNI: ${data.DocumentId}
`.trim();

      copy(textAll);
      return;
    }

    const isPassword = value === pass;
    copy(value, isPassword);
  });
}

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
  <div id="pipContent" style="padding:12px;color:#e2e8f0;font-size:13px;display:flex;flex-direction:column;gap:6px;">
    
    <div id="statusRow" data-copy="__ALL__" style="cursor:pointer;">
      📊 Estado: ${data.status} 🧾
    </div>

    <div class="row" data-copy="${data.SN_ID}" style="cursor:pointer;">🆔 SN: ${data.SN_ID}</div>
    <div class="row" data-copy="${data.lineNumber}" style="cursor:pointer;">📞 Linea: ${data.lineNumber}</div>
    <div class="row" data-copy="${data.clientName}" style="cursor:pointer;">👤 Cliente: ${data.clientName}</div>
    <div class="row" data-copy="${data.DocumentId}" style="cursor:pointer;">🪪 DNI: ${data.DocumentId}</div>

    <hr>

    <div class="row" data-copy="${user}" style="cursor:pointer;">💻 Usuario: ${user}</div>
    <div class="row" data-copy="${pass}" style="cursor:pointer;">🔑 Password: ${"*".repeat(pass.length)}</div>

  </div>
`;

    setupCopyHandlers(doc, data, user, pass);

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

const targets = {
  number: {
    selector: ".user-info-name",
    node: null,
    observer: null,
    last: null,
  },
  status: {
    selector: ".sign-icon-status",
    node: null,
    observer: null,
    last: null,
  },
};

// 🔹 inicializar observers al cargar
setTimeout(() => {
  Object.keys(targets).forEach((key) => {
    const node = document.querySelector(targets[key].selector);
    if (node) {
      connectTarget(key, node);
    }
  });
}, 1000);

function connectTarget(key, node) {
  const t = targets[key];

  // 🔹 limpiar observer anterior
  if (t.observer) {
    t.observer.disconnect();
    t.observer = null;
  }

  t.node = node;
  t.last = node.textContent.trim();

  t.observer = new MutationObserver(() => {
    const newValue = node.textContent.trim();

    // 🔹 evita ejecuciones innecesarias
    if (!newValue || newValue === t.last) return;

    t.last = newValue;

    console.log(`🔄 Cambio en ${key}:`, newValue);

    updatePiP();
  });

  t.observer.observe(node, {
    childList: true,
    subtree: true,
    characterData: true,
  });

  console.log(`✅ Observando ${key}`);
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
          console.log(`♻️ Nuevo nodo detectado: ${key}`);
          connectTarget(key, node);
        }
      });

      applyWidth();

      ticking = false;
    });
  }).observe(app, {
    childList: true,
    subtree: true,
  });
}

// ==============================
// 🔄 UPDATE PiP
// ==============================

function updatePiP() {
  if (!pipWindow) return;

  const doc = pipWindow.document;
  const data = getCallData();

  const el = doc.getElementById("pipContent");
  if (!el) return;

  el.innerHTML = `
  <div id="statusRow" data-copy="__ALL__" style="cursor:pointer;">
    📊 Estado: ${data.status} 🧾
  </div>

  <div class="row" data-copy="${data.SN_ID}" style="cursor:pointer;">🆔 SN: ${data.SN_ID}</div>
  <div class="row" data-copy="${data.lineNumber}" style="cursor:pointer;">📞 Linea: ${data.lineNumber}</div>
  <div class="row" data-copy="${data.clientName}" style="cursor:pointer;">👤 Cliente: ${data.clientName}</div>
  <div class="row" data-copy="${data.DocumentId}" style="cursor:pointer;">🪪 DNI: ${data.DocumentId}</div>
`;

  applyStatusStyle(doc, data.status);

  // 🔹 pequeña animación
  const statusRow = doc.getElementById("statusRow");
  if (statusRow) {
    statusRow.style.transition = "transform 0.05s";
    statusRow.style.transform = "translateX(-4px)";
    setTimeout(() => (statusRow.style.transform = "translateX(4px)"), 50);
    setTimeout(() => (statusRow.style.transform = "translateX(0)"), 100);
  }
}

console.log("✅ load content.js");

// Default width (used if nothing is stored)
let currentWidth = 540;

// 🔹 Load saved width from Chrome storage
chrome.storage.local.get(["panelWidth"], (res) => {
  if (res.panelWidth) {
    currentWidth = Number(res.panelWidth);
    applyWidth();
  }
});

// Apply width to the main panel
const applyWidth = () => {
  const panel = document.querySelector(".page-left");

  // Exit if panel is not found (page not ready yet)
  if (!panel) return;

  // Debug border (visual feedback)
  panel.style.border = "3px solid red";

  // Force width with !important to override site styles
  panel.style.setProperty("width", currentWidth + "px", "important");
};

// Listen for messages from popup
chrome.runtime.onMessage.addListener((msg) => {
  console.log("📩 message received:", msg);

  if (msg.type === "SET_WIDTH") {
    currentWidth = Number(msg.width);

    // Save updated width
    chrome.storage.local.set({ panelWidth: currentWidth });

    applyWidth();
  }
});

// Observe DOM changes (useful for Vue / dynamic reloads)
const observer = new MutationObserver(applyWidth);
observer.observe(document.body, { childList: true, subtree: true });

// Initial execution
applyWidth();

// ==============================
// 📋 COPY DATA FEATURE
// ==============================

function getCallData() {
  const get = (sel) => document.querySelector(sel)?.textContent?.trim() || "--";

  const rows = [...document.querySelectorAll(".custinfo-content")];

  return {
    // number: get(".user-info-name"),
    number: get("[data-v-19f91420].user-info-name"),

    status: get(".sign-icon-status"),

    caseId: get(".aicc-user-info-verify .user-info"),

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
Estado: ${data.status}

NS: ${data.caseId}
Linea: ${data.number}
Cliente: ${data.clientName}
DNI: ${data.DocumentId}

`.trim();

    sendResponse({ text }); // <-- esto es clave
    return true; // <-- mantiene el canal abierto para respuesta asíncrona
  }
});

// ==============================
// 📺 PICTURE-IN-PICTURE (PiP)
// ==============================

function copyToClipboard(text) {
  if (document.hasFocus()) {
    navigator.clipboard
      .writeText(text)
      .then(() => {
        console.log("📋 Copiado:", text);
      })
      .catch((err) => {
        console.warn("❌ Clipboard API falló, usando fallback", err);
        fallbackCopy(text);
      });
  } else {
    fallbackCopy(text);
  }
}

function fallbackCopy(text) {
  const ta = pipWindow.document.createElement("textarea");
  ta.value = text;
  pipWindow.document.body.appendChild(ta);
  ta.select();
  pipWindow.document.execCommand("copy");
  pipWindow.document.body.removeChild(ta);
  console.log("📋 Copiado con fallback:", text);
}

function item(text, style = "") {
  return `
    <div 
      style="cursor:pointer; ${style}"
      onclick="copyToClipboard('${text}')"
      title="Click para copiar"
    >
      ${text}
    </div>
  `;
}

let pipWindow = null;

async function openPiP() {
  const data = getCallData();

  pipWindow = await documentPictureInPicture.requestWindow({
    width: 280,
    height: 170,
  });

  const doc = pipWindow.document;
  doc.body.style.margin = "0";
  doc.body.style.background = "#0f172a";
  doc.body.style.fontFamily = "Arial";

  // Insertar estilos globales para PiP
  const style = doc.createElement("style");
  style.textContent = `
    #pipContent {
      padding: 12px;
      color: #e2e8f0;
      font-family: Arial, sans-serif;
      font-size: 13px;
      line-height: 1.5;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .copy {
      cursor: pointer;
      padding: 6px 8px;
      background: #1e293b;
      border-radius: 6px;
      display: flex;
      align-items: center;
      gap: 6px;
      transition: background 0.2s;
    }

    .copy:hover {
      background: #334155;
    }

    #copyToast {
      position: fixed;
      bottom: 10px;
      left: 50%;
      transform: translateX(-50%);
      background: #22c55e;
      color: white;
      padding: 6px 12px;
      border-radius: 6px;
      font-size: 12px;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.3s;
    }
  `;
  doc.head.appendChild(style);

  // Contenido PiP solo con los 5 campos
  // Contenido PiP solo con los 5 campos
  doc.body.innerHTML = `
  <div id="pipContent">
    <div class="copy" id="statusItem" data-text="${data.status}" title="Click para copiar">
      📊 Estado: <span style="font-weight: normal;">${data.status}</span>
    </div>
    <div class="copy" data-text="${data.caseId}" title="Click para copiar">🧾 NS: <span style="font-weight: normal;">${data.caseId}</span></div>
    <div class="copy" data-text="${data.number}" title="Click para copiar">📞 Linea: <span style="font-weight: normal;">${data.number}</span></div>
    <div class="copy" data-text="${data.clientName}" title="Click para copiar">👤 Cliente: <span style="font-weight: normal;">${data.clientName}</span></div>
    <div class="copy" data-text="${data.DocumentId}" title="Click para copiar">🆔 DNI: <span style="font-weight: normal;">${data.DocumentId}</span></div>
  </div>

  <!-- Toast único -->
  <div id="copyToast"></div>
`;

  // Cambiar color de fondo del estado según valor
  const statusItem = doc.getElementById("statusItem");
  if (data.status.toLowerCase() === "disponible") {
    statusItem.style.background = "#16a34a"; // verde
    statusItem.style.color = "#fff";
  } else {
    statusItem.style.background = "#1e293b"; // azul predeterminado
    statusItem.style.color = "#e2e8f0";
  }

  const toast = doc.getElementById("copyToast");

  // Función de copiar dentro del PiP
  pipWindow.copyToClipboard = (text) => {
    const ta = doc.createElement("textarea");
    ta.value = text;
    doc.body.appendChild(ta);
    ta.select();

    try {
      const successful = doc.execCommand("copy");
      if (successful) {
        console.log("📋 Copiado desde PiP:", text);
        toast.textContent = `Copiado: ${text}`;
        toast.style.opacity = 1;

        setTimeout(() => {
          toast.style.opacity = 0;
        }, 1500);
      }
    } catch (err) {
      console.error("❌ No se pudo copiar:", err);
    }

    doc.body.removeChild(ta);
  };

  // Delegación de click para copiar
  doc.body.addEventListener("click", (e) => {
    const el = e.target.closest(".copy");
    if (!el) return;
    pipWindow.copyToClipboard(el.dataset.text);
  });
}

// Listen for PiP trigger from popup
chrome.runtime.onMessage.addListener((msg) => {
  if (msg.type === "OPEN_PIP") {
    openPiP();
  }
});

// ==============================
// 🔄 LIVE UPDATE (every 1s)
// ==============================

// Keeps PiP number updated if it changes dynamically
let lastNumber = null;

// Observa cambios SOLO en .user-info-name
function observeUserChange() {
  const target = document.querySelector(".user-info-name");

  if (!target) {
    // Reintenta si aún no existe (SPA / Vue)
    setTimeout(observeUserChange, 500);
    return;
  }

  lastNumber = target.textContent.trim();

  const observer = new MutationObserver(() => {
    const newNumber = target.textContent.trim();

    if (newNumber !== lastNumber) {
      console.log("🔄 Número cambió:", newNumber);

      lastNumber = newNumber;
      updatePiP();
    }
  });

  observer.observe(target, {
    childList: true,
    subtree: true,
    characterData: true,
  });
}

// Función separada para actualizar PiP
function updatePiP() {
  if (!pipWindow) return;

  const data = getCallData();
  const el = pipWindow.document.getElementById("pipContent");

  if (!el) return;

  el.innerHTML = `
    <div style="font-size:16px;font-weight:bold;">
      ${data.number}
    </div>

    <div>📊 ${data.status}</div>

    <hr style="border-color:#334155;">

    <div>🧾 ${data.caseId}</div>
    <div>👤 ${data.clientName}</div>

    <hr style="border-color:#334155;">

    <div>📞 ${data.stats[0]}</div>
    <div>⏱ ${data.stats[1]}</div>
    <div>⏳ ${data.stats[2]}</div>
  `;
}

// Iniciar observer
observeUserChange();

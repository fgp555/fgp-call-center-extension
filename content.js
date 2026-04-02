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
  panel.style.border = "3px solid #b0f3";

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
    status: get(".sign-icon-status"),
    NS_ID: get(".aicc-user-info-verify .user-info"),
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
NS: ${data.NS_ID}
Linea: ${data.lineNumber}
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

  chrome.storage.local.get(["user_from_storage", "password_of_storage"], async (res) => {
    const user = res.user_from_storage || "--";
    const pass = res.password_of_storage || "--";

    // Abrir ventana PiP
    pipWindow = await documentPictureInPicture.requestWindow({
      width: 280,
      height: 200,
    });

    const doc = pipWindow.document;
    doc.body.style.margin = "0";
    doc.body.style.background = "#0f172a";
    doc.body.style.fontFamily = "Arial";

    // Estilos globales
    const style = doc.createElement("style");
    style.textContent = `
      #pipContent { padding: 12px; color: #e2e8f0; font-family: Arial, sans-serif; font-size: 13px; line-height: 1.5; display: flex; flex-direction: column; gap: 6px; }
      .copy, #copyAllBtn { cursor: pointer; padding: 6px 8px; background: #1e293b; border-radius: 6px; display: flex; align-items: center; gap: 6px; transition: background 0.2s; }
      .copy:hover, #copyAllBtn:hover { background: #334155; }
      #copyAllBtn { font-weight: bold; padding: 4px 6px; justify-content: center; width: 28px; height: 28px; font-size: 14px; }
      #statusRow { display: flex; align-items: center; gap: 8px; padding: 6px 8px; border-radius: 6px; transition: background 0.2s; }
      #copyToast { position: fixed; bottom: 10px; left: 50%; transform: translateX(-50%); background: #22c55e; color: white; padding: 6px 12px; border-radius: 6px; font-size: 12px; opacity: 0; pointer-events: none; transition: opacity 0.3s; }
    `;
    doc.head.appendChild(style);

    // Contenido del PiP
    doc.body.innerHTML = `
      <div id="pipContent">
        <div id="statusRow">
          <div id="copyAllBtn" title="Copiar todo">📋</div>
          <span>📊 Estado: <span id="statusText" style="font-weight: normal;">${data.status}</span></span>
        </div>
        <div class="copy" data-text="${data.NS_ID}" title="Click para copiar">🧾 NS: <span style="font-weight: normal;">${data.NS_ID}</span></div>
        <div class="copy" data-text="${data.lineNumber}" title="Click para copiar">📞 Linea: <span style="font-weight: normal;">${data.lineNumber}</span></div>
        <div class="copy" data-text="${data.clientName}" title="Click para copiar">👤 Cliente: <span style="font-weight: normal;">${data.clientName}</span></div>
        <div class="copy" data-text="${data.DocumentId}" title="Click para copiar">🆔 DNI: <span style="font-weight: normal;">${data.DocumentId}</span></div>
        <hr>
        <div class="copy" data-text="${user}" title="Click para copiar">💻 Usuario: <span style="font-weight: normal;">${user}</span></div>
        <div class="copy" data-text="${pass}" title="Click para copiar">🔑 Password: <span style="font-weight: normal;">${"*".repeat(pass.length)}</span></div>
      </div>
      <div id="copyToast"></div>
    `;

    // Colores según estado
    const statusRow = doc.getElementById("statusRow");
    const statusText = doc.getElementById("statusText");
    if (data.status.toLowerCase() === "disponible") {
      statusRow.style.background = "#16a34a";
      statusText.style.color = "#fff";
    } else {
      statusRow.style.background = "#1e293b";
      statusText.style.color = "#e2e8f0";
    }

    const toast = doc.getElementById("copyToast");

    // Función copiar al portapapeles
    // Función copiar al portapapeles con toast seguro
    pipWindow.copyToClipboard = (text, isPassword = false) => {
      const ta = doc.createElement("textarea");
      ta.value = text; // sigue copiando el valor real
      doc.body.appendChild(ta);
      ta.select();

      try {
        const successful = doc.execCommand("copy");
        if (successful) {
          // Si es password, mostrar asteriscos en el toast
          const toastText = isPassword ? "Copiado: ****" : `Copiado: ${text}`;
          toast.textContent = toastText;
          toast.style.opacity = 1;
          setTimeout(() => (toast.style.opacity = 0), 1500);
        }
      } catch (err) {
        console.error("❌ No se pudo copiar:", err);
      }

      doc.body.removeChild(ta);
    };

    doc.body.addEventListener("click", (e) => {
      const el = e.target.closest(".copy");
      if (el) {
        // Detecta si es la línea de password
        const isPassword = el.dataset.text === pass;
        pipWindow.copyToClipboard(el.dataset.text, isPassword);
      }

      const allBtn = e.target.closest("#copyAllBtn");
      if (allBtn) {
        const textAll = `
NS: ${data.NS_ID}
Linea: ${data.lineNumber}
Cliente: ${data.clientName}
DNI: ${data.DocumentId}
    `.trim();
        // Aquí opcionalmente puedes ocultar el password en el toast
        pipWindow.copyToClipboard(textAll, true);
      }
    });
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

      // 🔹 Animación / efecto cuando cambia el número
      const statusEl = document.querySelector(".sign-icon-status");
      if (statusEl) {
        // Cambiar temporalmente a "Disponible" y color verde
        statusEl.textContent = "Disponible";
        const pointEl = document.getElementById("statusPoint");
        if (pointEl) pointEl.style.background = "rgb(59, 212, 88)";

        // Animación de vibración
        statusEl.style.transition = "transform 0.1s";
        statusEl.style.transform = "translateX(-5px)";
        setTimeout(() => (statusEl.style.transform = "translateX(5px)"), 100);
        setTimeout(() => (statusEl.style.transform = "translateX(0)"), 200);
      }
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

  // Actualiza el contenido
  el.innerHTML = `
    <div id="statusRow">
      <div id="copyAllBtn" title="Copiar todo">📋</div>
      <span>📊 Estado: <span id="statusText" style="font-weight: normal;">${data.status}</span></span>
    </div>

    <div class="copy" data-text="${data.NS_ID}" title="Click para copiar">🧾 NS: <span style="font-weight: normal;">${data.NS_ID}</span></div>
    <div class="copy" data-text="${data.lineNumber}" title="Click para copiar">📞 Linea: <span style="font-weight: normal;">${data.lineNumber}</span></div>
    <div class="copy" data-text="${data.clientName}" title="Click para copiar">👤 Cliente: <span style="font-weight: normal;">${data.clientName}</span></div>
    <div class="copy" data-text="${data.DocumentId}" title="Click para copiar">🆔 DNI: <span style="font-weight: normal;">${data.DocumentId}</span></div>
  `;

  const statusRow = pipWindow.document.getElementById("statusRow");
  const statusText = pipWindow.document.getElementById("statusText");

  // Forzar que siempre sea Disponible al cambiar número
  statusText.textContent = "Disponible";
  statusRow.style.background = "#16a34a";
  statusText.style.color = "#fff";

  // 🔹 Animación de vibración
  statusRow.style.transition = "transform 0.05s";
  statusRow.style.transform = "translateX(-5px)";
  setTimeout(() => (statusRow.style.transform = "translateX(5px)"), 50);
  setTimeout(() => (statusRow.style.transform = "translateX(0)"), 100);
}

// Iniciar observer
observeUserChange();

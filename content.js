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

  const rows = [...document.querySelectorAll(".row")];

  return {
    number: get(".user-info-name"),
    status: get(".sign-icon-status"),

    caseId: get(".card .title"), // 👉 #1774551627-395029

    clientName: rows.find((r) => r.textContent.includes("Nombre"))?.lastElementChild?.textContent.trim() || "--",

    clientId: rows.find((r) => r.textContent.includes("ID"))?.lastElementChild?.textContent.trim() || "--",

    clientType: rows.find((r) => r.textContent.includes("Tipo"))?.lastElementChild?.textContent.trim() || "--",

    stats: [...document.querySelectorAll(".information_style")].map((el) => el.textContent.trim()),
  };
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === "GET_DATA") {
    const data = getCallData();

    const text = `
📞 Número: ${data.number}
📊 Estado: ${data.status}

🧾 Caso: ${data.caseId}

👤 Cliente: ${data.clientName}
🆔 ID: ${data.clientId}
📦 Tipo: ${data.clientType}

📈 Llamadas activas: ${data.stats[0]}
⏱ Duración promedio: ${data.stats[1]}
⏳ En espera: ${data.stats[2]}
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

  // ✅ función dentro del PiP con preview
  pipWindow.copyToClipboard = (text) => {
    // Crear textarea temporal para copiar
    const ta = pipWindow.document.createElement("textarea");
    ta.value = text;
    pipWindow.document.body.appendChild(ta);
    ta.select();

    try {
      const successful = pipWindow.document.execCommand("copy");
      if (successful) {
        console.log("📋 Copiado desde PiP:", text); // feedback en consola

        // 🔹 Toast temporal
        const toast = pipWindow.document.createElement("div");
        toast.textContent = "Copiado ✔";
        toast.style.position = "fixed";
        toast.style.bottom = "10px";
        toast.style.right = "10px";
        toast.style.background = "#22c55e";
        toast.style.color = "white";
        toast.style.padding = "5px 10px";
        toast.style.borderRadius = "6px";
        pipWindow.document.body.appendChild(toast);
        setTimeout(() => toast.remove(), 1000);

        // 🔹 Preview permanente
        let preview = pipWindow.document.getElementById("copyPreview");
        if (!preview) {
          preview = pipWindow.document.createElement("div");
          preview.id = "copyPreview";
          preview.style.position = "fixed";
          preview.style.top = "10px";
          preview.style.right = "10px";
          preview.style.background = "#1e293b";
          preview.style.color = "white";
          preview.style.padding = "5px 10px";
          preview.style.borderRadius = "6px";
          preview.style.fontSize = "12px";
          preview.style.maxWidth = "260px";
          preview.style.overflow = "hidden";
          preview.style.textOverflow = "ellipsis";
          pipWindow.document.body.appendChild(preview);
        }

        // Actualizar preview
        preview.textContent = `Copiado: ${text}`;
      }
    } catch (err) {
      console.error("❌ No se pudo copiar:", err);
    }

    // Eliminar textarea temporal
    pipWindow.document.body.removeChild(ta);
  };

  doc.body.innerHTML = `
    <div id="pipContent" style="
      padding: 10px;
      color: white;
      font-size: 12px;
      line-height: 1.4;
    ">

      <div class="copy" data-text="${data.number}" style="font-size:16px;font-weight:bold;cursor:pointer;">
        ${data.number}
      </div>

      <div class="copy" data-text="${data.status}" style="cursor:pointer;">
        📊 ${data.status}
      </div>

      <hr style="border-color:#334155;">

      <div class="copy" data-text="${data.caseId}" style="cursor:pointer;">
        🧾 ${data.caseId}
      </div>

      <div class="copy" data-text="${data.clientName}" style="cursor:pointer;">
        👤 ${data.clientName}
      </div>

      <hr style="border-color:#334155;">

      <div class="copy" data-text="${data.stats[0]}" style="cursor:pointer;">
        📞 ${data.stats[0]}
      </div>

      <div class="copy" data-text="${data.stats[1]}" style="cursor:pointer;">
        ⏱ ${data.stats[1]}
      </div>

      <div class="copy" data-text="${data.stats[2]}" style="cursor:pointer;">
        ⏳ ${data.stats[2]}
      </div>

    </div>
  `;

  // ✅ EVENT DELEGATION (clave)
  doc.body.addEventListener("click", (e) => {
    const el = e.target.closest(".copy");
    if (!el) return;

    const text = el.dataset.text;
    pipWindow.copyToClipboard(text); // ahora usa execCommand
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

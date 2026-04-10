console.log("✅ load default_popup.js");

// ==============================
// 🎛️ ELEMENT REFERENCES
// ==============================
const widthRange = document.getElementById("widthRange");
const heightRange = document.getElementById("heightRange");

const valueW = document.getElementById("valueW");
const valueH = document.getElementById("valueH");

const copyBtn = document.getElementById("copyBtn");
const pipBtn = document.getElementById("pipBtn");

const userInput = document.getElementById("userInput");
const passInput = document.getElementById("passInput");
const saveUserPassBtn = document.getElementById("saveUserPassBtn");

// ==============================
// 💾 LOAD SAVED DATA
// ==============================
chrome.storage.local.get(["panelWidth", "panelHeight", "user_from_storage", "password_of_storage"], (res) => {
  if (res.panelWidth) {
    widthRange.value = res.panelWidth;
    valueW.textContent = res.panelWidth;
  }

  if (res.panelHeight) {
    heightRange.value = res.panelHeight;
    valueH.textContent = res.panelHeight;
  }

  if (res.user_from_storage) userInput.value = res.user_from_storage;
  if (res.password_of_storage) passInput.value = res.password_of_storage;
});

// ==============================
// 📏 SIZE HANDLER (WIDTH + HEIGHT)
// ==============================
async function updateSize() {
  const width = widthRange.value;
  const height = heightRange.value;

  valueW.textContent = width;
  valueH.textContent = height;

  chrome.storage.local.set({
    panelWidth: width,
    panelHeight: height,
  });

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  try {
    await chrome.tabs.sendMessage(tab.id, {
      type: "SET_SIZE",
      width,
      height,
    });
  } catch (err) {
    console.warn("❌ No content script in this page");
  }
}

widthRange.addEventListener("input", updateSize);
heightRange.addEventListener("input", updateSize);

// ==============================
// 📋 COPY DATA BUTTON
// ==============================
copyBtn.addEventListener("click", async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  try {
    const response = await chrome.tabs.sendMessage(tab.id, {
      type: "GET_DATA",
    });

    if (response?.text) {
      await navigator.clipboard.writeText(response.text);
      console.log("📋 Copied:", response.text);
      copyBtn.textContent = "✅ Copied!";
    }
  } catch (err) {
    console.warn("❌ Failed to copy data");
  }

  setTimeout(() => {
    copyBtn.textContent = "📋 Copy data";
  }, 2000);
});

// ==============================
// 📺 OPEN PICTURE-IN-PICTURE
// ==============================
pipBtn.addEventListener("click", async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  if (!tab.url.startsWith("http")) {
    console.warn("❌ Página no válida");
    return;
  }

  try {
    await chrome.tabs.sendMessage(tab.id, { type: "OPEN_PIP" });
  } catch (err) {
    console.warn("⚠️ Intentando inyectar content script...");

    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["content.js"],
    });

    await chrome.tabs.sendMessage(tab.id, { type: "OPEN_PIP" });
  }
});

// ==============================
// 💾 SAVE USER / PASSWORD
// ==============================
saveUserPassBtn.addEventListener("click", () => {
  const user = userInput.value.trim();
  const pass = passInput.value.trim();

  chrome.storage.local.set(
    {
      user_from_storage: user,
      password_of_storage: pass,
    },
    () => {
      console.log("💾 Usuario y contraseña guardados");
      saveUserPassBtn.textContent = "✅ Guardado";

      setTimeout(() => {
        saveUserPassBtn.textContent = "💾 Guardar";
      }, 1500);
    },
  );
});

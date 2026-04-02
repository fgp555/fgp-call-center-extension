console.log("✅ load popup.js");

// ==============================
// 🎛️ ELEMENT REFERENCES
// ==============================

const range = document.getElementById("widthRange");
const valueText = document.getElementById("value");
const copyBtn = document.getElementById("copyBtn");
const pipBtn = document.getElementById("pipBtn");

// ==============================
// 💾 LOAD SAVED WIDTH
// ==============================

// Load stored panel width when popup opens
chrome.storage.local.get(["panelWidth"], (res) => {
  if (res.panelWidth) {
    range.value = res.panelWidth;
    valueText.textContent = res.panelWidth;
  }
});

// ==============================
// 📏 WIDTH SLIDER HANDLER
// ==============================

range.addEventListener("input", async () => {
  const width = range.value;

  // Update UI label
  valueText.textContent = width;

  // Save new width
  chrome.storage.local.set({ panelWidth: width });

  // Get active tab
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  try {
    // Send width update to content script
    await chrome.tabs.sendMessage(tab.id, {
      type: "SET_WIDTH",
      width: width,
    });
  } catch (err) {
    console.warn("❌ No content script in this page");
  }
});

// ==============================
// 📋 COPY DATA BUTTON
// ==============================

copyBtn.addEventListener("click", async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  try {
    // Request data from content script
    const response = await chrome.tabs.sendMessage(tab.id, {
      type: "GET_DATA",
    });

    if (response?.text) {
      // Copy to clipboard
      await navigator.clipboard.writeText(response.text);

      console.log("📋 Copied:", response.text);

      // UI feedback
      copyBtn.textContent = "✅ Copied!";
    }
  } catch (err) {
    console.warn("❌ Failed to copy data");
  }
});

// ==============================
// 📺 OPEN PICTURE-IN-PICTURE
// ==============================

pipBtn.addEventListener("click", async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  try {
    // Trigger PiP in content script
    await chrome.tabs.sendMessage(tab.id, {
      type: "OPEN_PIP",
    });
  } catch (err) {
    console.warn("❌ Failed to open PiP");
  }
});

setTimeout(() => {
  copyBtn.textContent = "📋 Copy data";
}, 2000);

{
  "name": "FGP Call Center",
  "description": "Injects custom CSS and JavaScript to modify form layout and improve usability in the call center platform.",
  "version": "1.0",
  "manifest_version": 3,

  "permissions": ["storage", "tabs"],

  "icons": {
    "16": "icons/icon16.png",
    "32": "icons/icon32.png",
    "48": "icons/icon48.png",
    "128": "icons/icon128.png"
  },

  "action": {
    "default_popup": "default_popup.html",
    "default_icon": {
      "16": "icons/icon16.png",
      "32": "icons/icon32.png"
    }
  },

  "content_scripts": [
    {
      "matches": ["https://10.189.8.188:28090/*"],
      "css": ["styles.css"],
      "js": ["content.js"]
    }
  ]
}


 "matches": ["<all_urls>"],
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

### 1️⃣ Cambiar el contenido del <div> directamente

```js
const numberDiv = document.querySelector(".user-info-name.number-plaintext");
numberDiv.textContent = "987654321";
```

### 1️⃣ Cambiar el contenido del <div> directamente

```js
const numberDiv = document.querySelector(".user-info-name.number-plaintext");

// Generar un número aleatorio de 9 dígitos empezando con 9
const randomNumber = "9" + Math.floor(Math.random() * 900000000 + 100000000);
numberDiv.textContent = randomNumber;

console.log("Número cambiado a:", randomNumber);
```

### 3️⃣ Actualizar también el evento de cambio (si tienes un listener)

```js
const numberDiv = document.querySelector(".user-info-name.number-plaintext");
numberDiv.textContent = "912345678";

// Disparar evento de cambio
numberDiv.dispatchEvent(new Event("change", { bubbles: true }));
```

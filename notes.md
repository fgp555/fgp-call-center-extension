"matches": ["<all_urls>"],
"matches": ["https://10.189.8.188:28090/*"],
"matches": ["https://10.189.8.188:28090/*", "http://127.0.0.1:5500/*"],
"matches": ["https://10.189.8.188:28090/*", "http://127.0.0.1:5500/*", "file:///*"],

### 1️⃣ Cambiar el contenido del <div> directamente

```js
const numberDiv = document.querySelector(".user-info-name.number-plaintext");
numberDiv.textContent = "987654321";
```

### 1️⃣ Cambiar el contenido del <div> directamente

```js
const numberDiv = document.querySelector(".user-info-name.number-plaintext");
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

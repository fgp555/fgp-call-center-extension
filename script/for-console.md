### Simular número

```sh
document.querySelector(".user-info-name").textContent = "999999999";
```

### Simular estado

```sh
document.querySelector(".sign-icon-status").textContent = "Ocupado";
```

### Simular Vue (real)

```sh
const el = document.querySelector(".sign-icon-status");
const parent = el.parentNode;

const clone = el.cloneNode(true);
clone.textContent = "Disponible";

parent.replaceChild(clone, el);
```

### 🧪 Opción 1 — cambio simple (válido para tu observer)

```sh
const el = document.querySelector(".user-info-name");
if (el) el.textContent = Math.floor(Math.random() * 1000000000);
```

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

Sí 👍 — ese script **sirve para simular**, pero con una precisión importante:

---

# ✅ Tu script actual

```js
const numberDiv = document.querySelector(".user-info-name.number-plaintext");
numberDiv.textContent = "987654321";
```

👉 **Funciona SOLO si:**

- El nodo **ya existe**
- Vue **no lo vuelve a renderizar inmediatamente**

---

# ⚠️ Limitación importante

En una SPA con Vue.js:

👉 Cambiar `textContent` manualmente:

- ✅ dispara tu `MutationObserver`
- ❌ pero Vue puede sobrescribirlo en el siguiente render

---

# 🔥 FORMA CORRECTA DE SIMULAR (RECOMENDADA)

## 🧪 Opción 1 — cambio simple (válido para tu observer)

```js
const el = document.querySelector(".user-info-name");
if (el) el.textContent = Math.floor(Math.random() * 1000000000);
```

✔ Esto ya prueba tu lógica
✔ Dispara `MutationObserver`

---

## 🚀 Opción 2 — simulación continua (MEJOR)

Para probar como en producción:

```js
setInterval(() => {
  const el = document.querySelector(".user-info-name");
  if (!el) return;

  const random = Math.floor(900000000 + Math.random() * 100000000);
  el.textContent = random;

  console.log("🧪 Simulado:", random);
}, 2000);
```

👉 Esto simula cambios reales de call center

---

## 💣 Opción 3 — simulación realista (nivel Vue)

Simular reemplazo de nodo (lo que rompe observers mal hechos):

```js
setInterval(() => {
  const old = document.querySelector(".user-info-name");
  if (!old) return;

  const parent = old.parentNode;

  const newEl = old.cloneNode(true);
  newEl.textContent = Math.floor(900000000 + Math.random() * 100000000);

  parent.replaceChild(newEl, old);

  console.log("🔥 Nodo reemplazado (como Vue)");
}, 3000);
```

---

# 🧠 Esto es CLAVE

| Tipo de test   | Qué valida             |
| -------------- | ---------------------- |
| `textContent`  | Observer básico        |
| `setInterval`  | Cambios continuos      |
| `replaceChild` | **Tu fix real de Vue** |

---

# 🎯 Recomendación

Usa ESTE para validar todo tu sistema:

```js
setInterval(() => {
  const old = document.querySelector(".user-info-name");
  if (!old) return;

  const parent = old.parentNode;

  const newEl = old.cloneNode(true);
  newEl.textContent = Math.floor(900000000 + Math.random() * 100000000);

  parent.replaceChild(newEl, old);
}, 3000);
```

👉 Si esto funciona:
✔ Tu observer está perfecto
✔ Tu extensión es SPA-safe
✔ Estás listo para producción

---

# 🚀 Bonus (debug rápido)

Agrega esto temporal:

```js
console.log("currentTarget === node ?", currentTarget === document.querySelector(".user-info-name"));
```

👉 Así verificas que realmente detecta reemplazos

---

Si quieres, te puedo dar un “modo debug” dentro de tu extensión para simular sin consola.

Estoy desarrollando una extensión de Chrome (Manifest V3) que inyecta un content script en una aplicación web tipo SPA (probablemente Vue).

Tengo un problema con un MutationObserver que solo funciona en la primera actualización del DOM, pero deja de funcionar en las siguientes.

Código actual simplificado:

const target = document.querySelector(".user-info-name");

const observer = new MutationObserver(() => {
const newValue = target.textContent.trim();
console.log("Cambio detectado:", newValue);
});

observer.observe(target, {
childList: true,
subtree: true,
characterData: true,
});

Problema:

- Funciona en la primera llamada
- A partir de la segunda ya no detecta cambios
- Sospecho que el framework (Vue) está re-renderizando y reemplazando el nodo
- El observer queda ligado a un nodo que ya no está en el DOM (detached node)

Necesito:

1. Corregir este problema de “detached DOM node”
2. Una solución robusta para apps SPA
3. Buenas prácticas para usar MutationObserver en entornos dinámicos
4. Evitar sobrecarga de performance (idealmente con debounce/throttle)

Opcional:

- Si es posible, sugerir una alternativa mejor que MutationObserver para este caso

Por favor, dame una solución clara y código corregido.

<!-- ========== ========== -->

Tengo un MutationObserver que deja de funcionar después de la primera actualización en una SPA (Vue).

Estoy observando un elemento con querySelector, pero el framework lo reemplaza en cada render, por lo que el observer queda ligado a un nodo “detached”.

¿Cómo soluciono este problema correctamente en una extensión de Chrome?

Busco una solución robusta y eficiente.

<!-- ========== ========== -->
<div id="app"></div>

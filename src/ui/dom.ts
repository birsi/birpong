/** Create an element with an optional class name and text. */
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

export function button(className: string, text: string, onClick: () => void): HTMLButtonElement {
  const element = el("button", className, text);
  element.type = "button";
  element.addEventListener("click", onClick);
  return element;
}

/**
 * Fill `element` with one span per letter so each can run its own animation, staggered by its
 * position (`--i`). The element keeps the whole text as its accessible name.
 */
export function splitLetters<T extends HTMLElement>(
  element: T,
  text: string,
  letterClass: string,
): T {
  element.ariaLabel = text;
  element.replaceChildren(
    ...[...text].map((char, i) => {
      const letter = el("span", letterClass, char);
      letter.ariaHidden = "true";
      letter.style.setProperty("--i", String(i));
      return letter;
    }),
  );
  return element;
}

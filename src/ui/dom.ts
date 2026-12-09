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

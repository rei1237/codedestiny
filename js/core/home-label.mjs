// Keep the Korean source when a live label changes after the first translation pass.
export function setHomeLabel(element, key, source, vars = {}) {
  const fallback = source.replace(/\{(\w+)\}/g, (token, name) => vars[name] ?? token);
  element.dataset.cdTrans = key;
  element.dataset.cdVars = JSON.stringify(vars);
  element.dataset.cdOriginText = fallback;
  const text = element.ownerDocument.defaultView.cdTranslate?.(key, vars, fallback) || fallback;
  // Keep the live region intact without waking document-wide childList observers.
  const node = element.firstChild;
  if (element.hasAttribute('data-yeoni-speech') && node?.nodeType === 3 && !node.nextSibling) {
    node.data = text;
  } else {
    element.textContent = text;
  }
}

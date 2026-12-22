// Tiny DOM helpers.
export function el(tag, cls, html) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html !== undefined) e.innerHTML = html;
  return e;
}

export function button(cls, html, onclick, attrs = {}) {
  const b = el('button', cls, html);
  b.type = 'button';
  if (onclick) b.addEventListener('click', onclick);
  for (const [k, v] of Object.entries(attrs)) b.setAttribute(k, v);
  return b;
}

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export const fmt = (n) => Math.round(n).toLocaleString('en-US');

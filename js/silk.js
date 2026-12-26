// 蒼穹のターフ — silk rendering helpers

let silkUid = 0;

export function shade(hex, amt) {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const num = parseInt(full, 16);
  let r = (num >> 16) & 255;
  let g = (num >> 8) & 255;
  let b = num & 255;
  if (amt >= 0) {
    r = Math.round(r + (255 - r) * amt);
    g = Math.round(g + (255 - g) * amt);
    b = Math.round(b + (255 - b) * amt);
  } else {
    r = Math.round(r * (1 + amt));
    g = Math.round(g * (1 + amt));
    b = Math.round(b * (1 + amt));
  }
  return `rgb(${r},${g},${b})`;
}

export function silkSVG(silks, cls = '') {
  const uid = 'silk' + (++silkUid);
  const { body, sleeve, cap, pattern } = silks;
  const torso = 'M14 18 Q24 13 34 18 L37 38 Q24 43 11 38 Z';
  let patternShapes = '';
  if (pattern === 'stripes') {
    patternShapes = `<rect x="16" y="12" width="4.5" height="34" fill="${sleeve}"/><rect x="25" y="12" width="4.5" height="34" fill="${sleeve}"/><rect x="34" y="12" width="4.5" height="34" fill="${sleeve}"/>`;
  } else if (pattern === 'hoops') {
    patternShapes = `<rect x="8" y="21" width="32" height="4.5" fill="${sleeve}"/><rect x="8" y="29.5" width="32" height="4.5" fill="${sleeve}"/><rect x="8" y="38" width="32" height="4.5" fill="${sleeve}"/>`;
  } else if (pattern === 'sash') {
    patternShapes = `<path d="M8 36 L24 12 L31 12 L15 36 Z" fill="${sleeve}"/>`;
  } else if (pattern === 'diamonds') {
    patternShapes = `<path d="M20 20 l4.5 5 -4.5 5 -4.5 -5z M30 24 l4.5 5 -4.5 5 -4.5 -5z M21 32 l4.5 5 -4.5 5 -4.5 -5z M32 14 l3.5 4 -3.5 4 -3.5 -4z" fill="${sleeve}"/>`;
  } else if (pattern === 'check') {
    patternShapes = `<rect x="14" y="18" width="8" height="8" fill="${sleeve}"/><rect x="30" y="18" width="8" height="8" fill="${sleeve}"/><rect x="22" y="26" width="8" height="8" fill="${sleeve}"/><rect x="14" y="34" width="8" height="8" fill="${sleeve}"/><rect x="30" y="34" width="8" height="8" fill="${sleeve}"/>`;
  }
  return `<svg class="silk-svg ${cls}" viewBox="0 0 48 48" aria-hidden="true">
    <defs><clipPath id="${uid}"><path d="${torso}"/></clipPath></defs>
    <path d="M14 18 L5.5 27.5 L10 32 L17 24 Z" fill="${sleeve}" stroke="rgba(15,25,20,.28)" stroke-width="1"/>
    <path d="M34 18 L42.5 27.5 L38 32 L31 24 Z" fill="${sleeve}" stroke="rgba(15,25,20,.28)" stroke-width="1"/>
    <path d="${torso}" fill="${body}"/>
    <g clip-path="url(#${uid})">${patternShapes}</g>
    <path d="${torso}" fill="none" stroke="rgba(15,25,20,.32)" stroke-width="1.2"/>
    <path d="M20 16.5 L24 21 L28 16.5" fill="none" stroke="rgba(255,255,255,.85)" stroke-width="1.8" stroke-linecap="round"/>
    <circle cx="24" cy="9" r="7.2" fill="${cap}" stroke="rgba(15,25,20,.32)" stroke-width="1.2"/>
    <path d="M16.8 10.5 Q24 15 33 10.2 L31.5 13.2 Q24 17.2 16 12.8 Z" fill="rgba(10,18,15,.42)"/>
    <path d="M18.5 7.2 Q24 3.8 29.5 7.2" fill="none" stroke="rgba(255,255,255,.38)" stroke-width="1.4" stroke-linecap="round"/>
  </svg>`;
}

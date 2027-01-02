// Shared stroke weight keeps the small brass symbols readable against
// both the sunlit garden and unlit rooms. Button names are real text.
const paths = {
  Action:
    '<path d="M9 12.5V5a1.6 1.6 0 0 1 3.2 0v5.6-1.9a1.6 1.6 0 0 1 3.2 0V11v-1.2a1.6 1.6 0 0 1 3.2 0v2.7-1.1a1.6 1.6 0 0 1 3.2 0v4.2c0 3.5-2.2 6.4-6.1 6.4h-2.6a6 6 0 0 1-4.5-2L3.4 14a1.9 1.9 0 0 1 2.8-2.5L9 14z" transform="translate(-.6 -.6)"/><path d="M4.9 7.2a5.6 5.6 0 0 1 9.5-4.4"/>',
  Nearby:
    '<path d="M1.7 12S5.4 5.4 12 5.4 22.3 12 22.3 12 18.6 18.6 12 18.6 1.7 12 1.7 12Z"/><circle cx="12" cy="12" r="3.2"/>',
  Inventory:
    '<rect x="4" y="5.4" width="16" height="16" rx="4"/><path d="M9 5V3.75C9 2.8 10 2 11 2h2c1 0 2 .8 2 1.75V5M7.5 21v-5a2 2 0 0 1 2-2h5a2 2 0 0 1 2 2v5M9 9.5h6"/>',
  Travel: '<circle cx="12" cy="12" r="9.5"/><path d="m17.1 6.9-3 7.2-7.2 3 3-7.2zM10 10l4 4"/>',
  Journal:
    '<path d="M6 2.5h13v19H6a3 3 0 0 1-3-3v-13a3 3 0 0 1 3-3ZM3 18.5a3 3 0 0 1 3-3h13M7 2.5v13M11 6.5h4M11 10h3"/>',
  Options:
    '<circle cx="12" cy="12" r="3.3"/><path d="m10 2-.6 2.6-1.7.7-2.3-1.4-2.8 2.8L4 9l-.6 1.5L1.5 11v2l1.9.5L4 15l-1.4 2.3 2.8 2.8 2.3-1.4 1.7.7.6 2.6h4l.6-2.6 1.7-.7 2.3 1.4 2.8-2.8L20 15l.6-1.5 1.9-.5v-2l-1.9-.5L20 9l1.4-2.3-2.8-2.8-2.3 1.4-1.7-.7L14 2Z"/>',
  Menu: '<path d="m5 8.5 7 7 7-7" stroke-width="2.1"/>',
}

export function shortcutIcon(name: keyof typeof paths) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('aria-hidden', 'true')
  svg.innerHTML = paths[name]
  return svg
}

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
  Controls:
    '<path d="M6.6 6h10.8c2 0 3.3 1.6 3.7 4l1 6.2c.4 2.6-2.5 4-4.1 2.1L15.1 15H8.9L6 18.3c-1.6 1.9-4.5.5-4.1-2.1l1-6.2c.4-2.4 1.7-4 3.7-4zM6 10.6h4M8 8.6v4M14.8 11.7h.1M17.7 9.3h.1"/>',
  Menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
}

export function shortcutIcon(name: keyof typeof paths) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('aria-hidden', 'true')
  svg.innerHTML = paths[name]
  return svg
}

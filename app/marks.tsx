export function Kabuto() {
  return (
    <svg viewBox="0 0 48 48" fill="currentColor" aria-hidden="true">
      <path d="M7 6q1 7 11 11l3 5-1.6 1.8C12 21 6 16 7 6ZM41 6q-1 7-11 11l-3 5 1.6 1.8C36 21 42 16 41 6ZM24 15l4 4-4 5-4-5z" />
      <path d="M15 14q9-9 18 0l-4 2-5-4-5 4zm-2 7 6 5h10l6-5 1 4 5 5-8-2H15l-8 2 5-5zm-1 9 2 8-7-2zm24 0 5 6-7 2zM16 30l7 3v2l-5-1 6 5 6-5-5 1v-2l7-3-1 7-7 5-7-5z" />
    </svg>
  );
}
export function Torii() {
  return (
    <svg viewBox="0 0 40 40" fill="currentColor" aria-hidden="true">
      <path d="M1 4Q20 9 39 4L36 10Q20 13 4 10ZM4 15H36V19H4ZM9 10H14L12 36H6ZM26 10H31L34 36H28ZM18 10H22V18H18ZM5 34h8v3H5zm22 0h8v3h-8z" />
    </svg>
  );
}
export function Mon() {
  return (
    <svg className="mon" viewBox="-20 -20 40 40" fill="currentColor" aria-hidden="true">
      {Array.from({ length: 12 }, (_, i) => (
        <path key={i} transform={"rotate(" + i * 30 + ")"} d="M0 -5C-3 -8 -5 -17 0 -19C5 -17 3 -8 0 -5Z" />
      ))}
      <circle r="3.5" />
    </svg>
  );
}
export function Coin() {
  return (
    <svg viewBox="0 0 32 32" className="coin" aria-hidden="true">
      <g transform="rotate(32 16 16)" stroke="#703a0d" strokeWidth="1.25">
        <rect x="7.5" y="2.8" width="19" height="28" rx="8" fill="#b46a18" />
        <rect x="5.6" y="1" width="19" height="28" rx="8" fill="#ffc554" />
        <rect x="7.9" y="3" width="14.5" height="23.8" rx="6.3" fill="#edaa2d" stroke="#ffe59a" />
        <path d="M12 6h6M10 9h10M10 21h10M12 24h6M9 12h12M9 18h12" />
        <circle cx="15" cy="15" r="5" fill="#ffe299" />
        <path d="M15 11v8M11 15h8M12 12l6 6m-6 0 6-6" />
      </g>
    </svg>
  );
}

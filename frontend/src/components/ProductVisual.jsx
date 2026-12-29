const CATEGORY_ICONS = {
  Electronics: (
    <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="12" y="16" width="40" height="28" rx="4" />
      <path d="M22 50h20" />
      <path d="M32 44v6" />
    </svg>
  ),
  Apparel: (
    <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 14l-10 8 6 8 6-4v24h16V26l6 4 6-8-10-8a10 10 0 0 1-20 0z" />
    </svg>
  ),
  Accessories: (
    <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="16" y="20" width="32" height="32" rx="6" />
      <path d="M24 20v-4a8 8 0 0 1 16 0v4" />
      <path d="M16 32h32" />
    </svg>
  ),
  "Home & Living": (
    <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 30l20-16 20 16" />
      <path d="M18 26v24h28V26" />
      <path d="M27 50V36h10v14" />
    </svg>
  ),
};

export default function ProductVisual({ category, color = "#3b82f6", size = "md" }) {
  const icon = CATEGORY_ICONS[category] || CATEGORY_ICONS.Accessories;

  return (
    <div
      className={`product-visual product-visual--${size}`}
      style={{
        "--accent": color,
      }}
      aria-hidden="true"
    >
      <div className="product-visual__icon">{icon}</div>
    </div>
  );
}

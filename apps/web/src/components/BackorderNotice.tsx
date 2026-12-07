interface BackorderNoticeProps {
  inStock: number;
  compact?: boolean;
}

export function BackorderNotice({
  inStock,
  compact = false,
}: BackorderNoticeProps) {
  const paddingClass = compact ? "px-2.5 py-1" : "px-2.5 py-1.5";

  return (
    <p
      className={`rounded border border-amber-200 bg-amber-50 text-xs text-amber-800 ${paddingClass}`}
    >
      {inStock === 0
        ? "Out of stock — backorder allowed (fulfillment may be delayed)."
        : `Exceeds current stock (${inStock}) — remaining units will be backordered.`}
    </p>
  );
}

interface QuantityStepperProps {
  productName: string;
  quantity: number;
  disableIncrease?: boolean;
  onDecrease: () => void;
  onIncrease: () => void;
}

export function QuantityStepper({
  productName,
  quantity,
  disableIncrease = false,
  onDecrease,
  onIncrease,
}: QuantityStepperProps) {
  return (
    <div className="inline-flex items-center rounded border border-slate-300 bg-white">
      <button
        type="button"
        aria-label={`Decrease quantity of ${productName}`}
        onClick={onDecrease}
        className="cursor-pointer px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
      >
        −
      </button>
      <span className="min-w-8 text-center text-sm font-semibold text-slate-900">
        {quantity}
      </span>
      <button
        type="button"
        aria-label={`Increase quantity of ${productName}`}
        disabled={disableIncrease}
        onClick={onIncrease}
        className="cursor-pointer px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:text-slate-300"
      >
        +
      </button>
    </div>
  );
}

import { keepFocus } from "./keepFocus";
import { FULL_KEY } from "./useFullScreen";

const CORNERS = {
  out: "M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5",
  in: "M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5",
};

function FullButton({ isFull, onClick }) {
  const label = isFull ? "ჩვეულებრივ ზომაზე დაბრუნება" : "მთელ ეკრანზე გაშლა";
  return (
    <button
      type="button"
      className="village-game__tool"
      aria-label={label}
      title={label}
      onMouseDown={keepFocus}
      onClick={onClick}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d={isFull ? CORNERS.in : CORNERS.out} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      </svg>
      <kbd>{FULL_KEY.label}</kbd>
    </button>
  );
}

export default FullButton;

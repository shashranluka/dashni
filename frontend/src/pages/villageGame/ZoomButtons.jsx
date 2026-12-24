import { keepFocus } from "./keepFocus";

function ZoomButton({ label, path, isDisabled, onClick }) {
  return (
    <button type="button" aria-label={label} title={label} disabled={isDisabled} onMouseDown={keepFocus} onClick={onClick}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d={path} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    </button>
  );
}

/**
 * ZoomButtons
 * კამერის მოახლოება და დაშორება. end გვეუბნება, რომელ მხარეს აღარ არის ადგილი.
 */
function ZoomButtons({ end, onCloser, onFarther }) {
  return (
    <div className="village-game__zoom" role="group" aria-label="კამერა">
      <ZoomButton label="კამერის მოახლოება (+)" path="M12 5v14M5 12h14" isDisabled={end === "near"} onClick={onCloser} />
      <ZoomButton label="კამერის დაშორება (−)" path="M5 12h14" isDisabled={end === "far"} onClick={onFarther} />
    </div>
  );
}

export default ZoomButtons;

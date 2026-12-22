import { keepFocus } from "./keepFocus";
import { MAP_KEY } from "./mapKey";

function MapButton({ onClick }) {
  return (
    <button type="button" className="village-game__map-button" aria-label="რუკა" onMouseDown={keepFocus} onClick={onClick}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M9 4L3 6.500V20l6-2.500 6 2.500 6-2.500V4l-6 2.500zM9 4v13.500M15 6.500V20"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </svg>
      <span>რუკა</span>
      <kbd>{MAP_KEY.label}</kbd>
    </button>
  );
}

export default MapButton;

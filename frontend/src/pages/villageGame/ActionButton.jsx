import { keepFocus } from "./keepFocus";
import { FACES } from "./villageArt";

// ჩნდება, როცა პერსონაჟს ან დამხმარეს რაღაცის გაკეთება შეუძლია. კლავიატურაზეც თითოს
// თავისი კლავიში აქვს.
function ActionButton({ character, label, description, onClick }) {
  const { id, name, side, action } = character;
  return (
    <button
      type="button"
      className={`village-game__primary village-game__action village-game__action--${side}`}
      aria-label={`${name}: ${description ?? label}`}
      onMouseDown={keepFocus}
      onClick={onClick}
    >
      <img src={FACES[id]} alt="" />
      {label} <kbd>{action.label}</kbd>
    </button>
  );
}

export default ActionButton;

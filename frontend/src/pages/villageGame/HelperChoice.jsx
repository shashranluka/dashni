import { SWITCH_KEY } from "./helpers";
import { keepFocus } from "./keepFocus";
import { FACES } from "./villageArt";

// ჩანს, როცა ცხენსაც და ძაღლსაც სახელი უკვე აწერია: მოთამაშე ირჩევს, რომელი მართოს.
function HelperChoice({ helpers, activeId, onChoose }) {
  return (
    <div className="village-game__helpers" role="group" aria-label="დამხმარე">
      {helpers.map(({ id, name }) => (
        <button
          key={id}
          type="button"
          aria-label={name}
          aria-pressed={id === activeId}
          onMouseDown={keepFocus}
          onClick={() => onChoose(id)}
        >
          <img src={FACES[id]} alt="" />
        </button>
      ))}
      <kbd>{SWITCH_KEY.label}</kbd>
    </div>
  );
}

export default HelperChoice;

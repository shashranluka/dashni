import { SpoolPlate } from "./RugParts";
import { COLORS } from "./rugRules";
import { SPOOL, TONES } from "./rugTones";

/**
 * ColorChoice
 * ადგილის დამატებისას მოთამაშე თუშური სიტყვით ირჩევს ფერს, რომელიც სჭირდება.
 *
 * @param {string | null} wrong - წინა არჩევანი, თუ ის ფერი საჭირო არ იყო
 * @param {(color: string) => void} onChoose
 */
function ColorChoice({ wrong, onChoose }) {
  return (
    <div className="village-game__choice">
      <p role="status">
        {wrong
          ? `„${TONES[wrong].word}“ არის ${TONES[wrong].translation} და ახლა არ გჭირდება. სხვა სცადე.`
          : "რომელი ფერი გჭირდება?"}
      </p>
      <ul>
        {COLORS.map((color) => (
          <li key={color}>
            <button type="button" onClick={() => onChoose(color)}>
              <svg viewBox={`0 0 ${SPOOL.width} ${SPOOL.plate}`}>
                <SpoolPlate color={color} />
              </svg>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default ColorChoice;

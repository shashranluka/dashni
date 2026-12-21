import { HEROES } from "./heroes";
import { FACES } from "./villageArt";

// როგორ იმართება ორივე პერსონაჟი კლავიატურით. ტელეფონზე ჯოისტიკები ისედაც ჩანს.
function Controls() {
  return (
    <ul className="village-game__controls">
      {HEROES.map(({ id, name, keyLabels, action }) => (
        <li key={id}>
          <img src={FACES[id]} alt="" />
          <span>
            <strong>{name}</strong>
            <span className="village-game__keys">
              {keyLabels.map((key) => (
                <kbd key={key}>{key}</kbd>
              ))}
            </span>
            <span className="village-game__keys">
              <kbd>{action.label}</kbd> მოქმედება
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}

export default Controls;

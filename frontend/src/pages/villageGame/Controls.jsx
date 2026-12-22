import { FACES } from "./villageArt";

// როგორ იმართება პერსონაჟი და დამხმარე კლავიატურით. ტელეფონზე ჯოისტიკები ისედაც ჩანს.
function Controls({ characters }) {
  return (
    <ul className="village-game__controls">
      {characters.map(({ id, name, keyLabels, action }) => (
        <li key={id}>
          <img src={FACES[id]} alt="" />
          <div>
            <strong>{name}</strong>
            <span className="village-game__keys">
              {keyLabels.map((key) => (
                <kbd key={key}>{key}</kbd>
              ))}
            </span>
            <span className="village-game__keys">
              <kbd>{action.label}</kbd> მოქმედება
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}

export default Controls;

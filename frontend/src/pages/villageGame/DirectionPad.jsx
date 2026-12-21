const BUTTONS = [
  { direction: "up", label: "ზემოთ", symbol: "▲" },
  { direction: "left", label: "მარცხნივ", symbol: "◀" },
  { direction: "right", label: "მარჯვნივ", symbol: "▶" },
  { direction: "down", label: "ქვემოთ", symbol: "▼" },
];

// ეკრანის ისრები ტელეფონისთვის. კომპიუტერზე CSS მალავს.
function DirectionPad({ onChange }) {
  const press = (direction) => (e) => {
    // თითი ღილაკს რომ ასცდეს, აშვებას მაინც გავიგებთ და პერსონაჟი არ „გაიჭედება“.
    e.currentTarget.setPointerCapture(e.pointerId);
    onChange(direction, true);
  };
  const release = (direction) => () => onChange(direction, false);

  return (
    <div className="village-game__pad" onContextMenu={(e) => e.preventDefault()}>
      {BUTTONS.map(({ direction, label, symbol }) => (
        <button
          key={direction}
          type="button"
          className={`village-game__arrow village-game__arrow--${direction}`}
          aria-label={label}
          onPointerDown={press(direction)}
          onPointerUp={release(direction)}
          onPointerCancel={release(direction)}
          onLostPointerCapture={release(direction)}
        >
          {symbol}
        </button>
      ))}
    </div>
  );
}

export default DirectionPad;

import { useEffect, useRef } from "react";

// ჩნდება, როცა პერსონაჟი საგანთან ან კართან დგას. ფოკუსს თავად იღებს, ამიტომ
// კლავიატურით მოთამაშე მას Enter-ით აჭერს.
function ActionButton({ label, description, onClick }) {
  const buttonRef = useRef(null);

  useEffect(() => {
    buttonRef.current.focus({ preventScroll: true });
  }, []);

  return (
    <button
      ref={buttonRef}
      type="button"
      className="village-game__primary village-game__action"
      aria-label={description}
      onClick={onClick}
    >
      {label} <kbd>Enter</kbd>
    </button>
  );
}

export default ActionButton;

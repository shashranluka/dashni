import { FACES } from "./villageArt";

// ჩნდება, როცა პერსონაჟს რაღაცის გაკეთება შეუძლია, და მის მხარეს დგას: გოგოს
// ღილაკი მარცხნივ, ბიჭის მარჯვნივ. კლავიატურაზეც თითოს თავისი კლავიში აქვს.
function ActionButton({ hero, label, description, onClick }) {
  return (
    <button
      type="button"
      className={`village-game__primary village-game__action village-game__action--${hero.side}`}
      aria-label={`${hero.name}: ${description ?? label}`}
      onClick={onClick}
    >
      <img src={FACES[hero.id]} alt="" />
      {label} <kbd>{hero.action.label}</kbd>
    </button>
  );
}

export default ActionButton;

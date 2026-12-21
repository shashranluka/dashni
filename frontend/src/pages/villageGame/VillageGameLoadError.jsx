// ჩნდება, თუ თამაშის კოდი ვერ ჩამოიტვირთა (ინტერნეტი გაწყდა ან საიტი ამ დროს
// განახლდა). ამის გარეშე React მთელ გვერდს ცარიელს დატოვებდა.
function VillageGameLoadError() {
  return (
    <div style={{ padding: "40px 20px", textAlign: "center" }} role="alert">
      <p style={{ marginBottom: 16 }}>თამაში ვერ ჩამოიტვირთა.</p>
      <button type="button" onClick={() => window.location.reload()}>
        თავიდან ცდა
      </button>
    </div>
  );
}

export default VillageGameLoadError;

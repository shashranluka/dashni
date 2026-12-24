import "./TbatanaMap.scss";

// 42°16'18.06"N 45°15'31.08"E
const CENTER = "42.271683,45.258633";
const ZOOM = 16;

// t=h: სატელიტური ხედი წარწერებით. ამ მისამართს API გასაღები არ სჭირდება.
const EMBED_URL = `https://www.google.com/maps?q=${CENTER}&z=${ZOOM}&t=h&hl=ka&output=embed`;
const GOOGLE_MAPS_URL = `https://www.google.com/maps/search/?api=1&query=${CENTER}`;

function TbatanaMap() {
  return (
    <main className="tbatana-map">
      <div className="tbatana-map__header">
        <h1>ტბათანა</h1>
        <a href={GOOGLE_MAPS_URL} target="_blank" rel="noopener noreferrer">
          Google Maps-ში გახსნა
        </a>
      </div>
      <iframe
        className="tbatana-map__frame"
        src={EMBED_URL}
        title="ტბათანის რუკა"
        allowFullScreen
      />
    </main>
  );
}

export default TbatanaMap;

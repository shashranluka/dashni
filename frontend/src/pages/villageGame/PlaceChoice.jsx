import { REGIONS } from "./regions";
import { ART, FACES, groundPart } from "./villageArt";

const CARDS = REGIONS.map((region) => {
  const [place] = region.places;
  return { region, picture: groundPart({ ...place, view: place.maps[0] }) };
});

/**
 * PlaceChoice
 * თამაშის დასაწყისი: მოთამაშე ირჩევს, ბარში ითამაშოს თუ მთაში. ადგილთან ერთად
 * პერსონაჟიც ირჩევა.
 */
function PlaceChoice({ onChoose }) {
  return (
    <>
      <div className="village-game__header">
        <h1>სიტყვები სოფელში</h1>
      </div>
      <p className="village-game__hint">სად გინდა თამაში? ბარში გოგოთი ითამაშებ, მთაში — ბიჭით.</p>

      <div className="village-game__places">
        {CARDS.map(({ region, picture }) => (
          <button key={region.id} type="button" className="village-game__place" onClick={() => onChoose(region)}>
            <span className="village-game__scenery">
              <img src={picture} alt="" />
              <img src={ART[region.landmark]} alt="" />
            </span>
            <span className="village-game__caption">
              <img src={FACES[region.hero.id]} alt="" />
              <span>
                <strong>{region.name}</strong>
                {region.hero.name}, {region.items.length} სიტყვა
              </span>
            </span>
          </button>
        ))}
      </div>
    </>
  );
}

export default PlaceChoice;

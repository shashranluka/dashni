import { useEffect, useMemo, useRef } from "react";
import { MAP_KEY } from "./mapKey";
import { BASELINE } from "./sceneArt";
import { ART, groundPart } from "./villageArt";

// ნიშნების ზომები ამ სიმაღლის რუკაზეა გათვლილი. ტელეფონზეც უნდა გაირჩეოდეს, ამიტომ დიდია.
const MARKS_HEIGHT = 1500;
const ITEM_SIZE = 150;
const ITEM_LIFT = 40;

function HeroDot({ color }) {
  return <circle r="44" fill={color} stroke="#fff" strokeWidth="16" />;
}

function StoneDot({ read }) {
  return (
    <ellipse rx="38" ry="28" fill="#d9d5cb" stroke="#4b4a48" strokeWidth="12" opacity={read ? 0.35 : 1} />
  );
}

function DoorMark() {
  return <path d="M-78 4L0-72 78 4H52V66H-52V4z" fill="#8a5a36" stroke="#fff" strokeWidth="14" strokeLinejoin="round" />;
}

function ItemRing({ found }) {
  return <circle r="92" fill="#e4efd6" stroke={found ? "#218838" : "#074173"} strokeWidth={found ? 26 : 12} />;
}

// size: ნიშნის ნახევარსიგანე, რომ ყველა ნიშანი განმარტებაში ერთი სიდიდის გამოჩნდეს.
function LegendMark({ children, size }) {
  return (
    <svg viewBox={`${-size} ${-size} ${size * 2} ${size * 2}`} aria-hidden="true">
      {children}
    </svg>
  );
}

function LegendRow({ children, label, size }) {
  return (
    <li>
      <LegendMark size={size}>{children}</LegendMark>
      {label}
    </li>
  );
}

// სახლის კარს ცალკე ნიშანი არ სჭირდება: იქ თვითონ სახლია მონიშნული.
const visibleDoors = ({ doors }) => doors.filter(({ requires }) => !requires);

function Legend({ place, hero }) {
  return (
    <ul className="village-game__legend">
      <LegendRow label={hero.name} size={60}>
        <HeroDot color={hero.color} />
      </LegendRow>
      {visibleDoors(place).length > 0 && (
        <LegendRow label="კარი" size={90}>
          <DoorMark />
        </LegendRow>
      )}
      {place.stoneSpots && (
        <>
          <LegendRow label="ქვა" size={48}>
            <StoneDot />
          </LegendRow>
          <LegendRow label="წაკითხული ქვა" size={48}>
            <StoneDot read />
          </LegendRow>
        </>
      )}
      <LegendRow label="სიტყვას ელოდება" size={108}>
        <ItemRing />
      </LegendRow>
      <LegendRow label="სიტყვა აწერია" size={108}>
        <ItemRing found />
      </LegendRow>
    </ul>
  );
}

function PlaceMap({ place, hero, spots, readIds, foundIds }) {
  const { x, y } = spots.hero;
  // დიდი ადგილი რამდენიმე ფურცელზეა: ის ჩანს, რომელზეც პერსონაჟია.
  const { maps = [place.view] } = place;
  const view = maps.find((map) => x < map.x + map.width && y < map.y + map.height) ?? maps[0];
  const groundPicture = useMemo(() => groundPart({ ...place, view }), [place, view]);
  const scale = `scale(${view.height / MARKS_HEIGHT})`;

  return (
    <svg
      className="village-game__map"
      viewBox={`${view.x} ${view.y} ${view.width} ${view.height}`}
      role="img"
      aria-label={`სად არის ${hero.name} და სად არის ქვები, კარი და საგნები`}
    >
      <image href={groundPicture} {...view} />

      {visibleDoors(place).map(({ id, x, y }) => (
        <g key={id} transform={`translate(${x} ${y - ITEM_LIFT}) ${scale}`}>
          <DoorMark />
        </g>
      ))}

      {spots.jobs.map(({ id, image, x, y, size }) =>
        size ? (
          <image key={id} href={ART[image]} x={x - size.width / 2} y={y - size.height * BASELINE} {...size} />
        ) : (
          <g key={id} transform={`translate(${x} ${y - ITEM_LIFT}) ${scale}`}>
            <image href={ART[image]} x={-ITEM_SIZE / 2} y={-ITEM_SIZE / 2} width={ITEM_SIZE} height={ITEM_SIZE} />
          </g>
        ),
      )}

      {spots.items.map(({ id, x, y }) => (
        <g key={id} transform={`translate(${x} ${y - ITEM_LIFT}) ${scale}`}>
          <ItemRing found={foundIds.includes(id)} />
          <image href={ART[id]} x={-ITEM_SIZE / 2} y={-ITEM_SIZE / 2} width={ITEM_SIZE} height={ITEM_SIZE} />
        </g>
      ))}

      {spots.stones.map(({ id, x, y }) => (
        <g key={id} transform={`translate(${x} ${y}) ${scale}`}>
          <StoneDot read={readIds.includes(id)} />
        </g>
      ))}

      <g transform={`translate(${spots.hero.x} ${spots.hero.y}) ${scale}`}>
        <HeroDot color={hero.color} />
      </g>
    </svg>
  );
}

/**
 * MapDialog
 * იმ ადგილის რუკა, სადაც პერსონაჟია. სანამ ღიაა, თამაში გაჩერებულია, ამიტომ spots გახსნის
 * მომენტის ადგილებია და აღარ იცვლება.
 */
function MapDialog({ onClose, ...map }) {
  const dialogRef = useRef(null);
  useEffect(() => dialogRef.current.focus(), []);

  const handleKeyDown = (e) => {
    if (e.key !== "Escape" && (e.code !== MAP_KEY.code || e.repeat)) return;
    // იგივე დაჭერა window-მდე რომ მივიდეს, თამაში რუკას მაშინვე ისევ გახსნიდა.
    e.stopPropagation();
    onClose();
  };
  const handleOutsideClick = (e) => {
    if (e.target === e.currentTarget) onClose();
  };

  return (
    <div className="village-game__overlay village-game__overlay--page" onClick={handleOutsideClick}>
      <div
        ref={dialogRef}
        className="village-game__dialog village-game__dialog--map"
        role="dialog"
        aria-modal="true"
        aria-labelledby="village-map"
        tabIndex={-1}
        onKeyDown={handleKeyDown}
      >
        <div className="village-game__map-header">
          <h2 id="village-map">რუკა</h2>
          <button type="button" className="village-game__secondary" onClick={onClose}>
            დახურვა <kbd>{MAP_KEY.label}</kbd>
          </button>
        </div>
        <PlaceMap {...map} />
        <Legend place={map.place} hero={map.hero} />
      </div>
    </div>
  );
}

export default MapDialog;

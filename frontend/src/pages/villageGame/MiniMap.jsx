import { ART } from "./villageArt";

// ნიშნების ზომები 1100 ერთეულის სიმაღლის რუკაზეა გათვლილი, ამიტომ დიდი ჩანს:
// ეკრანზე ყველაფერი დაახლოებით რვაჯერ მცირდება.
const MARKS_HEIGHT = 1100;
const ITEM_SIZE = 150;
const ITEM_LIFT = 40;

function HeroDot() {
  return <circle r="44" fill="#d8263c" stroke="#fff" strokeWidth="16" />;
}

function StoneDot({ read }) {
  return (
    <ellipse rx="52" ry="38" fill="#d9d5cb" stroke="#4b4a48" strokeWidth="14" opacity={read ? 0.35 : 1} />
  );
}

function DoorMark() {
  return <path d="M-78 4L0-72 78 4H52V66H-52V4z" fill="#8a5a36" stroke="#fff" strokeWidth="14" strokeLinejoin="round" />;
}

function ItemRing({ found }) {
  return <circle r="92" fill="#fff" stroke={found ? "#218838" : "#074173"} strokeWidth={found ? 26 : 12} />;
}

// size: ნიშნის ნახევარსიგანე, რომ ყველა ნიშანი განმარტებაში ერთი სიდიდის გამოჩნდეს.
function LegendRow({ children, label, size }) {
  return (
    <li>
      <svg viewBox={`${-size} ${-size} ${size * 2} ${size * 2}`} aria-hidden="true">
        {children}
      </svg>
      {label}
    </li>
  );
}

// სახლის კარს ცალკე ნიშანი არ სჭირდება: იქ თვითონ სახლია მონიშნული.
const visibleDoors = ({ doors }) => doors.filter(({ requires }) => !requires);

export function MiniMapLegend({ place }) {
  return (
    <ul className="village-game__legend">
      <LegendRow label="შენ" size={60}>
        <HeroDot />
      </LegendRow>
      {visibleDoors(place).length > 0 && (
        <LegendRow label="კარი" size={90}>
          <DoorMark />
        </LegendRow>
      )}
      {place.stoneSpots && (
        <>
          <LegendRow label="ქვა" size={62}>
            <StoneDot />
          </LegendRow>
          <LegendRow label="წაკითხული ქვა" size={62}>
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

/**
 * MiniMap
 * იმ ადგილის პატარა რუკა, სადაც პერსონაჟია: ის თვითონ, ქვები, კარი და საგნები.
 *
 * პერსონაჟი ყოველ კადრზე მოძრაობს, ამიტომ მის ნიშანს heroRef-ით პირდაპირ
 * ვაადგილებთ. React-ის state-ით გვერდი წამში 60-ჯერ თავიდან დაიხატებოდა.
 */
function MiniMap({ place, heroRef, stones, readIds, foundIds, movedItems }) {
  const { ground, size, items, heroStart, stoneSpots } = place;
  const visibleItems = items
    .filter(({ id, requires }) => movedItems[id] !== null && (!requires || foundIds.includes(requires)))
    .map((item) => ({ ...item, ...movedItems[item.id] }));
  const scale = `scale(${size.height / MARKS_HEIGHT})`;

  return (
    <svg
      className="village-game__map"
      viewBox={`0 0 ${size.width} ${size.height}`}
      role="img"
      aria-label="პატარა რუკა: სად ხარ შენ და სად არის ქვები, კარი და საგნები"
    >
      <image href={ART[ground]} width={size.width} height={size.height} />

      {visibleDoors(place).map(({ id, x, y }) => (
        <g key={id} transform={`translate(${x} ${y - ITEM_LIFT}) ${scale}`}>
          <DoorMark />
        </g>
      ))}

      {visibleItems.map(({ id, x, y }) => (
        <g key={id} transform={`translate(${x} ${y - ITEM_LIFT}) ${scale}`}>
          <ItemRing found={foundIds.includes(id)} />
          <image href={ART[id]} x={-ITEM_SIZE / 2} y={-ITEM_SIZE / 2} width={ITEM_SIZE} height={ITEM_SIZE} />
        </g>
      ))}

      {stoneSpots &&
        stones.map(({ id, x, y }) => (
          <g key={id} transform={`translate(${x} ${y}) ${scale}`}>
            <StoneDot read={readIds.includes(id)} />
          </g>
        ))}

      <g ref={heroRef} transform={`translate(${heroStart.x} ${heroStart.y})`}>
        <g transform={scale}>
          <HeroDot />
        </g>
      </g>
    </svg>
  );
}

export default MiniMap;

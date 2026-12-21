import { Fragment } from "react";
import { ART } from "./villageArt";
import { besides, HEROES } from "./heroes";

// ნიშნების ზომები 1100 ერთეულის სიმაღლის რუკაზეა გათვლილი, ამიტომ დიდი ჩანს:
// ეკრანზე ყველაფერი დაახლოებით რვაჯერ მცირდება.
const MARKS_HEIGHT = 1100;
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
  return <circle r="92" fill="#fff" stroke={found ? "#218838" : "#074173"} strokeWidth={found ? 26 : 12} />;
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

export function MiniMapLegend({ place }) {
  return (
    <ul className="village-game__legend">
      <li>
        {HEROES.map(({ id, name, color }) => (
          <Fragment key={id}>
            <LegendMark size={60}>
              <HeroDot color={color} />
            </LegendMark>
            {name}
          </Fragment>
        ))}
      </li>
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

/**
 * MiniMap
 * იმ ადგილის პატარა რუკა, სადაც პერსონაჟები არიან: ისინი, ქვები, კარი და საგნები.
 *
 * პერსონაჟები ყოველ კადრზე მოძრაობენ, ამიტომ მათ ნიშნებს heroMarks-ით პირდაპირ
 * ვაადგილებთ. React-ის state-ით გვერდი წამში 60-ჯერ თავიდან დაიხატებოდა.
 */
function MiniMap({ place, heroMarks, stones, readIds, foundIds, movedItems }) {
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
      aria-label="პატარა რუკა: სად არიან გოგო და ბიჭი და სად არის ქვები, კარი და საგნები"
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

      {HEROES.map((hero) => {
        const { x, y } = besides(heroStart, hero);
        return (
          <g
            key={hero.id}
            ref={(mark) => {
              heroMarks.current[hero.id] = mark;
            }}
            transform={`translate(${x} ${y})`}
          >
            <g transform={scale}>
              <HeroDot color={hero.color} />
            </g>
          </g>
        );
      })}
    </svg>
  );
}

export default MiniMap;

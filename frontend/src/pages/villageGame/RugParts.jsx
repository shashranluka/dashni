import { SPOOL_SIZE } from "./rugRules";
import { BAND, MOTLEY_ID, TONES } from "./rugTones";

const OUTLINE = "#3b2a1e";
// ამაზე გრძელი სიტყვა ფირფიტაზე მხოლოდ წვრილად ეტევა.
const LONG_WORD = 7;

const MOTLEY = ["#b3322f", "#f1e8d5", "#4f7d44", "#e0a92e", "#3f86c9"];

/** ჭრელი ძაფის ნახატი. ფანჯარაში ერთხელ უნდა იდოს, რომ ჭრელი ძაფი სადმე გამოჩნდეს. */
export function MotleyYarn() {
  return (
    <defs>
      <pattern id={MOTLEY_ID} width={MOTLEY.length * 6} height="6" patternUnits="userSpaceOnUse" patternTransform="skewX(-25)">
        {MOTLEY.map((fill, index) => (
          <rect key={fill} x={index * 6} width="6" height="6" fill={fill} />
        ))}
      </pattern>
    </defs>
  );
}

/** ფარდაგის ერთი ზოლი. isLoose: ქვედა კიდეა და ძაფის ბოლოები ჩამოშლილია. */
export function Band({ color, isLoose, isPulled }) {
  const { fill, mark } = TONES[color];
  const { width, height } = BAND;
  return (
    <g className={isPulled ? "village-game__pulled" : ""}>
      {isLoose && (
        <path
          d={`M12 ${height - 1}q-4 7 1 13M28 ${height - 1}q4 6 0 11M46 ${height - 1}q-4 8 1 14M66 ${height - 1}q5 6 0 12`}
          fill="none"
          stroke={fill}
          strokeWidth="3"
          strokeLinecap="round"
        />
      )}
      <rect width={width} height={height} fill={fill} stroke={OUTLINE} strokeWidth="1" />
      <path d={`M0 5h${width}M0 ${height - 5}h${width}`} stroke={mark} strokeWidth="1" opacity="0.35" />
    </g>
  );
}

/**
 * კოჭი. თვითონ ხისაა და რომელი ფერისთვისაა, მხოლოდ წარწერიდან ჩანს: ფერს მასზე დახვეული ძაფი აჩენს.
 * wound: რამდენი ზოლის ძაფი ახვევია უკვე.
 */
export function Spool({ color, wound }) {
  const { fill, mark } = TONES[color];
  const layer = 24 / SPOOL_SIZE;
  return (
    <g stroke={OUTLINE} strokeWidth="2" strokeLinejoin="round">
      <path d="M20 20h40v25H20z" fill="#ecd3a3" />
      {Array.from({ length: wound }, (_, index) => (
        <g key={index} transform={`translate(0 ${44 - (index + 1) * layer})`}>
          <rect x="10" width="60" height={layer} rx="4" fill={fill} />
          <path d={`M16 ${layer / 2}l48 1`} stroke={mark} strokeWidth="1.5" />
        </g>
      ))}
      <rect x="8" y="43" width="64" height="8" rx="4" fill="#c98f55" />
      <SpoolPlate color={color} />
    </g>
  );
}

/** კოჭის ფირფიტა ფერის სახელით. */
export function SpoolPlate({ color }) {
  const { word } = TONES[color];
  return (
    <>
      <rect x="1" y="1" width="78" height="20" rx="5" fill="#fdf6e6" stroke={OUTLINE} strokeWidth="2" />
      <text
        x="40"
        y="16"
        textAnchor="middle"
        fontSize={word.length > LONG_WORD ? 12 : 15}
        fontWeight="700"
        fill={OUTLINE}
        stroke="none"
      >
        {word}
      </text>
    </>
  );
}

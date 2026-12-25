// სახურავის ჭრილი, გვერდიდან. ქანობის გასწვრივ x კარნიზიდან კეხამდე იზრდება, y ზემოთ მცირდება.
export const VIEW = { width: 400, height: 290 };
export const EAVE = { x: 40, y: 196 };
export const SLOPE = 25;
export const SLOPE_LENGTH = 360;
export const FLOOR = 262;

const COVERED = 340;
// ქვა კარნიზს ოდნავ სცდება და ზედა რიგის ქვეშაც შედის.
const OVERHANG = 10;
const OVERLAP = 18;
const THICKNESS = 11;
// ძელის სისქე: ამდენით დაბლა ჩნდება წვეთი შიგნით.
const RAFTER = 22;

const range = (count) => Array.from({ length: count }, (_, index) => index);

/** ქანობის წერტილი ნახატში. */
export const onSlope = ({ x, y }) => {
  const angle = (SLOPE * Math.PI) / 180;
  return {
    x: EAVE.x + x * Math.cos(angle) + y * Math.sin(angle),
    y: EAVE.y - x * Math.sin(angle) + y * Math.cos(angle),
  };
};

const spanOf = (row, rows) => {
  const step = COVERED / rows;
  return { tail: row * step - OVERHANG, head: (row + 1) * step - OVERHANG + OVERLAP };
};

/** რიგების ადგილები: ამათ აჭერს მოთამაშე. */
export const slotsOf = (rows) => range(rows).map((row) => ({ x: (row * COVERED) / rows - OVERHANG, width: COVERED / rows }));

/** სად უჭირავს ჭერს განივი ძელები, რომლებსაც ქვების თავები ეყრდნობა. */
export const battensOf = (rows) => range(rows).map((row) => spanOf(row, rows).head - 13);

/**
 * როგორ დევს ქვები. order რიგებია იმ თანმიმდევრობით, როგორითაც დაიდო, 0 ყველაზე ქვედაა.
 * რომელიც მერე დაიდო, მეზობელს ზემოდან ადევს.
 */
export const layDown = (order, rows) =>
  order.map((row, index) => {
    const wasLaid = (other) => order.slice(0, index).includes(other);
    const { tail, head } = spanOf(row, rows);
    const tailY = wasLaid(row - 1) ? -THICKNESS : 0;
    const headY = wasLaid(row + 1) ? -THICKNESS : 0;
    return {
      row,
      corners: [[tail, tailY], [head, headY], [head, headY - THICKNESS], [tail, tailY - THICKNESS]],
      top: { tail: { x: tail, y: tailY - THICKNESS }, head: { x: head, y: headY - THICKNESS } },
    };
  });

/** რიგები, რომლებიც ზედა მეზობელს ზემოდან ადევს: იქ წყალი შიგნით ჩადის. */
export const findLeaks = (order, rows) =>
  range(rows - 1).filter((row) => order.indexOf(row) > order.indexOf(row + 1));

/** სად ჩნდება წვეთი შიგნით, თუ row რიგი ზედა მეზობელს ზემოდან ადევს. */
export const leakSpot = (row, rows) => onSlope({ x: spanOf(row, rows).head - OVERLAP / 2, y: RAFTER });

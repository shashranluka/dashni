const CELL = 10;
// რამდენით ვასქელებთ დაბრკოლებებს, რომ პერსონაჟი მათ შორის მართლა ეტეოდეს.
const MARGIN = { side: 16, above: 3, below: 17 };

const NEIGHBOURS = [
  [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1],
];

/**
 * createPathField
 * რუკას უჯრებად ყოფს და მიზნიდან ყველა უჯრამდე მანძილს ითვლის. ამის შემდეგ
 * ნებისმიერი წერტილიდან გზის გაგება მარტივია: ყოველ ჯერზე იმ მეზობელზე
 * გადავდივართ, რომელიც მიზანთან უფრო ახლოსაა.
 *
 * @param {object} place
 * @param {{ width: number, height: number }} place.size
 * @param {ReturnType<typeof import("./area").createArea>} place.area - სავალი ადგილი
 * @param {{ x: number, y: number, width: number, height: number }[]} obstacles - x, y ზედა მარცხენა კუთხეა
 * @param {{ x: number, y: number, body: { width: number, height: number } }} target
 * @returns {(from: { x: number, y: number }, steps: number) => { x: number, y: number } | null}
 *   წერტილი გზაზე არა უმეტეს steps უჯრით წინ, რომლამდეც პირდაპირ გაივლის; null, თუ იქიდან
 *   მიზნამდე გზა არ არის
 */
export const createPathField = ({ size, area }, obstacles, target) => {
  const columns = Math.ceil(size.width / CELL);
  const rows = Math.ceil(size.height / CELL);
  const distance = new Int32Array(columns * rows).fill(-1);
  const blocked = new Uint8Array(columns * rows);
  const isInside = (column, row) => column >= 0 && row >= 0 && column < columns && row < rows;
  const spotOf = (cell) => ({ x: (cell % columns) * CELL, y: Math.floor(cell / columns) * CELL });

  const eachCell = ({ x, y, width, height }, margin, visit) => {
    const lastColumn = Math.floor((x + width + margin.side) / CELL);
    const lastRow = Math.floor((y + height + margin.below) / CELL);
    for (let row = Math.ceil((y - margin.above) / CELL); row <= lastRow; row += 1) {
      for (let column = Math.ceil((x - margin.side) / CELL); column <= lastColumn; column += 1) {
        if (isInside(column, row)) visit(row * columns + column);
      }
    }
  };

  obstacles.forEach((obstacle) => eachCell(obstacle, MARGIN, (cell) => { blocked[cell] = 1; }));

  // მიზანი თვითონ დაბრკოლებაა, ამიტომ ათვლა მის გარშემო თავისუფალი უჯრებიდან იწყება.
  const { width, height } = target.body;
  const queue = [];
  eachCell(
    { x: target.x - width / 2, y: target.y - height, width, height },
    { side: MARGIN.side + CELL, above: MARGIN.above + CELL, below: MARGIN.below + CELL },
    (cell) => {
      if (blocked[cell] || !area.contains(spotOf(cell))) return;
      distance[cell] = 0;
      queue.push(cell);
    },
  );

  const neighboursOf = (cell) => {
    const column = cell % columns;
    const row = Math.floor(cell / columns);
    return NEIGHBOURS.filter(([dx, dy]) => isInside(column + dx, row + dy)).map(([dx, dy]) => cell + dy * columns + dx);
  };

  for (let i = 0; i < queue.length; i += 1) {
    neighboursOf(queue[i]).forEach((cell) => {
      if (blocked[cell] || distance[cell] !== -1 || !area.contains(spotOf(cell))) return;
      distance[cell] = distance[queue[i]] + 1;
      queue.push(cell);
    });
  }

  const closest = (cells) =>
    cells.filter((cell) => distance[cell] !== -1).sort((a, b) => distance[a] - distance[b])[0];

  return ({ x, y }, steps) => {
    const column = Math.min(Math.round(x / CELL), columns - 1);
    const start = Math.min(Math.round(y / CELL), rows - 1) * columns + column;
    const isOpen = (cell) => area.isOpen({ x, y }, spotOf(cell));
    // დაბრკოლებაზე ან ნაპირზე მიკრული შეიძლება დაკავებულ უჯრაში მოხვდეს: მაშინ მეზობლიდან ვიწყებთ,
    // ოღონდ არა მდინარის გაღმიდან.
    const around = () => neighboursOf(start).flatMap(neighboursOf);
    let cell = closest([start]) ?? closest(around().filter(isOpen)) ?? closest(around());
    if (cell === undefined) return null;

    for (let step = 0; step < steps && distance[cell] > 0; step += 1) {
      const next = closest(neighboursOf(cell));
      if (step > 0 && !isOpen(next)) break;
      cell = next;
    }
    return spotOf(cell);
  };
};

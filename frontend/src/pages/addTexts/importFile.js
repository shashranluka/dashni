import { parseDelimitedLine } from "../../utils/parseDelimitedLine";

// CSV/TSV ფაილს (სათაურის სტრიქონით) ჩანაწერებად ყოფს.
// aliases: ფაილის სვეტის სახელი (პატარა ასოებით) → ჩანაწერის ველი; სხვა სვეტები იგნორდება.
// აბრუნებს { rows, columns }-ს ან { error }-ს (მაგ. აკლია სავალდებულო სვეტი).
// columns ფაილის ცნობილი სვეტებია ფაილის რიგით და სახელით: წინასწარი ცხრილი ზუსტად მათ აჩვენებს.
export const parseImportFile = (content, aliases, requiredFields) => {
  const lines = content
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .filter((line) => line.trim());
  if (!lines.length) return { error: "ფაილში ჩანაწერები ვერ მოიძებნა" };

  const delimiter = lines[0].includes("\t") ? "\t" : ",";
  const fieldIndexes = {};
  const columns = [];
  parseDelimitedLine(lines[0], delimiter).forEach((cell, index) => {
    const field = aliases[cell.toLowerCase()];
    if (field && fieldIndexes[field] === undefined) {
      fieldIndexes[field] = index;
      columns.push({ header: cell, field });
    }
  });
  const missing = requiredFields.filter((field) => fieldIndexes[field] === undefined);
  if (missing.length) {
    return { error: `ფაილის პირველ სტრიქონს აკლია სვეტები: ${missing.join(", ")}` };
  }

  const fields = [...new Set(Object.values(aliases))];
  const rows = lines.slice(1).map((line, index) => {
    const cells = parseDelimitedLine(line, delimiter);
    // number ჩანაწერის რიგითი ნომერია 1-დან (სათაურის სტრიქონის გარეშე): ცხრილის # და შეცდომები მას აჩვენებს.
    const row = { number: index + 1 };
    for (const field of fields) {
      row[field] = fieldIndexes[field] === undefined ? "" : cells[fieldIndexes[field]] || "";
    }
    return row;
  });
  return rows.length ? { rows, columns } : { error: "ფაილში სათაურის გარდა სტრიქონი არ არის" };
};

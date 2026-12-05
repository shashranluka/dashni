// CSV/TSV ფაილის ერთ სტრიქონს უჯრებად ყოფს. ბრჭყალებში მოქცეული გამყოფი უჯრის ნაწილია,
// "" კი ბრჭყალებს შიგნით ერთ ბრჭყალს ნიშნავს. უჯრები გასუფთავებულია (trim).
// სტრიქონის გადატანა უჯრის შიგნით მხარდაჭერილი არ არის: ფაილი სტრიქონებად ჯერ გამომძახებელი ყოფს.
export const parseDelimitedLine = (line, delimiter) => {
  const cells = [];
  let cell = "";
  let quoted = false;

  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    if (char === '"') {
      if (quoted && line[index + 1] === '"') {
        cell += '"';
        index += 1;
      } else {
        quoted = !quoted;
      }
    } else if (char === delimiter && !quoted) {
      cells.push(cell.trim());
      cell = "";
    } else {
      cell += char;
    }
  }

  cells.push(cell.trim());
  return cells;
};

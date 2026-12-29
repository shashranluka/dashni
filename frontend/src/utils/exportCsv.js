// ცარიელი მასივის დაცვით და ფორმულის ინექციის განეიტრალებით CSV ფაილის ჩამოტვირთვა.
// Excel/Google Sheets ამ სიმბოლოებით დაწყებულ უჯრას ფორმულად აღიქვამს, ამიტომ წინ აპოსტროფს ვუმატებთ.
const FORMULA_PREFIX = /^[=+\-@\t\r]/;

const formatCsvCell = (value) => {
  const str = String(value ?? "");
  const safe = FORMULA_PREFIX.test(str) ? `'${str}` : str;
  // CSV სტანდარტით ბრჭყალები ორმაგდება და მთლიანი უჯრა ბრჭყალებში ისმება.
  return `"${safe.replace(/"/g, '""')}"`;
};

export const exportCSV = (data, filename = "export.csv") => {
  // ცარიელ სიაზე Object.keys(data[0]) შეცდომას ისვრის, ამიტომ ექსპორტი არ ეშვება.
  if (!Array.isArray(data) || data.length === 0) return;

  const headers = Object.keys(data[0]).map(formatCsvCell).join(",");
  const rows = data
    .map((row) => Object.values(row).map(formatCsvCell).join(","))
    .join("\n");

  const blob = new Blob([`${headers}\n${rows}`], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};

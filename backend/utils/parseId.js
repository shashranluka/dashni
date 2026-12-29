// PostgreSQL INTEGER (32-ბიტიანი) სვეტის მაქსიმალური მნიშვნელობა (2^31 - 1).
export const MAX_INT = 2147483647;

// ამოწმებს დადებით მთელ ID-ს PostgreSQL INTEGER-ის ფარგლებში (1..2147483647).
// არავალიდურ მნიშვნელობაზე (მაგ. "5abc", 0, უარყოფითი, boolean ან > MAX_INT) აბრუნებს null-ს,
// რომ კონტროლერმა ბაზის 500 შეცდომის ნაცვლად 400 დააბრუნოს.
export const parseId = (value) => {
  if (typeof value === "number") {
    return Number.isInteger(value) && value > 0 && value <= MAX_INT ? value : null;
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!/^\d{1,10}$/.test(trimmed)) return null;
    const id = Number(trimmed);
    return id > 0 && id <= MAX_INT ? id : null;
  }
  return null;
};

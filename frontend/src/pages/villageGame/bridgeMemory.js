const STORAGE_KEY = "village-game-bridge";
const MENDED = "mended";

/** ბიჭმა ბარის ხიდი ერთხელ მაინც შეაკეთა. */
export const isBridgeMended = () => {
  try {
    return localStorage.getItem(STORAGE_KEY) === MENDED;
  } catch {
    // ბრაუზერმა შენახვა აკრძალა.
    return false;
  }
};

export const rememberBridge = () => {
  try {
    localStorage.setItem(STORAGE_KEY, MENDED);
  } catch {
    // ბარში ხიდი ისევ ჩატეხილი გამოჩნდება.
  }
};

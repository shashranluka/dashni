const STORAGE_KEY = "village-game-camera";

const load = () => {
  try {
    return Number(localStorage.getItem(STORAGE_KEY)) || 1;
  } catch {
    // ბრაუზერმა შენახვა აკრძალა.
    return 1;
  }
};

/**
 * CameraChoice
 * რამდენად ახლოს ურჩევნია მოთამაშეს კამერა. 1 ჩვეულებრივი სიმაღლეა, მეტი უფრო ახლოსაა.
 * არჩევანი ეზოსა და სახლისთვის საერთოა და შემდეგ თამაშშიც გრძელდება.
 */
class CameraChoice {
  /** @param {(end: "near" | "far" | null) => void} onEnd - კამერა ბოლომდეა მიახლოებული ან დაშორებული */
  constructor(onEnd) {
    this.closeness = load();
    this.end = null;
    this.onEnd = onEnd;
  }

  setEnd(end) {
    if (end === this.end) return;
    this.end = end;
    this.onEnd(end);
  }

  save() {
    try {
      localStorage.setItem(STORAGE_KEY, this.closeness);
    } catch {
      // არჩევანი მხოლოდ ამ თამაშში დარჩება.
    }
  }
}

export default CameraChoice;

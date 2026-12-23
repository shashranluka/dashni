import { useEffect, useRef, useState } from "react";

/** კლავიში, რომელიც თამაშს მთელ ეკრანზე შლის და უკან აპატარავებს. */
export const FULL_KEY = { code: "KeyF", label: "F" };

// iPad-ზე ბრაუზერის სრული ეკრანი თითის ქვემოთ გასმაზე იხურება, ჯოისტიკი კი სწორედ ასე
// იმართება, ამიტომ იქ თამაში მხოლოდ ბრაუზერის ფანჯარას ავსებს.
const isAppleTouch = /Mac|iPad|iPhone/.test(navigator.platform) && navigator.maxTouchPoints > 1;

/**
 * useFullScreen
 * ელემენტს მთელ ეკრანზე შლის. isFull-ის მიხედვით CSS ყოველთვის ავსებს ფანჯარას, ბრაუზერის
 * სრული ეკრანი კი მას ემატება, სადაც შეიძლება: iPhone-სა და ძველ Safari-ს ის არ აქვს.
 */
export const useFullScreen = () => {
  const ref = useRef(null);
  const [isFull, setIsFull] = useState(false);

  // Esc-ს სრული ეკრანიდან გამოსვლისას ბრაუზერი თვითონ იჭერს და მხოლოდ ამით გვატყობინებს.
  useEffect(() => {
    const handleChange = () => setIsFull(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", handleChange);
    return () => document.removeEventListener("fullscreenchange", handleChange);
  }, []);

  // თამაშის უკან დარჩენილი გვერდი აღარ უნდა გადაადგილდებოდეს.
  useEffect(() => {
    if (!isFull) return undefined;
    const { style } = document.documentElement;
    style.overflow = "hidden";
    return () => {
      style.overflow = "";
    };
  }, [isFull]);

  const enter = () => {
    setIsFull(true);
    // თუ ბრაუზერმა უარი თქვა, თამაში ფანჯარას მაინც ავსებს.
    if (!isAppleTouch) ref.current.requestFullscreen?.().catch(() => {});
  };

  const leave = () => {
    setIsFull(false);
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  };

  return { ref, isFull, enter, leave };
};

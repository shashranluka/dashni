// SVG იმაზე დიდ ზომაში იხატება, ვიდრე ეკრანზე ჩანს, რომ ტელეფონის
// მკვრივ ეკრანზეც მკაფიო იყოს.
export const ART_SCALE = 2;

// ნახატის სიმაღლის რა ნაწილზეა წერტილი, რომელიც მიწას ეხება.
export const BASELINE = 0.93;

// ვისაც ზედმეტი მოძრაობა აწუხებს და ეს მოწყობილობის პარამეტრებში მითითებული აქვს.
export const IS_CALM = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

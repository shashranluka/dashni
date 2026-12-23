// SVG იმაზე დიდ ზომაში იხატება, ვიდრე ეკრანზე ჩანს, რომ ტელეფონის
// მკვრივ ეკრანზეც მკაფიო იყოს.
export const ART_SCALE = 2;

// ნახატის სიმაღლის რა ნაწილზეა წერტილი, რომელიც მიწას ეხება.
export const BASELINE = 0.93;

// ვისაც ზედმეტი მოძრაობა აწუხებს და ეს მოწყობილობის პარამეტრებში მითითებული აქვს.
export const IS_CALM = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const FONT = '"ICL Symbol", sans-serif';

// წარწერები და ნიშნები ყოველთვის ყველაფრის ზემოთ ჩანს.
export const LABEL_DEPTH = 10000;

// ღრუბლები საგნებისა და პერსონაჟის ზემოთაა, წარწერების ქვემოთ.
export const CLOUD_DEPTH = 9000;

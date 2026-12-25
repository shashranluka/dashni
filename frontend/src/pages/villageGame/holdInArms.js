// სად უჭირავს პერსონაჟს და სად კიდია ცხენზე: ფეხების წერტილიდან, მარჯვნივ მიმავალს.
const ARMS = { x: 14, y: -17 };
const SADDLE = { x: -34, y: -46 };

/** კასრს ან ქვას პერსონაჟის ხელში ხატავს, ცხენზე მჯდომს კი უნაგირზე ჰკიდებს. */
export const holdInArms = ({ hero, horse }, item) => {
  const isRiding = Boolean(horse?.isRidden);
  const { x, y } = isRiding ? SADDLE : ARMS;
  const isFlipped = isRiding ? horse.view.scaleX < 0 : hero.sprite.flipX;
  // პირდაპირ ან ზურგით მდგომს ტვირთი შუაში უჭირავს.
  const side = isRiding || hero.view.includes("side") ? 1 : 0;
  // ზურგიდან მას ტანი ფარავს.
  const isBehind = !isRiding && hero.view.endsWith("up");
  const size = isRiding ? 1 : hero.size;
  item.picture.setPosition(hero.x + (isFlipped ? -x : x) * side * size, hero.y + y * size).setDepth(hero.y + (isBehind ? -0.5 : 0.5));
  // რუკამ ძველ ადგილას რომ არ აჩვენოს.
  item.x = hero.x;
  item.y = hero.y;
};

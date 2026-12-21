// თამაშის ნახატები. ჯერჯერობით დროებითია და ნამდვილით ჩანაცვლდება.
//
// ?raw ფაილს ტექსტად კითხულობს, ამიტომ SVG თამაშის კოდთან ერთად ჩამოიტვირთება
// და ცალკე მოთხოვნა არ სჭირდება. SVG-ში მხოლოდ ლათინური სიმბოლოები უნდა ეწეროს,
// თორემ btoa შეცდომას მოგვცემს.
import bear from "../../assets/village-game/bear.svg?raw";
import bird from "../../assets/village-game/bird.svg?raw";
import cauldron from "../../assets/village-game/cauldron.svg?raw";
import fire from "../../assets/village-game/fire.svg?raw";
import ground from "../../assets/village-game/ground.svg?raw";
import hero from "../../assets/village-game/hero.svg?raw";
import hut from "../../assets/village-game/hut.svg?raw";
import strawberry from "../../assets/village-game/strawberry.svg?raw";
import tower from "../../assets/village-game/tower.svg?raw";
import tree from "../../assets/village-game/tree.svg?raw";

const toDataUrl = (svg) => `data:image/svg+xml;base64,${btoa(svg)}`;

export const ART = {
  bear: toDataUrl(bear),
  bird: toDataUrl(bird),
  cauldron: toDataUrl(cauldron),
  fire: toDataUrl(fire),
  ground: toDataUrl(ground),
  hero: toDataUrl(hero),
  hut: toDataUrl(hut),
  strawberry: toDataUrl(strawberry),
  tower: toDataUrl(tower),
  tree: toDataUrl(tree),
};

// hero.svg კადრების ბადეა: 3 სვეტი (დგას, ნაბიჯი 1, ნაბიჯი 2) და
// 3 მწკრივი (წინიდან, ზურგიდან, გვერდიდან მარჯვნივ).
export const HERO_FRAME = { width: 64, height: 88 };

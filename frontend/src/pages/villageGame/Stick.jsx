import { useEffect, useRef, useState } from "react";
import { FACES } from "./villageArt";

// რამდენ პიქსელზე უნდა გასცდეს თითი ცენტრს, რომ პერსონაჟი დაიძრას.
const DEAD_ZONE = 12;
const MAX_SHIFT = 30;
const EIGHTH = Math.PI / 4;

// თითის ადგილი ცენტრიდან → რვიდან უახლოესი მიმართულება.
const directionOf = (dx, dy) => {
  if (Math.hypot(dx, dy) < DEAD_ZONE) return { x: 0, y: 0 };
  const angle = Math.round(Math.atan2(dy, dx) / EIGHTH) * EIGHTH;
  return { x: Math.round(Math.cos(angle)), y: Math.round(Math.sin(angle)) };
};

/**
 * Stick
 * ერთი პერსონაჟის ჯოისტიკი ტელეფონისთვის: მარცხენა ცერით ერთს ვმართავთ, მარჯვენათი
 * მეორეს. კომპიუტერზე CSS მალავს.
 */
function Stick({ hero, onChange }) {
  const { id, name, side } = hero;
  const [shift, setShift] = useState({ x: 0, y: 0 });
  const sentRef = useRef("0,0");
  const stickRef = useRef(null);

  const send = (direction) => {
    const key = `${direction.x},${direction.y}`;
    if (key === sentRef.current) return;
    sentRef.current = key;
    onChange(id, direction);
  };

  const follow = ({ clientX, clientY }) => {
    const { left, top, width, height } = stickRef.current.getBoundingClientRect();
    const dx = clientX - left - width / 2;
    const dy = clientY - top - height / 2;
    const scale = Math.min(MAX_SHIFT / (Math.hypot(dx, dy) || 1), 1);
    setShift({ x: dx * scale, y: dy * scale });
    send(directionOf(dx, dy));
  };

  const press = (e) => {
    // თითი ჯოისტიკს რომ გასცდეს, მოძრაობას და აშვებას მაინც გავიგებთ.
    e.currentTarget.setPointerCapture(e.pointerId);
    follow(e);
  };

  const release = () => {
    setShift({ x: 0, y: 0 });
    send({ x: 0, y: 0 });
  };

  // ქვემოთ ერთხელ მიბმული მსმენელი ყოველთვის ბოლო follow-სა და release-ს იძახებს.
  const handlersRef = useRef({ follow, release });
  useEffect(() => {
    handlersRef.current = { follow, release };
  });

  // iOS 12-ის Safari-ს pointer-ის მოვლენები არ აქვს, ამიტომ იქ შეხებას ვუსმენთ. მსმენელი
  // პირდაპირ ებმის, რადგან React-ის touchmove-ში გვერდის გადაადგილებას ვერ შევაჩერებთ.
  useEffect(() => {
    if (window.PointerEvent) return undefined;
    const stick = stickRef.current;
    const onTouch = (e) => {
      e.preventDefault();
      // targetTouches-ში მხოლოდ ის თითია, რომელიც ამ ჯოისტიკზე დაიდო.
      const [finger] = e.targetTouches;
      if (finger) handlersRef.current.follow(finger);
      else handlersRef.current.release();
    };
    const types = ["touchstart", "touchmove", "touchend", "touchcancel"];
    types.forEach((type) => stick.addEventListener(type, onTouch, { passive: false }));
    return () => types.forEach((type) => stick.removeEventListener(type, onTouch));
  }, []);

  return (
    <div
      ref={stickRef}
      className={`village-game__stick village-game__stick--${side}`}
      role="group"
      aria-label={`${name}: მართვა`}
      onPointerDown={press}
      onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && follow(e)}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
      onContextMenu={(e) => e.preventDefault()}
    >
      <img src={FACES[id]} alt="" draggable={false} style={{ transform: `translate(${shift.x}px, ${shift.y}px)` }} />
    </div>
  );
}

export default Stick;

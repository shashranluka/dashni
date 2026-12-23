import { useState } from "react";
import GameRound from "./GameRound";
import PlaceChoice from "./PlaceChoice";
import { useFullScreen } from "./useFullScreen";
import "./VillageGame.scss";

function VillageGame() {
  const [region, setRegion] = useState(null);
  const [round, setRound] = useState(1);
  // აქაა და არა GameRound-ში, რომ თავიდან თამაშისას ეკრანი გაშლილი დარჩეს.
  const fullScreen = useFullScreen();

  const handleLeave = () => {
    fullScreen.leave();
    setRegion(null);
  };

  return (
    <div ref={fullScreen.ref} className={`village-game ${fullScreen.isFull ? "village-game--full" : ""}`}>
      {region ? (
        <GameRound
          key={round}
          region={region}
          onPlayAgain={() => setRound((prev) => prev + 1)}
          onLeave={handleLeave}
          isFull={fullScreen.isFull}
          onToggleFull={fullScreen.isFull ? fullScreen.leave : fullScreen.enter}
        />
      ) : (
        <PlaceChoice onChoose={setRegion} />
      )}
    </div>
  );
}

export default VillageGame;

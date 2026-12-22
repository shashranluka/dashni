import { useState } from "react";
import GameRound from "./GameRound";
import PlaceChoice from "./PlaceChoice";
import "./VillageGame.scss";

function VillageGame() {
  const [region, setRegion] = useState(null);
  const [round, setRound] = useState(1);

  return (
    <div className="village-game">
      {region ? (
        <GameRound
          key={round}
          region={region}
          onPlayAgain={() => setRound((prev) => prev + 1)}
          onLeave={() => setRegion(null)}
        />
      ) : (
        <PlaceChoice onChoose={setRegion} />
      )}
    </div>
  );
}

export default VillageGame;

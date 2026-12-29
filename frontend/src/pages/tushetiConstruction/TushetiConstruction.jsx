import { useState } from 'react';
import './TushetiConstruction.scss';
import constructionJpeg from '../../assets/tusheti-construction/tusheti-construction-1.jpeg';
import constructionWebp from '../../assets/tusheti-construction/tusheti-construction-1.webp';

function TushetiConstruction() {
  const [gameItems] = useState([
    { id: 1, label: 'ექსკავატორი', x: '44%', y: '31%' },
    { id: 2, label: 'ღრმა', x: '25%', y: '54%' },
    { id: 3, label: 'ფხვიერი ნიმუში', x: '50%', y: '60%' },
    { id: 4, label: 'მრავალი დამხმარე', x: '64%', y: '59%' },
    { id: 5, label: 'ღებინება', x: '60%', y: '80%' },
  ]);

  const [options] = useState([
    'ექსკავატორი',
    'ღრმა',
    'ფხვიერი ნიმუში',
    'მრავალი დამხმარე',
    'ღებინება',
  ].sort(() => Math.random() - 0.5));

  const [matches, setMatches] = useState({});
  const [selectedNumber, setSelectedNumber] = useState(null);
  const [feedback, setFeedback] = useState('');
  const [score, setScore] = useState(0);

  const handleNumberClick = (id) => {
    setSelectedNumber(selectedNumber === id ? null : id);
    setFeedback('');
  };

  const handleOptionClick = (option) => {
    if (!selectedNumber) return;

    const correctLabel = gameItems.find(item => item.id === selectedNumber)?.label;
    
    if (option === correctLabel) {
      setMatches(prev => ({ ...prev, [selectedNumber]: option }));
      setFeedback(`✓ სწორი! "${option}"`);
      setScore(prev => prev + 1);
      setSelectedNumber(null);
      setTimeout(() => setFeedback(''), 2000);
    } else {
      setFeedback(`✗ არასწორი. სცადე თავიდან!`);
      setTimeout(() => setFeedback(''), 1500);
    }
  };

  const resetGame = () => {
    setMatches({});
    setSelectedNumber(null);
    setFeedback('');
    setScore(0);
  };

  const allMatched = Object.keys(matches).length === gameItems.length;

  return (
    <div className="tusheti-construction">
      <h1>თუშეთში სახლის აშენება</h1>
      
      <div className="game-container">
        <div className="image-section">
          <div className="image-wrapper">
            {/* JPEG ძველი Safari-სთვისაა (iPad mini 2, iOS 12): WebP-ს ვერ ხსნის. */}
            <picture>
              <source srcSet={constructionWebp} type="image/webp" />
              <img src={constructionJpeg} alt="თუშეთის კონსტრუქცია" width="1204" height="672" />
            </picture>
            {gameItems.map(item => (
              <div
                key={item.id}
                className={`number-marker ${selectedNumber === item.id ? 'selected' : ''} ${matches[item.id] ? 'matched' : ''}`}
                style={{ left: item.x, top: item.y }}
                onClick={() => handleNumberClick(item.id)}
              >
                {item.id}
              </div>
            ))}
          </div>
          <div className="score-section">
            <p>სულ შესატყობი: {score}/{gameItems.length}</p>
            {allMatched && (
              <div className="success-message">
                🎉 გილოცავ! ყველა სწორი შეწყვილე!
              </div>
            )}
          </div>
        </div>

        <div className="cards-section">
          <div className="selected-info">
            {selectedNumber ? (
              <p>აირჩიე რიცხვი <strong>#{selectedNumber}</strong>-ის სახელი</p>
            ) : (
              <p>დააწკაპუნე რიცხვზე რომ დაიწყო</p>
            )}
          </div>

          {feedback && (
            <div className={`feedback ${feedback.startsWith('✓') ? 'correct' : 'incorrect'}`}>
              {feedback}
            </div>
          )}

          <div className="options-grid">
            {options.map((option, idx) => (
              <button
                key={idx}
                className={`option-card ${selectedNumber ? 'active' : 'inactive'} ${
                  Object.values(matches).includes(option) ? 'used' : ''
                }`}
                onClick={() => handleOptionClick(option)}
                disabled={!selectedNumber || Object.values(matches).includes(option)}
              >
                {option}
              </button>
            ))}
          </div>

          <button className="reset-btn" onClick={resetGame}>
            თავიდან დაწყება
          </button>
        </div>
      </div>
    </div>
  );
}

export default TushetiConstruction;

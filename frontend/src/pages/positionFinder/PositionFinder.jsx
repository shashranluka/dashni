import { useState, useRef } from 'react';
import './PositionFinder.scss';
import constructionImage from '../../assets/tusheti-construction/tusheti-construction-1.jpeg';

function PositionFinder() {
  const [positions, setPositions] = useState({
    1: null,
    2: null,
    3: null,
    4: null,
    5: null,
  });
  const [currentNumber, setCurrentNumber] = useState(1);
  const imageRef = useRef(null);

  const handleImageClick = (e) => {
    if (!imageRef.current) return;

    const rect = imageRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;

    setPositions(prev => ({
      ...prev,
      [currentNumber]: { x: x.toFixed(0), y: y.toFixed(0) }
    }));

    // Move to next number
    if (currentNumber < 5) {
      setCurrentNumber(currentNumber + 1);
    }
  };

  const generateCode = () => {
    const code = Object.entries(positions).map(([id, pos]) => {
      if (!pos) return `{ id: ${id}, label: '', x: '', y: '' },`;
      return `{ id: ${id}, label: '', x: '${pos.x}%', y: '${pos.y}%' },`;
    }).join('\n    ');
    
    return code;
  };

  return (
    <div className="position-finder">
      <h1>რიცხვების პოზიციების მოსაძებნი</h1>
      
      <div className="finder-container">
        <div className="image-section">
          <p>დააწკაპუნე რიცხვი <strong>#{currentNumber}</strong>-ის ადგილას</p>
          <div className="image-wrapper">
            <img 
              ref={imageRef}
              src={constructionImage} 
              alt="თუშეთის კონსტრუქცია"
              onClick={handleImageClick}
            />
            {Object.entries(positions).map(([id, pos]) => (
              pos && (
                <div
                  key={id}
                  className="marker"
                  style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                >
                  {id}
                </div>
              )
            ))}
          </div>
        </div>

        <div className="code-section">
          <h3>დაკოპირებული კოდი:</h3>
          <pre>{generateCode()}</pre>
          <button 
            onClick={() => {
              navigator.clipboard.writeText(`const [gameItems] = useState([
    ${generateCode()}
  ]);`);
              alert('კოპირებულია!');
            }}
          >
            კოდის კოპირება
          </button>

          <div className="positions-list">
            <h4>მიმდინარე პოზიციები:</h4>
            {Object.entries(positions).map(([id, pos]) => (
              <p key={id}>
                #{id}: {pos ? `x=${pos.x}%, y=${pos.y}%` : 'არჯერ არ დაწკაპუნა'}
              </p>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default PositionFinder;

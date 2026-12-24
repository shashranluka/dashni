
import { Link } from 'react-router-dom';
import './Home.scss';

function Home() {
  return (
    <div className="home">
      {/* <h1>მთავარი გვერდი</h1>
      <p>კეთილი იყოს თქვენი მობრძანება Dashni-ში!</p> */}

      <div className="home-links">
        <Link to="/tale-from-ada" className="home-link-card">
          ადას მიერ მოყოლილი ზღაპარი
        </Link>
        <Link to="/tusheti-construction" className="home-link-card">
          თუშეთში სახლის აშენება
        </Link>
        <Link to="/village-game" className="home-link-card">
          თამაში: სიტყვები სოფელში
        </Link>
        <Link to="/tbatana" className="home-link-card">
          ტბათანის რუკა
        </Link>
        <Link to="/lexicon-search" className="home-link-card">
          ლექსიკონებში ძიება
        </Link>
      </div>
    </div>
  );
}

export default Home;

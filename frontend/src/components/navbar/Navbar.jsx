import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { isEditorUser, isAdminUser, isPrivateContributorUser } from "../../utils/roles";
import "./Navbar.scss";

function Navbar() {
  const { user: currentUser, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);
  const triggerRef = useRef(null);
  const navigate = useNavigate();

  // მენიუ იხურება გარეთ დაწკაპუნებისას ან Escape ღილაკზე დაჭერისას.
  useEffect(() => {
    if (!open) return undefined;

    const handlePointerDown = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const handleLogout = async () => {
    setOpen(false);
    await logout();
    // context-ი თავად განაახლებს ინტერფეისს, ამიტომ გვერდის გადატვირთვა
    // (window.location.reload) აღარ არის საჭირო.
    navigate("/");
  };

  return (
    <nav className="navbar">
      <div className="navbar-container">
        <Link to="/" className="logo" aria-label="დაშნი — მთავარი გვერდი">
          <img src="/logo.png" alt="დაშნი" className="logo-img" />
        </Link>

        <div className="nav-links">
          {currentUser ? (
            <div className="user-menu" ref={menuRef}>
              <button
                ref={triggerRef}
                type="button"
                className="user-info"
                aria-expanded={open}
                aria-haspopup="menu"
                onClick={() => setOpen((prev) => !prev)}
              >
                <span>{currentUser.username}</span>
              </button>

              {open && (
                <div className="dropdown" role="menu">
                  {isPrivateContributorUser(currentUser) && (
                    <>
                      <Link to="/add-words" role="menuitem" onClick={() => setOpen(false)}>
                        სიტყვების დამატება
                      </Link>
                      <Link to="/my-words" role="menuitem" onClick={() => setOpen(false)}>
                        ჩემი სიტყვები
                      </Link>
                      <Link to="/my-texts" role="menuitem" onClick={() => setOpen(false)}>
                        ჩემი ტექსტები
                      </Link>
                      <Link to="/add-texts" role="menuitem" onClick={() => setOpen(false)}>
                        Lumosity-ს ლექსიკონი და ტექსტები
                      </Link>
                    </>
                  )}
                  {isEditorUser(currentUser) && (
                    <>
                      <Link to="/editor-page" role="menuitem" onClick={() => setOpen(false)}>
                        ზღაპრის ტექსტის რედაქტირება
                      </Link>
                      <Link to="/add-lexicons" role="menuitem" onClick={() => setOpen(false)}>
                        დაუმუშავებელი ლექსიკონების დამატება
                      </Link>
                      <Link to="/lexicon-search" role="menuitem" onClick={() => setOpen(false)}>
                        დაუმუშავებელ ლექსიკონებში ძიება
                      </Link>
                    </>
                  )}
                  {isAdminUser(currentUser) && (
                    <Link to="/admin" role="menuitem" onClick={() => setOpen(false)}>
                      ადმინ პანელი
                    </Link>
                  )}
                  <button type="button" role="menuitem" onClick={handleLogout} className="logout-btn">
                    გასვლა
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link to="/login">შესვლა</Link>
              <Link to="/register" className="register-btn">
                შექმნა
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}

export default Navbar;

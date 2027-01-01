import { lazy, Suspense, useEffect } from "react";
import { BrowserRouter as Router, Routes, Route, useLocation } from "react-router-dom";
import ErrorBoundary from "./components/ErrorBoundary/ErrorBoundary";
import Navbar from "./components/navbar/Navbar";
import Home from "./pages/home/Home";
import RequireAdmin from "./components/RequireAdmin/RequireAdmin";
import RequireEditor from "./components/RequireEditor/RequireEditor";
import RequirePrivateContributor from "./components/RequirePrivateContributor/RequirePrivateContributor";
import NotFound from "./pages/notFound/NotFound";
import VillageGameLoadError from "./pages/villageGame/VillageGameLoadError";
import { AuthProvider } from "./context/AuthContext";
import "./App.scss";

// მეორადი გვერდები მხოლოდ გახსნისას იტვირთება, რომ საწყისი JS ბანდლი პატარა და სწრაფი დარჩეს.
const Sentences = lazy(() => import("./pages/sentences/Sentences"));
const AudioToWordGame = lazy(() => import("./pages/audioToWordGame/AudioToWordGame"));
const Poligon = lazy(() => import("./pages/poligon/Poligon"));
const Login = lazy(() => import("./pages/login/Login"));
const Register = lazy(() => import("./pages/register/Register"));
const AdminPage = lazy(() => import("./pages/admin/AdminPage"));
const EditorPage = lazy(() => import("./pages/editor/EditorPage"));
const AddLexicons = lazy(() => import("./pages/addLexicons/AddLexicons"));
const LexiconSearchPage = lazy(() => import("./pages/lexiconSearch/LexiconSearchPage"));
const MyWords = lazy(() => import("./pages/myWords/MyWords"));
const AddWords = lazy(() => import("./pages/addWords/AddWords"));
const AddTexts = lazy(() => import("./pages/addTexts/AddTexts"));
const MyTexts = lazy(() => import("./pages/myTexts/MyTexts"));
const TushetiConstruction = lazy(() => import("./pages/tushetiConstruction/TushetiConstruction"));
const PositionFinder = lazy(() => import("./pages/positionFinder/PositionFinder"));
// თამაშის ძრავა (Phaser) დიდია, ამიტომ ცალკე იტვირთება და ჩავარდნაზე სპეციალურ შეტყობინებას აჩვენებს.
const VillageGame = lazy(() =>
  import("./pages/villageGame/VillageGame").catch(() => ({ default: VillageGameLoadError })),
);

const PAGE_LOADING_FALLBACK = <p style={{ padding: 40, textAlign: "center" }}>იტვირთება…</p>;

// თითოეული მარშრუტის ბრაუზერის ჩანართის სათაური (SEO და ხელმისაწვდომობისთვის).
const SITE_TITLE = "დაშნი";
const PAGE_TITLES = {
  "/": SITE_TITLE,
  "/tale-from-ada": `ადას მიერ მოყოლილი ზღაპარი — ${SITE_TITLE}`,
  "/tusheti-construction": `თუშეთში სახლის აშენება — ${SITE_TITLE}`,
  "/village-game": `თამაში: სიტყვები სოფელში — ${SITE_TITLE}`,
  "/lexicon-search": `ლექსიკონებში ძიება — ${SITE_TITLE}`,
  "/poligon": `პოლიგონი — ${SITE_TITLE}`,
  "/sentences": `წინადადებები — ${SITE_TITLE}`,
  "/login": `შესვლა — ${SITE_TITLE}`,
  "/register": `რეგისტრაცია — ${SITE_TITLE}`,
  "/my-words": `ჩემი სიტყვები — ${SITE_TITLE}`,
  "/add-words": `სიტყვების დამატება — ${SITE_TITLE}`,
  "/my-texts": `ჩემი ტექსტები — ${SITE_TITLE}`,
  "/add-texts": `ტექსტების დამატება — ${SITE_TITLE}`,
  "/editor-page": `ზღაპრის რედაქტირება — ${SITE_TITLE}`,
  "/add-lexicons": `ლექსიკონების დამატება — ${SITE_TITLE}`,
  "/admin": `ადმინ პანელი — ${SITE_TITLE}`,
};

function AppContent() {
  const { pathname } = useLocation();

  useEffect(() => {
    document.title = PAGE_TITLES[pathname] || SITE_TITLE;
  }, [pathname]);

  return (
    <>
      <div style={{ minHeight: "100vh" }}>
        <Navbar />
        {/* გვერდის შეცდომისას მენიუ ადგილზე რჩება. */}
        <ErrorBoundary resetKey={pathname}>
          <Suspense fallback={PAGE_LOADING_FALLBACK}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/sentences" element={<Sentences />} />
              <Route path="/tale-from-ada" element={<AudioToWordGame />} />
              <Route path="/poligon" element={<Poligon />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route
                path="/admin"
                element={
                  <RequireAdmin>
                    <AdminPage />
                  </RequireAdmin>
                }
              />
              <Route
                path="/editor-page"
                element={
                  <RequireEditor>
                    <EditorPage />
                  </RequireEditor>
                }
              />
              <Route
                path="/add-lexicons"
                element={
                  <RequireEditor>
                    <AddLexicons />
                  </RequireEditor>
                }
              />
              <Route path="/lexicon-search" element={<LexiconSearchPage />} />
              <Route path="/tusheti-construction" element={<TushetiConstruction />} />
              <Route path="/village-game" element={<VillageGame />} />
              {/* კოორდინატების მოსაძებნი ხელსაწყო — მხოლოდ dev სერვერზე, production-ში არ ჩანს. */}
              {import.meta.env.DEV && (
                <Route path="/position-finder" element={<PositionFinder />} />
              )}
              <Route
                path="/my-words"
                element={
                  <RequirePrivateContributor>
                    <MyWords />
                  </RequirePrivateContributor>
                }
              />
              <Route
                path="/add-words"
                element={
                  <RequirePrivateContributor>
                    <AddWords />
                  </RequirePrivateContributor>
                }
              />
              <Route
                path="/add-texts"
                element={
                  <RequirePrivateContributor>
                    <AddTexts />
                  </RequirePrivateContributor>
                }
              />
              <Route
                path="/my-texts"
                element={
                  <RequirePrivateContributor>
                    <MyTexts />
                  </RequirePrivateContributor>
                }
              />
              {/* ყველა დანარჩენი მისამართი — ბოლო უნდა იყოს. */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </ErrorBoundary>
      </div>
    </>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <Router>
        <AuthProvider>
          <AppContent />
        </AuthProvider>
      </Router>
    </ErrorBoundary>
  );
}

export default App;

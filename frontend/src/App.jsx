import { lazy, Suspense } from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Navbar from "./components/navbar/Navbar";
import Home from "./pages/home/Home";
import Words from "./pages/words/Words";
import Sentences from "./pages/sentences/Sentences";
import AudioToWordGame from "./pages/audioToWordGame/AudioToWordGame";
import Poligon from "./pages/poligon/Poligon";
import Login from "./pages/login/Login";
import Register from "./pages/register/Register";
import RequireAdmin from "./components/RequireAdmin/RequireAdmin";
import AdminPage from "./pages/admin/AdminPage";
import RequireEditor from "./components/RequireEditor/RequireEditor";
import EditorPage from "./pages/editor/EditorPage";
import AddLexicons from "./pages/addLexicons/AddLexicons";
import LexiconSearchPage from "./pages/lexiconSearch/LexiconSearchPage";
import MyWords from "./pages/myWords/MyWords";
import AddWords from "./pages/addWords/AddWords";
import AddTexts from "./pages/addTexts/AddTexts";
import MyTexts from "./pages/myTexts/MyTexts";
import RequirePrivateContributor from "./components/RequirePrivateContributor/RequirePrivateContributor";
import TushetiConstruction from "./pages/tushetiConstruction/TushetiConstruction";
import TbatanaMap from "./pages/tbatanaMap/TbatanaMap";
import PositionFinder from "./pages/positionFinder/PositionFinder";
import NotFound from "./pages/notFound/NotFound";
import VillageGameLoadError from "./pages/villageGame/VillageGameLoadError";
import { AuthProvider } from "./context/AuthContext";
import "./App.scss";

// თამაშის ძრავა (Phaser) დიდია, ამიტომ მხოლოდ თამაშის გვერდის გახსნისას ჩამოიტვირთება.
const VillageGame = lazy(() =>
  import("./pages/villageGame/VillageGame").catch(() => ({ default: VillageGameLoadError })),
);

function AppContent() {
  return (
    <>
      <div style={{ minHeight: "100vh" }}>
        <Navbar />
        <Routes>
          <Route path="/" element={<Home />} />
          {/* <Route path="/" element={<Listen />} /> */}
          <Route path="/words" element={<Words />} />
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
          <Route path="/tbatana" element={<TbatanaMap />} />
          <Route
            path="/village-game"
            element={
              <Suspense fallback={<p style={{ padding: 40, textAlign: "center" }}>იტვირთება…</p>}>
                <VillageGame />
              </Suspense>
            }
          />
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
      </div>
    </>
  );
}

function App() {
  return (
    <Router>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </Router>
  );
}

export default App;

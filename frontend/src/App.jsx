import { Navigate, Route, Routes } from "react-router-dom";
import { AppProvider, useApp } from "./context";
import Header from "./components/Header";
import Footer from "./components/Footer";
import Home from "./pages/Home";
import Recipes from "./pages/Recipes";
import Recipe from "./pages/Recipe";
import Login from "./pages/Login";
import Favorites from "./pages/Favorites";
import AddRecipe from "./pages/AddRecipe";
import Dashboard from "./pages/Dashboard";

// Route guard: send people away from pages they are not allowed to see.
export function Protected({ roles, children }) {
  const { user, ready } = useApp();
  if (!ready) return null;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}

function Shell() {
  const { t } = useApp();
  return (
    <>
      <a href="#main" className="skip">{t("Skip to content")}</a>
      <Header />
      <main id="main">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/recipes" element={<Recipes />} />
          <Route path="/recipes/:id" element={<Recipe />} />
          <Route path="/login" element={<Login />} />
          <Route path="/favorites" element={<Protected><Favorites /></Protected>} />
          <Route path="/add" element={<Protected><AddRecipe /></Protected>} />
          <Route path="/dashboard" element={<Protected roles={["moderator", "admin"]}><Dashboard /></Protected>} />
          <Route path="*" element={<section className="page"><h1>{t("Page not found")}</h1></section>} />
        </Routes>
      </main>
      <Footer />
    </>
  );
}

export default function App() {
  return <AppProvider><Shell /></AppProvider>;
}

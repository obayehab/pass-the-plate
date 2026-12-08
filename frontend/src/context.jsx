// Shared app state: who is signed in + a small "toast" message at the bottom of the screen.
import { createContext, useContext, useEffect, useState } from "react";
import { api } from "./api";
import { AR } from "./i18n";

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

export function AppProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);   // true once we know if someone is signed in
  const [toast, setToast] = useState("");
  const [lang, setLang] = useState(() => { try { return localStorage.getItem("lang") || "en"; } catch { return "en"; } });

  // when the language changes: flip the page direction (Arabic reads right-to-left) and remember the choice
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    try { localStorage.setItem("lang", lang); } catch {}
  }, [lang]);
  const t = (text) => (lang === "ar" && AR[text]) || text;   // translate: unknown text stays English

  useEffect(() => {
    api("/auth/me").then(setUser).catch(() => {}).finally(() => setReady(true));
  }, []);

  const showToast = (text) => {
    setToast(text);
    setTimeout(() => setToast(""), 4000);
  };

  return (
    <Ctx.Provider value={{ user, setUser, ready, showToast, lang, setLang, t }}>
      {children}
      <div className="toast" role="status" aria-live="polite">{toast}</div>
    </Ctx.Provider>
  );
}

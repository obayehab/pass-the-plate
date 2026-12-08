import { Link } from "react-router-dom";
import Wave from "./Wave";
import { useApp } from "../context";

export default function Footer() {
  const { t } = useApp();
  return (
    <footer>
      <Wave color="var(--green)" />
      <div className="footer">
        <img src="/logo-sm.png" alt="Pass The Plate" width="96" height="60" className="footer-logo" />
        <p>{t("Tell us what is in your kitchen. We pass you the plate.")}</p>
        <Link to="/recipes">{t("All recipes")}</Link>
      </div>
    </footer>
  );
}

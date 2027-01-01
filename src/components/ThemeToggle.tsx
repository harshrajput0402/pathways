"use client";
// themetoggle

import { useEffect, useState } from "react";

export function ThemeToggle() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("pathways-theme");
    const initial = saved === "dark";
    document.documentElement.dataset.theme = initial ? "dark" : "light";
    setDark(initial);
  }, []);

  function toggle() {
    const next = !dark;
    document.documentElement.dataset.theme = next ? "dark" : "light";
    localStorage.setItem("pathways-theme", next ? "dark" : "light");
    setDark(next);
  }

  return (
    <button className="theme-toggle" type="button" onClick={toggle} aria-label={`Switch to ${dark ? "light" : "dark"} theme`}>
      {dark ? "☼ Light mode" : "◐ Dark mode"}
    </button>
  );
}

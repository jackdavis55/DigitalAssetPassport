"use client";
import { Sun } from "lucide-react";
import { useEffect } from "react";
export function Theme() {
  useEffect(() => { document.documentElement.dataset.theme = localStorage.getItem("theme") ?? "dark"; }, []);
  return <button type="button" className="icon-button" aria-label="Toggle light and dark theme" onClick={() => {
    const theme = document.documentElement.dataset.theme === "light" ? "dark" : "light";
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("theme",theme);
  }}><Sun size={17}/></button>;
}

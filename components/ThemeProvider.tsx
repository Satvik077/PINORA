"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  type ReactNode,
} from "react";

type ThemeContextValue = { toggleTheme: () => void };
type ExplicitTheme = "light" | "dark";

const ThemeContext = createContext<ThemeContextValue | null>(null);
const THEME_STORAGE_KEY = "pinora-theme";

function readExplicitTheme(): ExplicitTheme | null {
  try {
    const savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
    return savedTheme === "light" || savedTheme === "dark" ? savedTheme : null;
  } catch (error) {
    console.error("Unable to read the saved Pinora theme preference.", error);
    return null;
  }
}

function applyTheme(preference: ExplicitTheme | null, prefersDark: boolean) {
  const isDark = preference ? preference === "dark" : prefersDark;
  document.documentElement.classList.toggle("dark", isDark);
  document.documentElement.style.colorScheme = isDark ? "dark" : "light";
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const synchronizeTheme = () => {
      applyTheme(readExplicitTheme(), mediaQuery.matches);
    };

    synchronizeTheme();
    mediaQuery.addEventListener("change", synchronizeTheme);
    window.addEventListener("storage", synchronizeTheme);
    return () => {
      mediaQuery.removeEventListener("change", synchronizeTheme);
      window.removeEventListener("storage", synchronizeTheme);
    };
  }, []);

  const toggleTheme = useCallback(() => {
    const nextTheme = document.documentElement.classList.contains("dark")
      ? "light"
      : "dark";
    applyTheme(nextTheme, false);

    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    } catch (error) {
      console.error("Unable to persist the Pinora theme preference.", error);
    }
  }, []);

  return (
    <ThemeContext.Provider value={{ toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider.");
  }
  return context;
}


"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

export type ThemeName =
  | "medical-classic"
  | "medical-futuristic"
  | "arctic-clinical"
  | "surgical-night";

type ThemeContextType = {
  theme: ThemeName;
  setTheme: (theme: ThemeName) => void;
};

const ThemeContext = createContext<ThemeContextType | null>(null);

const STORAGE_KEY = "jash-os-theme-v1";

const validThemes: ThemeName[] = [
  "medical-classic",
  "medical-futuristic",
  "arctic-clinical",
  "surgical-night",
];

export function ThemeProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [theme, setThemeState] =
    useState<ThemeName>("medical-classic");

  const [loaded, setLoaded] = useState(false);

  // Load the saved theme only once when the app starts.
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (saved && validThemes.includes(saved as ThemeName)) {
      setThemeState(saved as ThemeName);
    }

    setLoaded(true);
  }, []);

  // Apply and save the theme only after loading is complete.
  useEffect(() => {
    if (!loaded) return;

    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem(STORAGE_KEY, theme);
  }, [theme, loaded]);

  function setTheme(nextTheme: ThemeName) {
    setThemeState(nextTheme);
  }

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error("useTheme must be used inside ThemeProvider");
  }

  return context;
}

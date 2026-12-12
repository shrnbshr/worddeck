"use strict";

(() => {
  const key = "shici-worddeck-theme";
  const system = matchMedia("(prefers-color-scheme: dark)");
  const themeColor = document.querySelector('meta[name="theme-color"]');
  let preference = "system";

  function normalize(value) {
    return value === "light" || value === "dark" ? value : "system";
  }

  try {
    preference = normalize(localStorage.getItem(key));
  } catch {
    // Applying the current theme still works when storage is unavailable.
  }

  function apply() {
    const theme = preference === "system" ? (system.matches ? "dark" : "light") : preference;
    document.documentElement.dataset.theme = theme;
    themeColor.content = theme === "dark" ? "#101010" : "#fafafa";
  }

  apply();
  if (system.addEventListener) system.addEventListener("change", apply);
  else system.addListener(apply);

  document.addEventListener("DOMContentLoaded", () => {
    const menus = document.querySelectorAll("select[data-appearance]");
    function syncOptions() {
      for (const menu of menus) menu.value = preference;
    }
    syncOptions();

    for (const menu of menus) menu.addEventListener("change", () => {
      preference = normalize(menu.value);
      syncOptions();
      apply();
      try {
        localStorage.setItem(key, preference);
      } catch {
        // Keep the selected theme for this page.
      }
    });

    window.addEventListener("storage", (event) => {
      if (event.key !== key && event.key !== null) return;
      preference = normalize(event.newValue);
      syncOptions();
      apply();
    });
  });
})();

(() => {
  const root = document.documentElement;
  const system = window.matchMedia('(prefers-color-scheme: dark)');
  const choices = ['system', 'light', 'dark'];
  const key = 'archive.theme.v1';
  let choice = 'system';
  try {
    const saved = localStorage.getItem(key);
    if (choices.includes(saved)) choice = saved;
  } catch {}

  function apply() {
    root.dataset.themeChoice = choice;
    root.dataset.theme = choice === 'system' ? (system.matches ? 'dark' : 'light') : choice;
    const button = document.getElementById('theme-toggle');
    if (button) {
      const next = choices[(choices.indexOf(choice) + 1) % choices.length];
      button.setAttribute('aria-label', `Color theme: ${choice}. Switch to ${next}.`);
      button.hidden = false;
    }
    window.dispatchEvent(new Event('themechange'));
  }

  apply();
  system.addEventListener('change', apply);
  document.addEventListener('DOMContentLoaded', () => {
    const button = document.getElementById('theme-toggle');
    if (!button) return;
    button.addEventListener('click', () => {
      choice = choices[(choices.indexOf(choice) + 1) % choices.length];
      try { localStorage.setItem(key, choice); } catch {}
      apply();
    });
    apply();
  });
})();

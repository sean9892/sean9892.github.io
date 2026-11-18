const scrollableSelector = '.prose pre, .prose table, .prose .katex-display, .prose .MathJax_Display, .prose .MJXc-display';

function updateScrollFocus() {
  for (const region of document.querySelectorAll(scrollableSelector)) {
    region.tabIndex = region.scrollWidth > region.clientWidth ? 0 : -1;
  }
}

const scrollResize = new ResizeObserver(updateScrollFocus);
function watchScrollRegions() {
  for (const region of document.querySelectorAll(scrollableSelector)) scrollResize.observe(region);
  updateScrollFocus();
}

watchScrollRegions();
document.fonts.ready.then(updateScrollFocus);
document.fonts.addEventListener('loadingdone', updateScrollFocus);
const unlockedPost = document.querySelector('#plaintext[role="region"]');
if (unlockedPost) new MutationObserver(watchScrollRegions).observe(unlockedPost, { childList: true, subtree: true });

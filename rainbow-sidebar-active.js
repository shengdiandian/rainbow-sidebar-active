/* ClaudeMom page extension: rainbow flow on running sidebar session titles. */
(() => {
  const TITLE_CLASS = 'claude-mom-rainbow-title';
  const OWNER = 'claude-mom-rainbow-sidebar-active';

  if (window.__claudeMomRainbowSidebarInstalled) return;
  window.__claudeMomRainbowSidebarInstalled = true;

  // Indicators that mark a session row as running / waiting for input.
  const RUN_INDICATORS = [
    'li.sb-row[data-state="running"]',
    'li.sb-row[data-state="awaiting"]',
    'li.sb-row[data-state="ongoing"]',
    'li.sb-row[data-state="warning"]',
    '.df-tab-dot-running',
    '.sb-dot.df-tab-dot-running',
    '.status-dot[data-kind="running"]',
    '[data-kind="running"]',
    '[data-state="running"]',
    '[data-state="awaiting"]',
    '[data-state="ongoing"]',
    '[data-state="warning"]',
    '[aria-label*="Session running"]',
    '[aria-label*="Running"]',
    '[aria-label*="运行中"]',
    '[role="status"][aria-label*="Running"]',
    '[role="status"][aria-label*="运行"]',
  ];

  const ROW_SELECTORS = [
    'li.sb-row',
    '[data-row-key]',
    '[data-sidebar-row]',
    '[data-row]',
    '[role="treeitem"]',
    '[data-session-id]',
    'li',
  ];

  // Most specific first. Code-tab rows use .sb-row-words inside the row button.
  const TITLE_SELECTORS = [
    '.sb-row-words .dframe-fade-label',
    '.sb-row-words',
    '.sb-row-title .dframe-fade-label',
    '.sb-row-title',
    '.dframe-fade-label',
    '[data-row-label]',
  ];

  const NEVER_TITLE = '[data-claude-mom-ext], svg, script, style, [role="status"], .sr-only';

  function isVisible(el) {
    return !!el && el.getClientRects().length > 0;
  }

  function textOf(el) {
    return (el?.textContent || '').replace(/\s+/g, ' ').trim();
  }

  function isValidTitle(el) {
    if (!el || !el.isConnected || !isVisible(el)) return false;
    if (el.closest(NEVER_TITLE)) return false;
    return textOf(el).length > 0;
  }

  function findTitle(row) {
    for (const selector of TITLE_SELECTORS) {
      for (const el of row.querySelectorAll(selector)) {
        if (isValidTitle(el)) return el;
      }
    }
    return null;
  }

  function findRow(indicator) {
    for (const selector of ROW_SELECTORS) {
      const row = indicator.closest(selector);
      if (row) return row;
    }
    return null;
  }

  function collectPairs() {
    const rows = new Set();
    for (const indicator of document.querySelectorAll(RUN_INDICATORS.join(','))) {
      if (!isVisible(indicator)) continue;
      const row = findRow(indicator);
      if (row) rows.add(row);
    }
    const pairs = [];
    for (const row of rows) {
      const title = findTitle(row);
      if (title) pairs.push({ row, title });
    }
    return pairs;
  }

  let updating = false;
  function update() {
    if (updating || !document.documentElement) return;
    updating = true;
    try {
      const next = new Set();
      for (const { title } of collectPairs()) next.add(title);
      for (const el of document.querySelectorAll(`.${TITLE_CLASS}`)) {
        if (!next.has(el)) el.classList.remove(TITLE_CLASS);
      }
      for (const el of next) el.classList.add(TITLE_CLASS);
    } finally {
      updating = false;
    }
  }

  let scheduled = false;
  function schedule() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      update();
    });
  }

  const observer = new MutationObserver(schedule);
  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['class', 'data-state', 'data-kind', 'aria-label', 'aria-current', 'data-selected'],
  });

  window.addEventListener('resize', schedule);
  window.addEventListener('focus', schedule);
  document.addEventListener('visibilitychange', schedule);
  setInterval(update, 1500);
  schedule();

  window.__claudeMomRainbowSidebarActive = {
    version: '1.0.1',
    owner: OWNER,
    update,
    diagnose() {
      const pairs = collectPairs();
      return {
        version: '1.0.1',
        indicators: [...document.querySelectorAll(RUN_INDICATORS.join(','))].map(el => ({
          tag: el.tagName,
          cls: el.className?.toString?.().slice(0, 80),
          state: el.getAttribute('data-state'),
          kind: el.getAttribute('data-kind'),
          label: el.getAttribute('aria-label'),
        })).slice(0, 20),
        titles: pairs.map(({ row, title }) => ({
          row: row.tagName + '.' + (row.className || '').toString().slice(0, 60),
          title: textOf(title).slice(0, 50),
          cls: title.className?.toString?.().slice(0, 60),
        })).slice(0, 20),
        colored: document.querySelectorAll(`.${TITLE_CLASS}`).length,
      };
    },
  };
})();

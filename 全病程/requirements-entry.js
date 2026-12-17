(() => {
  if (new URLSearchParams(location.search).has('planEmbed')) return;

  function init() {
    const search = document.querySelector('.research-topbar .global-people-search, .platform-topbar .search-visual');
    if (!search) return;
    const margin = 6;
    const storageKey = 'clinical-demo-requirements-topbar-position';
    const css = document.createElement('style');
    css.textContent = `
      .demo-requirements-entry {
        box-sizing: border-box; flex: 0 0 auto; min-width: 86px; height: 34px;
        display: inline-grid; place-items: center; padding: 0 14px;
        border: 1px solid #d5e3f5; border-radius: 6px;
        background: #fff; color: #285eaa;
        font: 500 14px/1.4 system-ui,sans-serif; white-space: nowrap;
        text-decoration: none; cursor: grab; touch-action: none; user-select: none;
      }
      .platform-topbar > .demo-requirements-entry:not(.is-floating) { margin-right: 10px; }
      .research-topbar-actions:has(> .demo-requirements-entry:not(.is-floating)) > .global-people-search.is-expanded { flex-shrink: 1; }
      .demo-requirements-entry.is-floating { position: fixed; z-index: 30; box-shadow: 0 2px 8px #294c771a; }
      .demo-requirements-entry:hover { border-color: #6996d6; background: #f3f8ff; }
      .demo-requirements-entry:focus-visible { outline: 2px solid #2872eb; outline-offset: 2px; }
      .demo-requirements-entry.is-dragging { cursor: grabbing; }
    `;
    document.head.append(css);

    const entry = document.createElement('a');
    entry.className = 'demo-requirements-entry';
    entry.href = '访视数据模块需求文档.html';
    entry.target = '_blank';
    entry.rel = 'noopener';
    entry.textContent = '需求说明';
    entry.title = '点击在新标签页打开需求说明，拖动可调整位置';
    entry.draggable = false;
    search.before(entry);

    let saved;
    try { saved = JSON.parse(localStorage.getItem(storageKey)); } catch {}
    let gesture = null;
    let suppressClick = false;

    function place(x, y) {
      entry.classList.add('is-floating');
      const clamp = (value, max) => Math.round(Math.max(margin, Math.min(value, max)));
      const pos = {
        x: clamp(x, innerWidth - entry.offsetWidth - margin),
        y: clamp(y, innerHeight - entry.offsetHeight - margin),
      };
      entry.style.left = pos.x + 'px';
      entry.style.top = pos.y + 'px';
      return pos;
    }
    function restorePosition() {
      if (Number.isFinite(saved?.x) && Number.isFinite(saved?.y)) place(saved.x, saved.y);
    }
    restorePosition();
    window.addEventListener('resize', restorePosition);

    entry.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0) return;
      suppressClick = false;
      const rect = entry.getBoundingClientRect();
      gesture = {id: event.pointerId, x: event.clientX, y: event.clientY, left: rect.left, top: rect.top, moved: false};
      entry.setPointerCapture(event.pointerId);
    });
    entry.addEventListener('pointermove', event => {
      if (gesture?.id !== event.pointerId) return;
      const dx = event.clientX - gesture.x;
      const dy = event.clientY - gesture.y;
      if (!gesture.moved && Math.hypot(dx, dy) < 6) return;
      gesture.moved = true;
      entry.classList.add('is-dragging');
      saved = place(gesture.left + dx, gesture.top + dy);
    });
    function finish(event) {
      if (gesture?.id !== event.pointerId) return;
      suppressClick = gesture.moved;
      gesture = null;
      entry.classList.remove('is-dragging');
      if (suppressClick) {
        try { localStorage.setItem(storageKey, JSON.stringify(saved)); } catch {}
      }
    }
    entry.addEventListener('pointerup', finish);
    entry.addEventListener('pointercancel', finish);
    entry.addEventListener('lostpointercapture', finish);
    entry.addEventListener('click', event => {
      if (suppressClick && event.detail !== 0) event.preventDefault();
      suppressClick = false;
    });
  }

  if (document.readyState === 'complete') init();
  else document.addEventListener('DOMContentLoaded', init, {once: true});
})();

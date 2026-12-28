---
# The switch on every trial design: before, name, next, all designs. Its list comes from _data/designs.yml.
---
{% capture panel %}{% include designs/panel.html %}{% endcapture -%}
(() => {
  const me = document.currentScript.dataset.id, list = {{ site.data.designs.templates | jsonify }}, i = list.findIndex((d) => d.id === me), n = list.length;
  const near = (k) => list[(i + k + n) % n], icon = (d) => `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const start = () => {
    const host = document.createElement('div'); host.id = 'trial-bar';
    const root = host.attachShadow({ mode: 'open' });
    root.innerHTML = `<style>
:host { all: initial; position: fixed; z-index: 2147483000; left: 10px; bottom: max(10px, env(safe-area-inset-bottom)); }
.bar { display: flex; align-items: center; padding: 4px; border-radius: 26px; background: #fff; color: #111; box-shadow: 0 0 0 1px #0003, 0 6px 24px #0004; font: 500 15px/1.2 system-ui, sans-serif; white-space: nowrap; }
.bar a, .bar button { display: flex; align-items: center; justify-content: center; gap: 8px; min-width: 40px; min-height: 40px; box-sizing: border-box; margin: 0; padding: 0 12px; border: 0; border-radius: 20px; background: none; color: inherit; font: inherit; text-decoration: none; cursor: pointer; }
.bar a:hover, .bar button:hover { background: #eee; }
.bar b { display: flex; align-items: center; min-height: 40px; padding: 0 14px; border-radius: 20px; background: #111; color: #fff; font-weight: 500; }
.bar :focus-visible { outline: 3px solid #0058d3; outline-offset: 1px; }
.bar svg { width: 16px; height: 16px; }
.bar button svg { width: 12px; height: 12px; }
.all-designs { --panel-left: 10px; }
@media print { :host { display: none; } }
</style><nav class="bar" aria-label="Design of this page"><a href="/templates/${near(-1).id}/" aria-label="Design before: ${near(-1).label}">${icon('M10 3 5 8l5 5')}</a><b>${list[i].label}</b><a href="/templates/${near(1).id}/" aria-label="Next design: ${near(1).label}">${icon('m6 3 5 5-5 5')}</a><button type="button" popovertarget="all-designs">All {{ site.data.designs.list.size | plus: site.data.designs.templates.size }}${icon('m3 10 5-5 5 5')}</button></nav>` + {{ panel | jsonify }};
    root.querySelector(`[data-id="${me}"]`).setAttribute('aria-current', 'page');
    // some designs use every press, key and turn of the wheel for themselves
    for (const type of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'touchstart', 'touchmove', 'touchend', 'wheel', 'keydown', 'keyup']) host.addEventListener(type, (event) => event.stopPropagation(), { passive: true });
    document.body.append(host);
  };
  if (self !== top) return; // shown inside the old computer
  document.body && document.readyState !== 'loading' ? start() : addEventListener('DOMContentLoaded', start);
})();

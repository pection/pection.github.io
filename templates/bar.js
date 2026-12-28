// The small bar on every trial page: back, next, all ten, normal site.
(() => {
  const me = document.currentScript, ids = ['car', 'keyboard', 'computer', 'room', 'bento', 'desktop', 'pixel', 'terminal', 'shader', 'sideways'];
  const names = ['Driving world', '3D keyboard', 'Old computer', 'Tiny room', 'Dark tiles', 'Desktop', 'Pixel lab', 'Terminal', 'Moving colour', 'Sideways story'];
  const i = ids.indexOf(me.dataset.id), to = (n) => `/templates/${ids[(n + 10) % 10]}/`;
  const start = () => {
    const host = document.createElement('div'); host.id = 'trial-bar';
    const root = host.attachShadow({ mode: 'open' });
    root.innerHTML = `<style>
:host{all:initial;position:fixed;z-index:2147483000;${me.dataset.at === 'top' ? 'top:max(10px,env(safe-area-inset-top))' : 'bottom:max(10px,env(safe-area-inset-bottom))'};left:${me.dataset.at === 'top' ? '50%;transform:translateX(-50%)' : '10px'}}
nav{display:flex;align-items:stretch;background:#fff;color:#111;border-radius:10px;box-shadow:0 0 0 1px rgb(0 0 0/.18),0 4px 14px rgb(0 0 0/.25);font:600 14px/1 system-ui,sans-serif;overflow:hidden}
a{color:inherit;text-decoration:none;display:flex;align-items:center;justify-content:center;min-width:40px;min-height:40px;padding:0 10px;white-space:nowrap}
a:hover{background:#e9e9ec}a:focus-visible{outline:3px solid #0a58ff;outline-offset:-3px;border-radius:10px}
svg{width:16px;height:16px}b{font-weight:600}
@media(max-width:600px){.home,b{display:none}a{padding:0 8px}}@media print{:host{display:none}}
</style><nav aria-label="Trial designs"><a href="${to(i - 1)}" aria-label="Design before: ${names[(i + 9) % 10]}"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 3 5 8l5 5"/></svg></a><a href="/templates/" title="All ten designs">${i + 1}/10<b>&nbsp;${names[i]}</b></a><a href="${to(i + 1)}" aria-label="Next design: ${names[(i + 1) % 10]}"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 3 5 5-5 5"/></svg></a><a class="home" href="/">Normal site</a></nav>`;
    document.body.append(host);
  };
  if (self !== top) return; // shown inside the old computer
  document.body && document.readyState !== 'loading' ? start() : addEventListener('DOMContentLoaded', start);
})();

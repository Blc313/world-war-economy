(function() {
  function initPicker() {
    const g = window.game || window.app;
    const db = (g && g.countries) || window.COUNTRIES_DATA || (typeof COUNTRIES_DATA !== 'undefined' ? COUNTRIES_DATA : null);
    if (!g || !db || Object.keys(db).length < 20) return setTimeout(initPicker, 250);
    if (g.playerCountryId || document.getElementById('clean-177-wrap')) return;

    const titleEl = Array.from(document.querySelectorAll('h1,h2,h3,div,p,span')).find(el => el.children.length === 0 && el.textContent && el.textContent.includes('اتاق فرماندهی استراتژیک'));
    if (!titleEl) return setTimeout(initPicker, 250);

    let modal = titleEl.parentElement;
    while (modal && modal !== document.body && !modal.querySelector('input')) {
      modal = modal.parentElement;
    }
    if (!modal || modal === document.body) return setTimeout(initPicker, 250);

    Array.from(modal.children).forEach(ch => {
      if (!ch.contains(titleEl) && !ch.textContent.includes('انتخاب کنید')) {
        ch.style.display = 'none';
      }
    });

    const wrap = document.createElement('div');
    wrap.id = 'clean-177-wrap';
    wrap.style.cssText = 'width:100%;margin-top:12px;direction:rtl;text-align:right;box-sizing:border-box;';

    const search = document.createElement('input');
    search.type = 'text';
    search.placeholder = '🔍 جستجو در بین ' + Object.keys(db).length + ' کشور جهان...';
    search.style.cssText = 'width:100% !important;height:42px !important;box-sizing:border-box !important;padding:8px 12px !important;margin-bottom:10px !important;border-radius:8px !important;border:1px solid #38bdf8 !important;background:#0f172a !important;color:#fff !important;font-size:14px !important;';

    const list = document.createElement('div');
    list.style.cssText = 'width:100%;height:300px;max-height:55vh;overflow-y:auto;-webkit-overflow-scrolling:touch;background:#020617;border:1px solid #1e293b;border-radius:8px;padding:6px;box-sizing:border-box;';

    wrap.appendChild(search);
    wrap.appendChild(list);
    modal.appendChild(wrap);

    const keys = Object.keys(db).sort((a, b) => String(db[a].name || a).localeCompare(String(db[b].name || b), 'fa'));

    const render = (q) => {
      list.innerHTML = '';
      const term = (q || '').trim().toLowerCase();
      keys.forEach(id => {
        const c = db[id];
        if (!c) return;
        const name = String(c.name || id).split(' (')[0].trim();
        if (term && !name.toLowerCase().includes(term) && !id.toLowerCase().includes(term)) return;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.style.cssText = 'width:100%;display:flex;justify-content:space-between;align-items:center;padding:10px 12px;margin-bottom:6px;background:#1e293b;color:#f8fafc;border:1px solid #334155;border-radius:6px;cursor:pointer;font-size:14px;';
        btn.innerHTML = `<span>${c.flag || '🌍'} <b>${name}</b></span><small style="color:#94a3b8;">💰 $${c.money || 1000}M</small>`;
        btn.onclick = () => {
          wrap.remove();
          if (typeof g.selectCountry === 'function') g.selectCountry(id);
          else if (typeof g.startGame === 'function') g.startGame(id);
        };
        list.appendChild(btn);
      });
    };

    search.oninput = (e) => render(e.target.value);
    render('');
  }
  window.addEventListener('load', () => setTimeout(initPicker, 300));
})();

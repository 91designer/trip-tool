// -------------------------------------------------------------
// 📖 操作說明與攻略手冊視窗
// -------------------------------------------------------------

function openHelpModal(tab = 'quests') {
    const modal = document.getElementById('helpModal');
    if (modal) {
        showModal('helpModal');
        switchHelpTab(tab);
        if (typeof playSfx === 'function') playSfx('click');
    }
}

function closeHelpModal() {
    hideModal('helpModal');
}

function switchHelpTab(tabName) {
    const tabs = ['quests', 'codex', 'sidequests', 'budget', 'cloud'];
    tabs.forEach(t => {
        const btn = document.getElementById('helpTabBtn-' + t);
        const panel = document.getElementById('helpPanel-' + t);
        if (btn) {
            btn.setAttribute('aria-pressed', String(t === tabName));
            if (t === tabName) {
                btn.className = 'pixel-btn pixel-btn-gold text-[11px] py-1 px-2.5 font-bold text-amber-200 shrink-0';
            } else {
                btn.className = 'pixel-btn text-[11px] py-1 px-2.5 text-slate-300 bg-slate-900 border border-slate-700 hover:text-slate-100 shrink-0';
            }
        }
        if (panel) {
            if (t === tabName) {
                panel.classList.remove('hidden');
            } else {
                panel.classList.add('hidden');
            }
        }
    });
}

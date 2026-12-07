// -------------------------------------------------------------
// 💬 通用確認 / 提示對話框
// 獨立於舊的 showCustomAlert (該函式目前未定義，見 README「已知問題」)，
// 不依賴它也能正常顯示。對應 index.html 的 #confirmModal。
// -------------------------------------------------------------

let _dialogResolve = null;

function _settleDialog(result) {
    const resolve = _dialogResolve;
    _dialogResolve = null;
    hideModal('confirmModal');
    if (resolve) resolve(result);
}

MODAL_ESC_HANDLERS['confirmModal'] = () => _settleDialog(false);

/**
 * 顯示對話框，回傳 Promise<boolean> (按確認 = true，取消 / Esc = false)。
 * @param {object} opts
 * @param {string} opts.title        標題
 * @param {string[]} [opts.lines]    內文段落 (純文字，每個元素一段，不會被當成 HTML)
 * @param {string} [opts.icon]       標題前的 emoji
 * @param {string} [opts.okLabel]    確認鈕文字
 * @param {string|null} [opts.cancelLabel] 取消鈕文字；傳 null 代表只有一個按鈕 (純提示)
 * @param {boolean} [opts.danger]    true 時確認鈕為紅色 (破壞性操作)
 * @param {boolean} [opts.showPrivacyLink] 內文下方顯示「隱私與使用說明」連結
 */
function askDialog(opts) {
    const modal = document.getElementById('confirmModal');
    if (!modal) {
        // 理論上不會發生；保底使用瀏覽器內建對話框，避免功能被默默吞掉
        const text = [opts.title].concat(opts.lines || []).join('\n\n');
        return Promise.resolve(opts.cancelLabel === null ? (alert(text), true) : confirm(text));
    }
    if (_dialogResolve) _settleDialog(false);

    document.getElementById('confirmIcon').textContent = opts.icon || '';
    document.getElementById('confirmTitleText').textContent = opts.title || '';

    const body = document.getElementById('confirmBody');
    body.textContent = '';
    (opts.lines || []).forEach(line => {
        const p = document.createElement('p');
        p.textContent = line;
        body.appendChild(p);
    });

    const link = document.getElementById('confirmPrivacyLink');
    if (link) link.classList.toggle('hidden', !opts.showPrivacyLink);

    const okBtn = document.getElementById('confirmOkBtn');
    const cancelBtn = document.getElementById('confirmCancelBtn');
    okBtn.textContent = opts.okLabel || '確定';
    okBtn.className = 'pixel-btn text-xs py-1.5 px-4 font-bold ' + (opts.danger ? 'pixel-btn-danger' : 'pixel-btn-gold');
    if (opts.cancelLabel === null) {
        cancelBtn.classList.add('hidden');
    } else {
        cancelBtn.classList.remove('hidden');
        cancelBtn.textContent = opts.cancelLabel || '取消';
    }
    // 破壞性操作預設把焦點放在「取消」，避免誤按 Enter 就刪除
    okBtn.removeAttribute('data-autofocus');
    cancelBtn.removeAttribute('data-autofocus');
    (opts.danger && opts.cancelLabel !== null ? cancelBtn : okBtn).setAttribute('data-autofocus', '');

    return new Promise(resolve => {
        _dialogResolve = resolve;
        showModal('confirmModal');
    });
}

function showNotice(title, lines, icon) {
    return askDialog({ title, lines, icon: icon || 'ℹ️', okLabel: '知道了', cancelLabel: null });
}

function confirmDialogOk() { _settleDialog(true); }
function confirmDialogCancel() { _settleDialog(false); }

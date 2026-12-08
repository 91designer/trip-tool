// -------------------------------------------------------------
// 💬 通用確認 / 提示對話框
// 所有「成功 / 失敗」提示與確認視窗都走這裡 (對應 index.html 的 #confirmModal)。
// 舊程式呼叫的 showCustomAlert() / closeCustomAlert() 現在是這個對話框的薄包裝 (見檔案最後)。
// -------------------------------------------------------------

let _dialogResolve = null;
// 同時有多個對話框要顯示時 (例如先跳「已恢復範本」再跳「已載入」)，依序排隊，後面的不會蓋掉前面還沒回答的
const _dialogQueue = [];

function _settleDialog(result) {
    const resolve = _dialogResolve;
    _dialogResolve = null;
    hideModal('confirmModal');
    if (resolve) resolve(result);
    if (_dialogQueue.length) {
        const next = _dialogQueue.shift();
        // 等關閉動畫 / 焦點還原結束後再顯示下一個
        setTimeout(() => _presentDialog(next.opts, next.resolve), 0);
    }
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
    return new Promise(resolve => {
        if (_dialogResolve) _dialogQueue.push({ opts, resolve });
        else _presentDialog(opts, resolve);
    });
}

function _presentDialog(opts, resolve) {
    const modal = document.getElementById('confirmModal');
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

    _dialogResolve = resolve;
    showModal('confirmModal');
}

function showNotice(title, lines, icon) {
    return askDialog({ title, lines, icon: icon || 'ℹ️', okLabel: '知道了', cancelLabel: null });
}

function confirmDialogOk() { _settleDialog(true); }
function confirmDialogCancel() { _settleDialog(false); }

// -------------------------------------------------------------
// 舊介面的相容包裝：showCustomAlert(訊息, 圖示) / closeCustomAlert()
// 訊息的第一行當標題，其餘行當內文 (一律當純文字，不會被當成 HTML)。
// -------------------------------------------------------------
function showCustomAlert(message, icon) {
    const parts = String(message == null ? '' : message).split('\n').filter(l => l.length > 0);
    return showNotice(parts[0] || '', parts.slice(1), icon);
}

function closeCustomAlert() {
    if (_dialogResolve) _settleDialog(true);
}

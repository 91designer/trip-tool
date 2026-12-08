// -------------------------------------------------------------
// ✈️ 🏨 機票與住宿橫幅 (可直接編輯) 與編輯視窗
// -------------------------------------------------------------

function updateFlightHotelField(field, value) {
    if (!window.flightHotelInfo) {
        window.flightHotelInfo = getOfficialDefaultFlightHotelInfo();
    }
    window.flightHotelInfo[field] = value;
    saveData();

    if (field === 'hotelMapUrl') {
        const btn = document.getElementById('hotelNavBtn');
        if (btn) btn.href = safeHttpUrl(value, '#');
    }
}

function renderFlightHotelBanner() {
    const container = document.getElementById('flightHotelBannerContainer');
    if (!container) return;

    const info = window.flightHotelInfo || getOfficialDefaultFlightHotelInfo();

    container.innerHTML = `
        <div class="grid grid-cols-1 md:grid-cols-2 gap-3 mb-1">
            <!-- LEFT: FLIGHT INFO -->
            <div class="pixel-box-gold p-2.5 rounded text-xs shadow-md flex flex-col justify-between space-y-1.5">
                <div class="flex items-center justify-between border-b border-amber-800/80 pb-1">
                    <span class="font-bold text-amber-400 text-xs flex items-center gap-1.5 font-pixel-jp">
                        <i class="fa-solid fa-plane-departure text-amber-400"></i> ${escapeHtml(info.flightTitle || '樂桃航空來回機票')}
                    </span>
                    <button onclick="openFlightHotelModal()" class="pixel-btn text-[10px] py-1 px-1.5 text-amber-300 border-amber-600 flex items-center gap-0.5 font-bold" title="開啟編輯視窗" aria-label="編輯機票資訊">
                        <i class="fa-solid fa-pen-to-square"></i> 編輯
                    </button>
                </div>
                <div class="space-y-1 text-amber-200/90 text-[11px]">
                    <div class="flex items-center justify-between bg-slate-900/60 p-1 rounded border border-amber-900/40">
                        <input type="text" value="${escapeAttr(info.flightOutbound || '')}" oninput="updateFlightHotelField('flightOutbound', this.value)" class="w-full bg-transparent border-b border-transparent focus:border-amber-400 text-amber-300 font-body text-[11px] focus:outline-none focus:bg-slate-950/80 px-1 py-0.5 min-h-[24px]" title="點擊可自由修改去程班機資訊" aria-label="去程班機資訊">
                    </div>
                    <div class="flex items-center justify-between bg-slate-900/60 p-1 rounded border border-amber-900/40">
                        <input type="text" value="${escapeAttr(info.flightInbound || '')}" oninput="updateFlightHotelField('flightInbound', this.value)" class="w-full bg-transparent border-b border-transparent focus:border-amber-400 text-amber-300 font-body text-[11px] focus:outline-none focus:bg-slate-950/80 px-1 py-0.5 min-h-[24px]" title="點擊可自由修改回程班機資訊" aria-label="回程班機資訊">
                    </div>
                </div>
            </div>

            <!-- RIGHT: ACCOMMODATION INFO -->
            <div class="pixel-box-gold p-2.5 rounded text-xs shadow-md flex flex-col justify-between space-y-1.5">
                <div class="flex items-center justify-between border-b border-amber-800/80 pb-1">
                    <span class="font-bold text-emerald-400 text-xs flex items-center gap-1.5 font-pixel-jp">
                        <i class="fa-solid fa-hotel text-emerald-400"></i> 🏨 住宿據點 (5 NIGHTS STAY)
                    </span>
                    <button onclick="openFlightHotelModal()" class="pixel-btn text-[10px] py-1 px-1.5 text-emerald-300 border-emerald-600 flex items-center gap-0.5 font-bold" title="開啟編輯視窗" aria-label="編輯住宿資訊">
                        <i class="fa-solid fa-pen-to-square"></i> 編輯
                    </button>
                </div>
                <div class="flex items-center justify-between gap-2 bg-slate-900/60 p-1.5 rounded border border-emerald-900/40">
                    <div class="space-y-0.5 min-w-0 flex-1">
                        <input type="text" value="${escapeAttr(info.hotelName || '')}" oninput="updateFlightHotelField('hotelName', this.value)" class="w-full bg-transparent border-b border-transparent focus:border-emerald-400 text-emerald-300 font-bold text-xs font-pixel-jp focus:outline-none focus:bg-slate-950/80 px-1 py-0.5 min-h-[24px]" title="點擊可自由修改飯店名稱" aria-label="飯店名稱">
                        <input type="text" value="${escapeAttr(info.hotelSub || '')}" oninput="updateFlightHotelField('hotelSub', this.value)" class="w-full bg-transparent border-b border-transparent focus:border-emerald-400 text-slate-300 text-[10px] font-body focus:outline-none focus:bg-slate-950/80 px-1 py-0.5 min-h-[24px]" title="點擊可自由修改住宿時間與備註" aria-label="住宿時間與備註">
                    </div>
                    <a id="hotelNavBtn" href="${escapeAttr(safeHttpUrl(info.hotelMapUrl, '#'))}" target="_blank" rel="noopener noreferrer" class="pixel-btn pixel-btn-green text-[10px] py-1 px-2 flex items-center gap-1 font-bold shrink-0" title="開啟 Google Maps 導航" aria-label="用 Google 地圖導航到飯店（開啟新分頁）">
                        <i class="fa-solid fa-location-dot"></i> 導航
                    </a>
                </div>
            </div>
        </div>
    `;
}

function openFlightHotelModal() {
    const modal = document.getElementById('flightHotelModal');
    if (!modal) return;

    const info = window.flightHotelInfo || getOfficialDefaultFlightHotelInfo();

    const titleEl = document.getElementById('fhModalTitle');
    const outboundEl = document.getElementById('fhModalOutbound');
    const inboundEl = document.getElementById('fhModalInbound');
    const hotelNameEl = document.getElementById('fhModalHotelName');
    const hotelSubEl = document.getElementById('fhModalHotelSub');
    const hotelMapUrlEl = document.getElementById('fhModalHotelMapUrl');

    if (titleEl) titleEl.value = info.flightTitle || '';
    if (outboundEl) outboundEl.value = info.flightOutbound || '';
    if (inboundEl) inboundEl.value = info.flightInbound || '';
    if (hotelNameEl) hotelNameEl.value = info.hotelName || '';
    if (hotelSubEl) hotelSubEl.value = info.hotelSub || '';
    if (hotelMapUrlEl) hotelMapUrlEl.value = info.hotelMapUrl || '';

    showModal('flightHotelModal');
    if (typeof playSfx === 'function') playSfx('click');
}

function closeFlightHotelModal() {
    hideModal('flightHotelModal');
}

function saveFlightHotelModal() {
    const titleEl = document.getElementById('fhModalTitle');
    const outboundEl = document.getElementById('fhModalOutbound');
    const inboundEl = document.getElementById('fhModalInbound');
    const hotelNameEl = document.getElementById('fhModalHotelName');
    const hotelSubEl = document.getElementById('fhModalHotelSub');
    const hotelMapUrlEl = document.getElementById('fhModalHotelMapUrl');

    window.flightHotelInfo = {
        flightTitle: titleEl ? titleEl.value.trim() : '樂桃航空來回機票',
        flightOutbound: outboundEl ? outboundEl.value.trim() : '',
        flightInbound: inboundEl ? inboundEl.value.trim() : '',
        hotelName: hotelNameEl ? hotelNameEl.value.trim() : '',
        hotelSub: hotelSubEl ? hotelSubEl.value.trim() : '',
        hotelMapUrl: hotelMapUrlEl ? safeHttpUrl(hotelMapUrlEl.value.trim(), '') : ''
    };

    saveData();
    renderFlightHotelBanner();
    closeFlightHotelModal();
    showCustomAlert('機票與住宿資訊已成功儲存！', '✈️');
}

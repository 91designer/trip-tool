// -------------------------------------------------------------
// 🎒 冒險圖鑑與素材庫 (景點清單、類別篩選、關鍵字搜尋)
// -------------------------------------------------------------

function filterCategory(cat) {
    currentCategory = cat;
    ['all', 'shrine', 'matcha', 'food', 'view', 'park', 'shopping'].forEach(c => {
        const btn = document.getElementById(`btn-cat-${c}`);
        if (btn) {
            btn.setAttribute('aria-pressed', String(c === cat));
            if (c === cat) {
                btn.className = "pixel-btn text-[11px] py-1 px-2 border-amber-400 text-amber-300 font-bold";
            } else {
                btn.className = "pixel-btn text-[11px] py-1 px-2";
            }
        }
    });
    renderPlaces();
}

// 🎒 冒險圖鑑與素材庫繪製 (支援關鍵字搜尋、代碼淨化與圖片備援)
function renderPlaces() {
    const container = document.getElementById('placesContainer');
    if (!container) return;

    const searchInput = document.getElementById('placeSearchInput');
    const query = searchInput ? searchInput.value.trim().toLowerCase() : '';

    let filtered = currentCategory === 'all' 
        ? window.placesDatabase 
        : window.placesDatabase.filter(p => p.category === currentCategory);

    if (query) {
        filtered = filtered.filter(p => {
            const cleanName = getCleanPlaceName(p).toLowerCase();
            return cleanName.includes(query) ||
                (p.sub && p.sub.toLowerCase().includes(query)) ||
                (p.desc && p.desc.toLowerCase().includes(query));
        });
    }

    const countEl = document.getElementById('placeTotalCount');
    if (countEl) countEl.textContent = `${filtered.length} ITEMS`;

    if (filtered.length === 0) {
        container.innerHTML = `<div class="text-center py-10 text-slate-400 font-body text-xs">⚔️ 尚無符合條件的景點或素材</div>`;
        return;
    }

    container.innerHTML = filtered.map(place => {
        const displayName = getCleanPlaceName(place);
        const categoryIcon = getCategoryIcon(place.category);
        const mapSearchUrl = getGoogleMapsUrl(place);
        const safeId = escapeForInlineHandler(place.id);
        const hasCoords = Number.isFinite(place.lat) && Number.isFinite(place.lng);
        const noCoordsBadge = hasCoords ? '' : '<p class="text-[10px] text-amber-300/90 mt-0.5 font-body">📍 尚無座標，不會顯示在地圖上</p>';
        const imgSrc = safeHttpUrl(place.img, FALLBACK_PLACE_IMG);

        return `
            <div class="pixel-box p-2.5 rounded flex flex-col gap-2 hover:border-slate-500 transition">
                <div class="flex gap-2.5 cursor-pointer" onclick="focusMapOnPlace('${safeId}')" title="點擊在動態地圖上定位">
                    <img src="${escapeAttr(imgSrc)}" alt="" loading="lazy" class="w-16 h-16 object-cover rounded border border-slate-700 bg-slate-900 shrink-0" onerror="this.onerror=null; this.src='${FALLBACK_PLACE_IMG}';">
                    <div class="flex-1 min-w-0">
                        <div class="flex items-center justify-between gap-1">
                            <h3 class="font-bold text-amber-300 text-xs md:text-sm font-pixel-jp truncate">${escapeHtml(displayName)}</h3>
                            <span class="text-[10px] px-1.5 py-0.5 bg-slate-800 text-slate-400 rounded font-pixel-en shrink-0">${escapeHtml(categoryIcon)}</span>
                        </div>
                        <p class="text-[11px] text-sky-300 truncate mt-0.5 font-body">${escapeHtml(place.sub || '')}</p>
                        <p class="text-[11px] text-slate-400 line-clamp-2 mt-1 leading-relaxed font-body">${escapeHtml(place.desc || '')}</p>
                        ${noCoordsBadge}
                    </div>
                </div>

                <div class="flex items-center justify-between pt-1 border-t border-slate-800 text-xs flex-wrap gap-1">
                    <div class="flex items-center gap-2">
                        <button onclick="focusMapOnPlace('${safeId}')" class="text-sky-300 hover:text-sky-200 hover:underline flex items-center gap-1 text-[11px] font-pixel-jp min-h-[24px] px-1" title="在地圖上聚焦此景點" aria-label="${escapeAttr(`在地圖上定位「${displayName}」`)}">
                            <i class="fa-solid fa-crosshairs text-sky-400"></i> 定位
                        </button>
                        <a href="${escapeAttr(mapSearchUrl)}" target="_blank" rel="noopener noreferrer" class="text-emerald-400 hover:underline flex items-center gap-1 text-[11px] font-pixel-jp min-h-[24px] px-1" aria-label="${escapeAttr(`用 Google 地圖導航到「${displayName}」（開啟新分頁）`)}">
                            <i class="fa-solid fa-location-arrow"></i> 導航
                        </a>
                    </div>
                    <div class="flex items-center gap-1 font-pixel-en text-[10px] overflow-x-auto">
                        <span class="text-slate-400 mr-0.5 shrink-0">裝備至:</span>
                        ${Array.from({length: getTotalDays()}, (_, i) => i + 1).map(d => `<button onclick="addToItinerary('${safeId}', ${d})" class="min-w-[24px] min-h-[24px] px-1.5 py-0.5 bg-sky-950 border border-sky-600 text-sky-300 rounded hover:bg-sky-800 shrink-0" aria-label="${escapeAttr(`D${d}：把「${displayName}」裝備至第 ${d} 天`)}">D${d}</button>`).join('')}
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

// -------------------------------------------------------------
// 📜 主線行程：日期分頁、拖曳排序、新增 / 移除景點
// -------------------------------------------------------------

let draggedItemIndex = null;

const DAY_TAB_ACTIVE_CLASS = 'px-2.5 py-1 bg-amber-500 text-slate-950 font-bold border border-amber-300 rounded shrink-0';
const DAY_TAB_INACTIVE_CLASS = 'px-2.5 py-1 bg-slate-800 text-slate-300 border border-slate-600 rounded hover:bg-slate-700 shrink-0';

function renderDayTabs() {
    const container = document.getElementById('dayTabsContainer');
    if (!container) return;

    const totalDays = getTotalDays();

    let html = '';
    for (let d = 1; d <= totalDays; d++) {
        const isActive = d === currentDay;
        const btnClass = isActive ? DAY_TAB_ACTIVE_CLASS : DAY_TAB_INACTIVE_CLASS;
        html += `<button onclick="playSfx('click'); selectDay(${d})" id="dayBtn-${d}" class="${btnClass}" aria-label="D${d}（第 ${d} 天）" aria-pressed="${isActive}">D${d}</button>`;
    }
    container.innerHTML = html;
}

function selectDay(day) {
    currentDay = day;
    const totalDays = getTotalDays();
    for (let d = 1; d <= totalDays; d++) {
        const btn = document.getElementById(`dayBtn-${d}`);
        if (btn) {
            btn.className = (d === day) ? DAY_TAB_ACTIVE_CLASS : DAY_TAB_INACTIVE_CLASS;
            btn.setAttribute('aria-pressed', String(d === day));
        }
    }
    
    const titleEl = document.getElementById('currentDayTitle');
    if (titleEl) {
        titleEl.textContent = getDayTitle(day);
    }

    renderItinerary();
    renderMapMarkers();
}

// -------------------------------------------------------------
// 🔄 ITINERARY DRAG & DROP & REORDERING HANDLERS
// -------------------------------------------------------------

function moveItineraryItem(fromIndex, toIndex) {
    const list = window.itinerary[currentDay];
    if (!list || fromIndex < 0 || toIndex < 0 || fromIndex >= list.length || toIndex >= list.length) return;
    const [movedItem] = list.splice(fromIndex, 1);
    list.splice(toIndex, 0, movedItem);
    saveData();
    renderItinerary();
    renderMapMarkers();
    if (typeof playSfx === 'function') playSfx('click');
}

function handleItineraryDragStart(e, index) {
    draggedItemIndex = index;
    e.dataTransfer.effectAllowed = 'move';
    e.currentTarget.classList.add('opacity-40', 'border-amber-400');
}

function handleItineraryDragOver(e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
}

function handleItineraryDrop(e, dropIndex) {
    e.preventDefault();
    if (draggedItemIndex !== null && draggedItemIndex !== dropIndex) {
        moveItineraryItem(draggedItemIndex, dropIndex);
    }
}

function handleItineraryDragEnd(e) {
    draggedItemIndex = null;
    e.currentTarget.classList.remove('opacity-40', 'border-amber-400');
}

function updateItineraryNote(index, newNote) {
    const dayItems = window.itinerary[currentDay];
    if (!dayItems || !dayItems[index]) return;
    dayItems[index].sub = newNote;
    saveData();
}

// 📜 主線行程與拖曳排序繪製
function renderItinerary() {
    const container = document.getElementById('itineraryContainer');
    if (!container) return;

    const dayItems = window.itinerary[currentDay] || [];
    const countEl = document.getElementById('dayItemCount');
    if (countEl) countEl.textContent = `${dayItems.length} QUESTS`;

    const titleEl = document.getElementById('currentDayTitle');
    if (titleEl) {
        titleEl.textContent = DAY_TITLES[currentDay] || `🗓️ 第 ${currentDay} 天冒險計畫`;
    }

    if (dayItems.length === 0) {
        container.innerHTML = `
            <div class="text-center py-8 text-slate-400 font-body text-xs border-2 border-dashed border-slate-800 rounded">
                🛡️ 第 ${currentDay} 天尚未裝備任何景點，請從左側素材庫或地圖新增！
            </div>
        `;
        return;
    }

    container.innerHTML = dayItems.map((item, index) => {
        const displayName = getCleanPlaceName(item);
        const safeId = escapeForInlineHandler(item.id);
        const mapSearchUrl = getGoogleMapsUrl(item);

        const isFirst = index === 0;
        const isLast = index === dayItems.length - 1;
        const safeSub = escapeAttr(item.sub || '');

        return `
            <div draggable="true" 
                ondragstart="handleItineraryDragStart(event, ${index})" 
                ondragover="handleItineraryDragOver(event)" 
                ondrop="handleItineraryDrop(event, ${index})" 
                ondragend="handleItineraryDragEnd(event)" 
                class="bg-slate-900 border border-sky-800/80 p-2 rounded flex items-center justify-between gap-2 hover:border-sky-500 transition cursor-grab active:cursor-grabbing group">
                
                <div class="flex items-center gap-2 min-w-0 flex-1">
                    <span class="text-slate-400 group-hover:text-amber-400 font-bold select-none text-sm cursor-grab" title="按住拖曳排序（鍵盤請用右側的上移 / 下移按鈕）" aria-hidden="true">⣿</span>
                    
                    <span class="w-5 h-5 rounded-full bg-amber-500 text-slate-950 font-pixel-en font-bold text-[10px] flex items-center justify-center shrink-0">
                        ${index + 1}
                    </span>

                    <div class="min-w-0 flex-1">
                        <h4 class="font-bold text-amber-300 text-xs font-pixel-jp truncate cursor-pointer hover:text-amber-200" onclick="focusMapOnPlace('${safeId}')" title="點擊在地圖上定位此景點">${escapeHtml(displayName)}</h4>
                        <input type="text" 
                            value="${safeSub}" 
                            placeholder="✏️ 點擊自由輸入備註/時間安排..." 
                            oninput="updateItineraryNote(${index}, this.value)"
                            onchange="updateItineraryNote(${index}, this.value)"
                            onclick="event.stopPropagation()"
                            class="itinerary-note-input mt-0.5"
                            aria-label="${escapeAttr(`第 ${index + 1} 站「${displayName}」的備註`)}"
                            title="主線行程藍色備註（可自由點擊編輯）">
                    </div>
                </div>

                <div class="flex items-center gap-1.5 shrink-0 text-xs font-pixel-jp">
                    <div class="flex flex-col gap-0.5">
                        <button onclick="moveItineraryItem(${index}, ${index - 1})" class="${isFirst ? 'opacity-20 cursor-not-allowed' : 'hover:text-amber-300 text-slate-400'} w-6 h-6 flex items-center justify-center text-[10px]" ${isFirst ? 'disabled' : ''} title="向上移動" aria-label="${escapeAttr(`把「${displayName}」往前移一位`)}">
                            <i class="fa-solid fa-chevron-up"></i>
                        </button>
                        <button onclick="moveItineraryItem(${index}, ${index + 1})" class="${isLast ? 'opacity-20 cursor-not-allowed' : 'hover:text-amber-300 text-slate-400'} w-6 h-6 flex items-center justify-center text-[10px]" ${isLast ? 'disabled' : ''} title="向下移動" aria-label="${escapeAttr(`把「${displayName}」往後移一位`)}">
                            <i class="fa-solid fa-chevron-down"></i>
                        </button>
                    </div>

                    <button onclick="focusMapOnPlace('${safeId}')" class="pixel-btn text-[10px] py-1 px-1.5 text-sky-300" title="在地圖上定位" aria-label="${escapeAttr(`在地圖上定位「${displayName}」`)}">
                        🎯 定位
                    </button>
                    <a href="${escapeAttr(mapSearchUrl)}" target="_blank" rel="noopener noreferrer" class="pixel-btn text-[10px] py-1 px-1.5 text-emerald-400" aria-label="${escapeAttr(`用 Google 地圖導航到「${displayName}」（開啟新分頁）`)}">
                        📍 導航
                    </a>
                    <button onclick="removeFromItinerary('${safeId}')" class="text-slate-400 hover:text-rose-400 text-xs w-6 h-6 flex items-center justify-center" title="從行程移除" aria-label="${escapeAttr(`把「${displayName}」從行程移除`)}">
                        <i class="fa-solid fa-trash-can"></i>
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

function addToItinerary(placeId, day) {
    const place = window.placesDatabase.find(p => String(p.id) === String(placeId));
    if (!place) return;

    if (!window.itinerary[day]) window.itinerary[day] = [];
    
    if (!window.itinerary[day].some(p => String(p.id) === String(placeId))) {
        window.itinerary[day].push(place);
        saveData();
        renderItinerary();
        renderMapMarkers();
        playSfx('equip');
        showCustomAlert(`已將「${getCleanPlaceName(place)}」裝備至 第 ${day} 天行程！`, '⚔️');
    } else {
        showCustomAlert(`「${getCleanPlaceName(place)}」已在 第 ${day} 天行程中！`, '⚠️');
    }
}

function removeFromItinerary(placeId) {
    if (!window.itinerary[currentDay]) return;
    window.itinerary[currentDay] = window.itinerary[currentDay].filter(p => String(p.id) !== String(placeId));
    saveData();
    renderItinerary();
    renderMapMarkers();
    playSfx('delete');
}

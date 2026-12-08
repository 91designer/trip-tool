// -------------------------------------------------------------
// 🗺️ LEAFLET MAP ENGINE WITH ROUTE POLYLINES & MARKERS
// -------------------------------------------------------------

let mapInstance = null;
let mapMarkersGroup = null;   // L.markerClusterGroup：距離太近的圖釘會合併成帶數字的圓圈
let mapRouteLayerGroup = null;
let mapBasemapLayer = null;
let markersMap = {};

// 底圖：OpenFreeMap 的深色向量地圖 (免費、不需帳號或金鑰；資料來自 OpenStreetMap)。
// 用 MapLibre GL 繪製 (需要瀏覽器支援 WebGL)；程式與樣式皆由本站 vendor/ 提供，只有圖磚、字型、圖示向 tiles.openfreemap.org 取得。
const BASEMAP_STYLE_URL = 'https://tiles.openfreemap.org/styles/dark';
const BASEMAP_ATTRIBUTION = '<a href="https://openfreemap.org" target="_blank" rel="noopener noreferrer">OpenFreeMap</a> &copy; <a href="https://openmaptiles.org/" target="_blank" rel="noopener noreferrer">OpenMapTiles</a> Data from <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>';
const MAP_MAX_ZOOM = 18;

// 圖釘 / 群集圓圈的圖示：divIcon 無法直接帶 aria-label，所以在建立元素時補上，
// 讓螢幕閱讀器念得出「第 2 站：某景點」或「3 個景點合併，按 Enter 展開」。
const AccessibleDivIcon = L.DivIcon ? L.DivIcon.extend({
    createIcon: function (oldIcon) {
        const el = L.DivIcon.prototype.createIcon.call(this, oldIcon);
        if (this.options.ariaLabel) el.setAttribute('aria-label', this.options.ariaLabel);
        if (this.options.titleText) el.setAttribute('title', this.options.titleText);
        return el;
    }
}) : null;

function isWebGLAvailable() {
    try {
        const canvas = document.createElement('canvas');
        return !!(canvas.getContext('webgl2') || canvas.getContext('webgl'));
    } catch (e) {
        return false;
    }
}

function mapLibrariesReady() {
    return typeof L !== 'undefined' && typeof L.markerClusterGroup === 'function';
}

function announceMapStatus(text) {
    const el = document.getElementById('mapStatus');
    if (el) el.textContent = text;
}

function createClusterIcon(cluster) {
    const children = cluster.getAllChildMarkers();
    const count = children.length;
    const steps = children
        .map(m => m.options.dayStep)
        .filter(n => Number.isInteger(n))
        .sort((a, b) => a - b);
    const hasDayStep = steps.length > 0;
    const names = children.slice(0, 4).map(m => m.options.placeName).filter(Boolean).join('、');
    const label = `${count} 個景點距離很近，已合併${hasDayStep ? `（含第 ${steps.join('、')} 站）` : ''}：${names}${count > 4 ? ' 等' : ''}。按 Enter 展開`;
    const sizeClass = count >= 100 ? 'rpg-cluster-lg' : (count >= 10 ? 'rpg-cluster-md' : 'rpg-cluster-sm');
    return new AccessibleDivIcon({
        className: 'rpg-cluster-icon',
        html: `<div class="rpg-cluster ${hasDayStep ? 'rpg-cluster-day' : ''} ${sizeClass}" aria-hidden="true"><span>${count}</span></div>`,
        iconSize: [42, 42],
        iconAnchor: [21, 21],
        ariaLabel: label,
        titleText: label
    });
}

function initRpgMap() {
    if (mapInstance) return;

    const mapContainer = document.getElementById('rpgMap');
    if (!mapContainer) return;

    if (!mapLibrariesReady()) {
        setTimeout(initRpgMap, 300);
        return;
    }

    try {
        const loadingText = document.getElementById('mapLoadingText');
        if (loadingText) loadingText.remove();

        const reduceMotion = prefersReducedMotion();
        mapInstance = L.map('rpgMap', {
            center: [35.6812, 139.7671],
            zoom: 11,
            maxZoom: MAP_MAX_ZOOM,
            zoomControl: true,
            // 「減少動態」：關閉縮放 / 淡入動畫
            zoomAnimation: !reduceMotion,
            fadeAnimation: !reduceMotion,
            markerZoomAnimation: !reduceMotion
        });

        if (isWebGLAvailable() && typeof maplibregl !== 'undefined' && typeof L.maplibreGL === 'function') {
            mapBasemapLayer = L.maplibreGL({
                style: BASEMAP_STYLE_URL,
                attributionControl: { customAttribution: BASEMAP_ATTRIBUTION },
                maxZoom: MAP_MAX_ZOOM
            }).addTo(mapInstance);
            // 底圖只是背景：不要讓它進入鍵盤焦點順序或被螢幕閱讀器念出
            const glContainer = mapBasemapLayer.getContainer();
            if (glContainer) glContainer.setAttribute('aria-hidden', 'true');
            const glMap = mapBasemapLayer.getMaplibreMap();
            if (glMap) {
                const canvas = glMap.getCanvas();
                if (canvas) { canvas.setAttribute('tabindex', '-1'); canvas.removeAttribute('role'); canvas.removeAttribute('aria-label'); }
                glMap.on('error', (e) => console.warn('Basemap error:', e && e.error ? e.error.message : e));
            }
        } else {
            // 瀏覽器不支援 WebGL：底圖畫不出來，但圖釘、路線與群集仍可使用
            const note = document.createElement('p');
            note.className = 'map-basemap-note';
            note.textContent = '這個瀏覽器不支援 WebGL，所以看不到地圖底圖；圖釘與路線仍可使用。';
            mapContainer.appendChild(note);
            mapInstance.attributionControl.addAttribution(BASEMAP_ATTRIBUTION);
        }

        mapRouteLayerGroup = L.layerGroup().addTo(mapInstance);
        mapMarkersGroup = L.markerClusterGroup({
            maxClusterRadius: 46,
            showCoverageOnHover: false,
            zoomToBoundsOnClick: true,
            spiderfyOnMaxZoom: true,       // 座標完全相同的景點，放到最大還是重疊時，點開會呈放射狀展開
            animate: !reduceMotion,
            animateAddingMarkers: false,
            chunkedLoading: true,
            iconCreateFunction: createClusterIcon,
            spiderLegPolylineOptions: { weight: 2, color: '#f59e0b', opacity: 0.8 }
        }).addTo(mapInstance);

        mapMarkersGroup.on('spiderfied', (e) => announceMapStatus(`已展開 ${e.markers.length} 個景點，按 Esc 收合`));
        mapMarkersGroup.on('unspiderfied', () => announceMapStatus('已收合'));
        mapMarkersGroup.on('clusterclick', () => announceMapStatus('已放大並展開合併的景點'));

        // Esc：收合展開的圖釘 (有視窗開著時由視窗自己處理 Esc)
        mapContainer.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && mapMarkersGroup && !document.querySelector('[role="dialog"]:not(.hidden)')) {
                mapMarkersGroup.unspiderfy();
                if (mapInstance) mapInstance.closePopup();
            }
        });

        renderMapMarkers();

        setTimeout(() => { if (mapInstance) mapInstance.invalidateSize(); }, 300);
        setTimeout(() => { if (mapInstance) mapInstance.invalidateSize(); }, 1000);

    } catch (e) {
        console.error("Map initialization error:", e);
    }
}

function buildMapPopupHtml(place, dayIndex, catIcon, isDayStep) {
    const safeId = escapeForInlineHandler(place.id);
    const mapSearchUrl = safeHttpUrl(getGoogleMapsUrl(place), 'https://www.google.com/maps');
    return `
        <div class="text-xs p-1 max-w-[210px] space-y-1 font-body">
            <div class="font-bold text-amber-300 text-sm flex items-center gap-1 font-pixel-jp">
                ${isDayStep ? `<span class="text-amber-400 font-pixel-en">#${dayIndex + 1}</span>` : ''}
                ${escapeHtml(catIcon)} ${escapeHtml(place.name)}
            </div>
            <p class="text-sky-300 text-[10px] truncate">${escapeHtml(place.sub || '')}</p>
            <p class="text-slate-300 text-[11px] line-clamp-2 leading-relaxed">${escapeHtml(place.desc || '')}</p>
            <div class="pt-1.5 flex items-center justify-between border-t border-slate-700">
                <a href="${escapeAttr(mapSearchUrl)}" target="_blank" rel="noopener noreferrer" class="text-emerald-400 hover:underline text-[10px] font-bold font-pixel-jp inline-block py-1">
                    📍 Google Map 導航
                </a>
                <div class="flex gap-1 font-pixel-en">
                    ${[1,2,3,4,5,6].map(d => `<button onclick="addToItinerary('${safeId}', ${d})" aria-label="D${d}：加入第 ${d} 天行程" class="min-w-[24px] min-h-[24px] px-1 py-0.5 ${currentDay === d ? 'bg-amber-500 text-slate-950 font-bold' : 'bg-amber-900 text-amber-200'} border border-amber-500 rounded text-[10px]">D${d}</button>`).join('')}
                </div>
            </div>
        </div>
    `;
}

function hasMapCoords(place) {
    return !!place && Number.isFinite(place.lat) && Number.isFinite(place.lng);
}

function renderMapMarkers() {
    if (!mapInstance || !mapMarkersGroup) return;

    mapMarkersGroup.clearLayers();
    if (mapRouteLayerGroup) mapRouteLayerGroup.clearLayers();
    markersMap = {};

    const isFilterDayOnly = document.getElementById('mapFilterDayOnly')?.checked;
    const activeDayPlaces = window.itinerary[currentDay] || [];
    const targetPlaces = isFilterDayOnly ? activeDayPlaces : window.placesDatabase;

    const bounds = [];

    // 1. 繪製當日主線行程的路線連線 (Polyline Routes)；路線永遠使用真實座標
    const validDayPlaces = activeDayPlaces.filter(hasMapCoords);
    if (validDayPlaces.length > 1) {
        const pathLatLngs = validDayPlaces.map(p => [p.lat, p.lng]);
        
        const polylineGlow = L.polyline(pathLatLngs, {
            color: '#0284c7',
            weight: 8,
            opacity: 0.4,
            lineCap: 'round',
            interactive: false
        });
        
        const polylineMain = L.polyline(pathLatLngs, {
            color: '#f59e0b',
            weight: 4,
            opacity: 0.9,
            dashArray: '8, 8',
            lineCap: 'round',
            interactive: false
        });

        if (mapRouteLayerGroup) {
            mapRouteLayerGroup.addLayer(polylineGlow);
            mapRouteLayerGroup.addLayer(polylineMain);
        }
    }

    // 2. 繪製景點圖釘 (沒有座標的景點不會出現在地圖上，也不會再被隨機丟在東京車站)
    const markers = [];
    targetPlaces.forEach(place => {
        if (!hasMapCoords(place)) return;

        const catIcon = getCategoryIcon(place.category);
        const dayIndex = activeDayPlaces.findIndex(p => String(p.id) === String(place.id));
        const isDayStep = dayIndex !== -1;
        const stepBadge = isDayStep ? `<span class="absolute -top-2 -right-2 bg-amber-500 text-slate-950 text-[11px] map-pin-number px-1 rounded-full border border-amber-200">${dayIndex + 1}</span>` : '';
        const cleanName = getCleanPlaceName(place);
        const pinLabel = isDayStep ? `第 ${dayIndex + 1} 站：${cleanName}` : cleanName;

        const customIcon = new AccessibleDivIcon({
            className: 'rpg-custom-pin',
            html: `
                <div aria-hidden="true" class="relative bg-slate-900 border-2 ${isDayStep ? 'border-amber-400 scale-110 shadow-amber-500/50' : 'border-slate-600 opacity-80'} text-slate-100 rounded-full w-9 h-9 flex items-center justify-center shadow-lg text-sm font-bold transform transition hover:scale-125 hover:border-amber-200 cursor-pointer">
                    ${escapeHtml(catIcon)}
                    ${stepBadge}
                </div>
            `,
            iconSize: [36, 36],
            iconAnchor: [18, 18],
            ariaLabel: pinLabel
        });

        // title：滑鼠停留時的提示；aria-label (見 AccessibleDivIcon) 讓螢幕閱讀器念得出景點名稱。
        // Leaflet 的圖釘預設可用 Tab 聚焦、Enter 開啟氣泡。
        const marker = L.marker([place.lat, place.lng], {
            icon: customIcon,
            title: pinLabel,
            alt: pinLabel,
            placeName: cleanName,
            dayStep: isDayStep ? dayIndex + 1 : null
        }).bindPopup(buildMapPopupHtml(place, dayIndex, catIcon, isDayStep));

        markers.push(marker);
        markersMap[String(place.id)] = marker;
        bounds.push([place.lat, place.lng]);
    });
    mapMarkersGroup.addLayers(markers);

    if (isFilterDayOnly && bounds.length > 0) {
        mapInstance.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 });
    }
}

// 確保某個圖釘「看得到」：如果它被收在群集圓圈裡，就依序放大 / 放射狀展開，直到它單獨顯示，再執行 done()。
// 不使用 Leaflet.markercluster 的 zoomToShowLayer：它會留下等待中的事件，圖釘若在途中被重畫 (例如切換日期) 會丟出例外。
// 這裡每一步都重新檢查圖釘還在不在，不在就安靜地停止。
function revealMarker(marker, done, tries = 0) {
    // 一律延後到下一個事件循環再處理：這個函式常由 moveend 事件觸發，而 Leaflet 的彈出視窗自動平移
    // 會在同一個呼叫裡「停止動畫 ➔ 同步觸發 moveend」，若在這時又開 / 關彈出視窗，會讓它拿到已被移除的地圖而丟出例外。
    setTimeout(() => {
        const group = mapMarkersGroup;
        if (!marker || !group || !mapInstance || !group.hasLayer(marker) || tries > 14) return;
        const visible = group.getVisibleParent(marker);
        if (visible === marker) { done(); return; }
        if (visible && !group._inZoomAnimation) {
            // 與使用者點擊群集圓圈相同的行為 (縮放到涵蓋範圍；座標相同或已到最大縮放則放射狀展開)
            group._zoomOrSpiderfy({ layer: visible });
        }
        revealMarker(marker, done, tries + 1);
    }, tries === 0 ? 0 : 350);
}

function focusMapOnPlace(placeId) {
    const place = window.placesDatabase.find(p => String(p.id) === String(placeId));
    if (!hasMapCoords(place)) {
        showCustomAlert(place
            ? '這個景點還沒有座標，所以無法在地圖上定位。請先補上經緯度。'
            : '找不到此景點！', '⚠️');
        return;
    }

    if (!mapInstance) {
        initRpgMap();
    }

    const dayOnlyCheckbox = document.getElementById('mapFilterDayOnly');
    const activeDayPlaces = window.itinerary[currentDay] || [];
    const isInCurrentDay = activeDayPlaces.some(p => String(p.id) === String(placeId));

    if (dayOnlyCheckbox && dayOnlyCheckbox.checked && !isInCurrentDay) {
        dayOnlyCheckbox.checked = false;
        renderMapMarkers();
    }

    if (mapInstance) {
        const target = L.latLng(place.lat, place.lng);
        const zoom = Math.max(mapInstance.getZoom(), 15);
        const marker = markersMap[String(placeId)];

        // 先移到景點，再確保它沒有被收在群集圓圈裡 (必要時放大或放射狀展開)，最後開啟氣泡
        let shown = false;
        const showPopup = () => {
            if (shown) return;
            shown = true;
            mapInstance.off('moveend', showPopup);
            revealMarker(marker, () => marker.openPopup());
        };
        const alreadyThere = mapInstance.getZoom() === zoom && mapInstance.getCenter().distanceTo(target) < 1;
        if (alreadyThere) {
            showPopup();
        } else {
            mapInstance.once('moveend', showPopup);
            mapInstance.setView(target, zoom, { animate: !prefersReducedMotion() });
            setTimeout(showPopup, 800);   // 保險：萬一沒有觸發 moveend
        }

        const mapElement = document.getElementById('rpgMap');
        if (mapElement && window.innerWidth < 1024) {
            mapElement.scrollIntoView({ behavior: getScrollBehavior(), block: 'center' });
        }

        if (typeof playSfx === 'function') playSfx('click');
    }
}

function resetMapView() {
    if (mapInstance) {
        const activeDayPlaces = window.itinerary[currentDay] || [];
        const validDayPlaces = activeDayPlaces.filter(hasMapCoords);
        if (validDayPlaces.length > 0) {
            const dayBounds = validDayPlaces.map(p => [p.lat, p.lng]);
            mapInstance.fitBounds(dayBounds, { padding: [40, 40], maxZoom: 14 });
        } else {
            mapInstance.setView([35.6812, 139.7671], 11);
        }
        mapInstance.invalidateSize();
        if (typeof playSfx === 'function') playSfx('click');
    }
}

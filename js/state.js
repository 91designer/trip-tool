// -------------------------------------------------------------
// 🧠 應用程式狀態 (APP STATE) 與「官方預設值」工廠函式
// 預設資料本身在 js/data/trip.js
// -------------------------------------------------------------

// 依 DEFAULT_ITINERARY_IDS 組出每天的預設行程
function getDefaultItinerary() {
    const itineraryByDay = {};
    Object.keys(DEFAULT_ITINERARY_IDS).forEach(day => {
        itineraryByDay[day] = DEFAULT_ITINERARY_IDS[day].map(id => DEFAULT_PLACES.find(p => p.id === id));
    });
    return itineraryByDay;
}

// 🔒 安全與唯讀不可變之官方原廠預設範本 (MASTER BASELINE - IMMUTABLE)
const OFFICIAL_DEFAULT_PLACES = Object.freeze(JSON.parse(JSON.stringify(DEFAULT_PLACES)));

function getOfficialDefaultPlaces() {
    return JSON.parse(JSON.stringify(OFFICIAL_DEFAULT_PLACES));
}

function getOfficialDefaultItinerary() {
    return JSON.parse(JSON.stringify(getDefaultItinerary()));
}

function getOfficialDefaultWishlist() {
    return JSON.parse(JSON.stringify(DEFAULT_WISHLIST));
}

function getOfficialDefaultFlightHotelInfo() {
    return JSON.parse(JSON.stringify(DEFAULT_FLIGHT_HOTEL_INFO));
}

function getOfficialDefaultTripConfig() {
    return JSON.parse(JSON.stringify(DEFAULT_TRIP_CONFIG));
}

function getOfficialDefaultShoppingList() {
    return JSON.parse(JSON.stringify(DEFAULT_SHOPPING_LIST));
}

// 把所有行程相關狀態重設為官方預設值 (不寫入 localStorage、不重繪)
function resetStateToOfficialDefaults() {
    window.placesDatabase = getOfficialDefaultPlaces();
    window.itinerary = getOfficialDefaultItinerary();
    window.wishlist = getOfficialDefaultWishlist();
    window.flightHotelInfo = getOfficialDefaultFlightHotelInfo();
    window.tripConfig = getOfficialDefaultTripConfig();
    window.shoppingList = getOfficialDefaultShoppingList();
}

resetStateToOfficialDefaults();

let currentCategory = 'all';
let currentDay = 1;

/* =========================================================================
 * constants.js  —  앱 전체에서 쓰는 "상수(변하지 않는 값)" 모음
 * =========================================================================
 * 카테고리 정의, 핀 색상, 좌표, 키워드 매핑, 지도 스타일 등을 모아둡니다.
 * 다른 모든 js 파일이 이 파일의 값을 가져다 쓰므로 가장 먼저 불러옵니다.
 * ========================================================================= */

/* -------------------------------------------------------------------------
 * 1. 기준 좌표 & 검색 반경
 *    - config.js 가 있으면 그 값을 쓰고, 없으면 기본값(힐튼 좌표)을 씁니다.
 *    - (typeof CONFIG !== 'undefined') 는 "config.js 가 로드됐는지" 확인입니다.
 * ----------------------------------------------------------------------- */
const BASE_LOCATION =
  (typeof CONFIG !== 'undefined' && CONFIG.BASE_LOCATION)
    ? CONFIG.BASE_LOCATION
    : { lat: 21.2819, lng: -157.8394 };

const SEARCH_RADIUS =
  (typeof CONFIG !== 'undefined' && CONFIG.SEARCH_RADIUS)
    ? CONFIG.SEARCH_RADIUS
    : 10000; // 미터(10km)

/* -------------------------------------------------------------------------
 * 2. 카테고리 정의 (14개 + 기타)
 *    - key: 카테고리 ID (코드에서 식별자로 사용)
 *    - nameKo / nameEn: 화면에 표시할 한/영 이름
 *    - color: 핀 색상 (HEX)
 *    - emoji: 핀 안에 들어갈 이모지
 *    'other'(기타)는 분류에 실패한 음식점을 위한 안전망 카테고리입니다.
 * ----------------------------------------------------------------------- */
const CATEGORIES = {
  korean:             { nameKo: '한식',                     nameEn: 'Korean',                  color: '#E74C3C', emoji: '🇰🇷' },
  japanese:           { nameKo: '일식',                     nameEn: 'Japanese',                color: '#E67E22', emoji: '🍣' },
  chinese:            { nameKo: '중식',                     nameEn: 'Chinese',                 color: '#F1C40F', emoji: '🥢' },
  steak_casual:       { nameKo: '스테이크 & 캐주얼 다이닝',  nameEn: 'Steak & Casual Dining',   color: '#8B4513', emoji: '🥩' },
  seafood_local:      { nameKo: '해산물 & 로컬 요리',        nameEn: 'Seafood & Hawaiian Local',color: '#1ABC9C', emoji: '🦐' },
  bar_pub:            { nameKo: '술집 & 바',               nameEn: 'Bars & Pubs',             color: '#9B59B6', emoji: '🍺' },
  cafe_dessert:       { nameKo: '카페 & 디저트',            nameEn: 'Café & Dessert',          color: '#FF69B4', emoji: '☕' },
  fastfood_burger:    { nameKo: '패스트푸드 & 버거',        nameEn: 'Fast Food & Burgers',     color: '#FF6347', emoji: '🍔' },
  italian_pizza:      { nameKo: '이탈리안 & 피자',          nameEn: 'Italian & Pizza',         color: '#2ECC71', emoji: '🍕' },
  mexican_taco:       { nameKo: '멕시칸 & 타코',            nameEn: 'Mexican & Tacos',         color: '#E91E63', emoji: '🌮' },
  thai_vietnamese:    { nameKo: '태국 & 베트남',            nameEn: 'Thai & Vietnamese',       color: '#00BCD4', emoji: '🍜' },
  brunch_vegan:       { nameKo: '브런치 & 비건',            nameEn: 'Brunch & Vegan/Healthy',  color: '#8BC34A', emoji: '🥗' },
  hawaiian:           { nameKo: '하와이안 전통',            nameEn: 'Hawaiian Traditional',    color: '#FF9800', emoji: '🌺' },
  buffet_seafoodboil: { nameKo: '뷔페 & 씨푸드 보일',       nameEn: 'Buffet & Seafood Boil',   color: '#3F51B5', emoji: '🦞' },
  other:              { nameKo: '기타',                     nameEn: 'Other',                   color: '#9E9E9E', emoji: '🍽️' }
};

// 카테고리 표시 순서 (범례/필터 목록에서 이 순서대로 보여줍니다)
const CATEGORY_ORDER = [
  'korean', 'japanese', 'chinese', 'steak_casual', 'seafood_local',
  'bar_pub', 'cafe_dessert', 'fastfood_burger', 'italian_pizza', 'mexican_taco',
  'thai_vietnamese', 'brunch_vegan', 'hawaiian', 'buffet_seafoodboil', 'other'
];

/* -------------------------------------------------------------------------
 * 3. 이름 기반 키워드 매핑
 *    음식점 "이름"에 아래 단어가 들어있으면 해당 카테고리로 분류합니다.
 *    (가장 정확한 1순위 분류 방법)
 * ----------------------------------------------------------------------- */
const CATEGORY_KEYWORDS = {
  korean:             ['korean', 'bibimbap', 'bulgogi', 'kimchi', 'k-bbq', 'kbbq', '한식', '한국'],
  japanese:           ['japanese', 'sushi', 'ramen', 'izakaya', 'tempura', 'udon', 'sashimi', 'teriyaki', 'tonkatsu', '일식'],
  chinese:            ['chinese', 'dim sum', 'wonton', 'peking', 'szechuan', 'cantonese', 'noodle house', '중식', '중국'],
  steak_casual:       ['steak', 'steakhouse', 'grill', 'prime rib', 'chops', 'casual dining', 'american grill'],
  seafood_local:      ['seafood', 'fish', 'crab', 'lobster', 'shrimp', 'oyster', 'clam', 'ocean', 'local'],
  bar_pub:            ['bar', 'pub', 'brewery', 'cocktail', 'lounge', 'tavern', 'nightclub', 'wine bar', 'sports bar'],
  cafe_dessert:       ['cafe', 'café', 'coffee', 'bakery', 'dessert', 'pastry', 'gelato', 'ice cream', 'tea', 'boba', 'shave ice', 'açaí'],
  fastfood_burger:    ['mcdonald', 'burger', 'wendy', 'subway', 'kfc', 'jack in the box', 'fast food', 'drive-thru', 'five guys', "arby's"],
  italian_pizza:      ['italian', 'pizza', 'pasta', 'trattoria', 'ristorante', 'pizzeria', 'calzone'],
  mexican_taco:       ['mexican', 'taco', 'burrito', 'enchilada', 'quesadilla', 'cantina', 'taqueria', 'salsa'],
  thai_vietnamese:    ['thai', 'vietnamese', 'pho', 'pad thai', 'banh mi', 'asian fusion', 'curry', 'lemongrass', 'spring roll'],
  brunch_vegan:       ['brunch', 'vegan', 'vegetarian', 'organic', 'health', 'salad', 'smoothie', 'acai', 'farm-to-table', 'gluten-free'],
  hawaiian:           ['hawaiian', 'poke', 'loco moco', 'luau', 'plate lunch', 'spam musubi', 'kalua', 'poi', 'manapua', 'aloha', 'island'],
  buffet_seafoodboil: ['buffet', 'all you can eat', 'seafood boil', 'crab boil', 'crawfish', 'hot pot', 'shabu']
};

/* -------------------------------------------------------------------------
 * 4. Places API 타입 → 카테고리 매핑
 *    구글이 돌려주는 primaryType/types 값을 우리 카테고리로 바꿉니다.
 *    (키워드 매칭에 실패했을 때 사용하는 2순위 방법)
 * ----------------------------------------------------------------------- */
const TYPE_TO_CATEGORY = {
  korean_restaurant: 'korean',
  japanese_restaurant: 'japanese',
  sushi_restaurant: 'japanese',
  ramen_restaurant: 'japanese',
  chinese_restaurant: 'chinese',
  steak_house: 'steak_casual',
  american_restaurant: 'steak_casual',
  seafood_restaurant: 'seafood_local',
  bar: 'bar_pub',
  pub: 'bar_pub',
  night_club: 'bar_pub',
  wine_bar: 'bar_pub',
  cafe: 'cafe_dessert',
  coffee_shop: 'cafe_dessert',
  bakery: 'cafe_dessert',
  ice_cream_shop: 'cafe_dessert',
  fast_food_restaurant: 'fastfood_burger',
  hamburger_restaurant: 'fastfood_burger',
  italian_restaurant: 'italian_pizza',
  pizza_restaurant: 'italian_pizza',
  mexican_restaurant: 'mexican_taco',
  thai_restaurant: 'thai_vietnamese',
  vietnamese_restaurant: 'thai_vietnamese',
  vegan_restaurant: 'brunch_vegan',
  vegetarian_restaurant: 'brunch_vegan',
  brunch_restaurant: 'brunch_vegan',
  hawaiian_restaurant: 'hawaiian',
  buffet_restaurant: 'buffet_seafoodboil'
};

// 어떤 방법으로도 분류 못 한 경우의 기본 카테고리
const DEFAULT_CATEGORY = 'other';

/* -------------------------------------------------------------------------
 * 5. 가격대 매핑
 *    구글의 가격대 코드(PRICE_LEVEL_*)를 표시용 기호($)로 바꿉니다.
 * ----------------------------------------------------------------------- */
// 가격대 매핑 (구글 priceLevel → 표시 기호 + 1인 대략 예상금액)
// ※ 기준: 구글이 매긴 "메인 요리 1개" 평균가, 환율 약 1달러 = 1,400원 (참고용)
const PRICE_LEVEL_MAP = {
  PRICE_LEVEL_FREE:           { display: '무료',     symbol: '-',    en: 'Free',           estUsd: '무료',     estWon: '무료' },
  PRICE_LEVEL_INEXPENSIVE:    { display: '저렴',     symbol: '$',    en: 'Inexpensive',    estUsd: '$10 이하',  estWon: '약 1.4만원 이하' },
  PRICE_LEVEL_MODERATE:       { display: '보통',     symbol: '$$',   en: 'Moderate',       estUsd: '$11~$30',   estWon: '약 1.5~4.2만원' },
  PRICE_LEVEL_EXPENSIVE:      { display: '비싼',     symbol: '$$$',  en: 'Expensive',      estUsd: '$30 초과',  estWon: '약 4.2만원 이상' },
  PRICE_LEVEL_VERY_EXPENSIVE: { display: '매우 비싼', symbol: '$$$$', en: 'Very Expensive', estUsd: '최고가',    estWon: '4.2만원 이상 (최고급)' }
};

/* -------------------------------------------------------------------------
 * 6. 커스텀 지도 스타일
 *    DESIGN.md 의 따뜻한 크림 톤에 맞춘 구글 지도 색상 설정입니다.
 *    POI(상점) 기본 아이콘은 숨겨서 우리 핀만 깔끔하게 보이게 합니다.
 * ----------------------------------------------------------------------- */
const CUSTOM_MAP_STYLE = [
  { elementType: 'geometry', stylers: [{ color: '#f5f0e8' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#c9d6e3' }] },
  { featureType: 'water', elementType: 'labels.text.fill', stylers: [{ color: '#8eabbe' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#ffffff' }] },
  { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#e0dbd3' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#f0e9de' }] },
  { featureType: 'poi', elementType: 'geometry', stylers: [{ color: '#ebe6dc' }] },
  { featureType: 'all', elementType: 'labels.text.fill', stylers: [{ color: '#080331' }] },
  { featureType: 'all', elementType: 'labels.text.stroke', stylers: [{ color: '#f8f3eb' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#d5e8d0' }] },
  { featureType: 'poi', elementType: 'labels', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.business', stylers: [{ visibility: 'off' }] }
];

/* -------------------------------------------------------------------------
 * 7. 검색 설정
 *    Nearby Search 는 "한 지점 기준 가까운 20개"만 돌려줍니다.
 *    그래서 넓은 범위의 음식점을 최대한 많이 보려면,
 *    여러 지점(격자)에서 촘촘히 나눠 검색한 뒤 합칩니다.
 *    격자의 촘촘함은 선택한 반경에 따라 자동으로 정해집니다.
 *    (실제 계산은 places.js 의 buildSearchGrid 함수 참고)
 * ----------------------------------------------------------------------- */

// 한 번에 검색할 장소 타입들 (식당/카페/바/베이커리/포장·배달)
const SEARCH_INCLUDED_TYPES = [
  'restaurant', 'cafe', 'bar', 'bakery', 'meal_takeaway', 'meal_delivery'
];

// 사용자가 고를 수 있는 검색 반경 목록 (km) — 10km 이상도 포함
const RADIUS_OPTIONS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 15, 20];

// 기본 검색 반경 (km) — config.js 의 SEARCH_RADIUS(미터)를 km 로 변환
const DEFAULT_RADIUS_KM = Math.round(SEARCH_RADIUS / 1000);

// 데이터를 한 번에 "싹 다" 수집할 때 쓰는 최대 반경 (km) = 반경 옵션 중 가장 큰 값
const COLLECT_RADIUS_KM = Math.max.apply(null, RADIUS_OPTIONS);

// 거리대별 격자 설정 (중심은 촘촘, 외곽은 듬성 — "동심원" 방식)
//  음식점이 빽빽한 중심부일수록 격자를 잘게 쪼개 20개 제한을 피합니다.
//  - upToKm : 이 거리(km)까지 담당
//  - stepKm : 검색 지점 사이 간격(km). 작을수록 촘촘(=음식점↑, 호출↑)
//  - radiusM: 각 지점의 검색 반경(m). 지점 간격보다 약간 크게(겹치게)
const SEARCH_RINGS = [
  { upToKm: 2.5, stepKm: 0.15, radiusM: 200 },  // 와이키키 초핵심 (극한 촘촘 - 한 칸 150m)
  { upToKm: 6,   stepKm: 0.3,  radiusM: 350 },  // 중심권
  { upToKm: 13,  stepKm: 0.5,  radiusM: 600 },  // 중간권
  { upToKm: 20,  stepKm: 0.9,  radiusM: 1000 }  // 외곽
];

// 한 번에 동시에 보내는 검색 요청 수
const FETCH_BATCH_SIZE = 40;
// 배치와 배치 사이 쉬는 시간(ms) — 분당 한도(600/분)를 안 넘기게 보호
const BATCH_DELAY_MS = 3000;

// 사진 표시 여부 — Places API(New)가 꺼져 있으면 사진을 못 불러오므로 false.
// 나중에 사진을 보려면 Places API(New)를 켜고 이 값을 true 로 바꾸세요.
const SHOW_PHOTOS = false;

// 1km 가 위도/경도 몇 도(degree)인지 환산값 (하와이 위도 약 21.3° 기준 근사)
const KM_PER_DEG_LAT = 0.00899;
const KM_PER_DEG_LNG = 0.00966;

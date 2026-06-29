/* =========================================================================
 * i18n.js  —  한국어/영어 전환(다국어 처리)
 * =========================================================================
 * - translations: 화면에 보이는 모든 문구를 한/영으로 모아둔 사전(辞典)
 * - t('키'): 현재 언어에 맞는 문구를 꺼내는 함수
 * - setLanguage('ko'|'en'): 언어를 바꾸고 화면 전체를 다시 그리는 함수
 * ========================================================================= */

const translations = {
  ko: {
    appTitle: 'MMM 하와이 주변 음식점',
    saveData: '💾 데이터 저장',
    searchPlaceholder: '음식점 이름 검색...',
    filterTitle: '필터',
    searchRange: '검색 범위',
    categoryTitle: '카테고리',
    sortTitle: '정렬',
    sortByDistance: '거리순',
    sortByRating: '평점순',
    openNow: '영업중만 보기',
    priceFilter: '가격대',
    legend: '범례',
    directions: '길찾기',
    website: '웹사이트',
    favorite: '즐겨찾기',
    fromHilton: '힐튼에서',
    fromYou: '내 위치에서',
    open: '영업중',
    closed: '영업 종료',
    baseLocation: '기준: 힐튼 하와이안 빌리지',
    radius: '반경',
    restaurants: '개 음식점',
    loading: '음식점을 불러오는 중...',
    noResults: '이 지역에서 음식점을 찾을 수 없습니다.',
    selectAll: '전체 선택',
    deselectAll: '전체 해제',
    reviews: '리뷰',
    // 카테고리 이름 (constants.js 의 CATEGORIES 와 동일하게 유지)
    categories: {
      korean: '한식',
      japanese: '일식',
      chinese: '중식',
      steak_casual: '스테이크 & 캐주얼 다이닝',
      seafood_local: '해산물 & 로컬 요리',
      bar_pub: '술집 & 바',
      cafe_dessert: '카페 & 디저트',
      fastfood_burger: '패스트푸드 & 버거',
      italian_pizza: '이탈리안 & 피자',
      mexican_taco: '멕시칸 & 타코',
      thai_vietnamese: '태국 & 베트남',
      brunch_vegan: '브런치 & 비건',
      hawaiian: '하와이안 전통',
      buffet_seafoodboil: '뷔페 & 씨푸드 보일',
      other: '기타'
    }
  },
  en: {
    appTitle: 'MMM Hawaii Food Map',
    saveData: '💾 Save Data',
    searchPlaceholder: 'Search restaurants...',
    filterTitle: 'Filters',
    searchRange: 'Search Range',
    categoryTitle: 'Categories',
    sortTitle: 'Sort',
    sortByDistance: 'By Distance',
    sortByRating: 'By Rating',
    openNow: 'Open Now Only',
    priceFilter: 'Price Range',
    legend: 'Legend',
    directions: 'Directions',
    website: 'Website',
    favorite: 'Favorite',
    fromHilton: 'from Hilton',
    fromYou: 'from You',
    open: 'Open',
    closed: 'Closed',
    baseLocation: 'Base: Hilton Hawaiian Village',
    radius: 'Radius',
    restaurants: 'restaurants',
    loading: 'Loading restaurants...',
    noResults: 'No restaurants found in this area.',
    selectAll: 'Select All',
    deselectAll: 'Deselect All',
    reviews: 'reviews',
    categories: {
      korean: 'Korean',
      japanese: 'Japanese',
      chinese: 'Chinese',
      steak_casual: 'Steak & Casual Dining',
      seafood_local: 'Seafood & Hawaiian Local',
      bar_pub: 'Bars & Pubs',
      cafe_dessert: 'Café & Dessert',
      fastfood_burger: 'Fast Food & Burgers',
      italian_pizza: 'Italian & Pizza',
      mexican_taco: 'Mexican & Tacos',
      thai_vietnamese: 'Thai & Vietnamese',
      brunch_vegan: 'Brunch & Vegan/Healthy',
      hawaiian: 'Hawaiian Traditional',
      buffet_seafoodboil: 'Buffet & Seafood Boil',
      other: 'Other'
    }
  }
};

// 현재 언어 (기본값은 config.js 의 DEFAULT_LANGUAGE, 없으면 'ko')
let currentLang =
  (typeof CONFIG !== 'undefined' && CONFIG.DEFAULT_LANGUAGE)
    ? CONFIG.DEFAULT_LANGUAGE
    : 'ko';

/**
 * 점(.) 표기법으로 중첩된 문구를 꺼냅니다.
 * 예) t('categories.korean') → '한식'
 * @param {string} key - 사전의 키 (점으로 구분된 경로 가능)
 * @returns {string} 현재 언어의 문구 (없으면 키 자체를 반환)
 */
function t(key) {
  const result = key
    .split('.')
    .reduce((obj, k) => (obj ? obj[k] : undefined), translations[currentLang]);
  return result !== undefined ? result : key;
}

/**
 * 언어를 바꾸고, 저장하고, 화면 전체를 다시 그립니다.
 * @param {string} lang - 'ko' 또는 'en'
 */
function setLanguage(lang) {
  currentLang = lang;
  localStorage.setItem('mmm_language', lang);
  document.documentElement.lang = lang; // <html lang="..."> 갱신
  updateAllTextContent();
}

/**
 * data-i18n / data-i18n-placeholder 속성이 붙은 모든 요소의
 * 텍스트를 현재 언어에 맞게 갱신합니다.
 *  - <span data-i18n="filterTitle"></span>  → 텍스트를 t('filterTitle') 로
 *  - <input data-i18n-placeholder="searchPlaceholder"> → placeholder 갱신
 */
function updateAllTextContent() {
  // 1) 일반 텍스트 요소
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    el.textContent = t(el.getAttribute('data-i18n'));
  });

  // 2) 입력창 placeholder
  document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    el.setAttribute('placeholder', t(el.getAttribute('data-i18n-placeholder')));
  });

  // 3) 언어 전환 버튼의 라벨 (한국어일 때 'EN', 영어일 때 '한')
  const langBtn = document.getElementById('lang-toggle');
  if (langBtn) langBtn.textContent = currentLang === 'ko' ? 'EN' : '한';
}

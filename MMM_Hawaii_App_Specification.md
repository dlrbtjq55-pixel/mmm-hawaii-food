# MMM 하와이 주변 음식점 — 완전 기획 문서 (App Specification)

> **문서 목적:** 이 문서는 다른 AI 또는 개발자가 읽고 바로 코드를 작성할 수 있도록, 앱의 모든 기능, 디자인, 기술 스택, 데이터 구조, API 연동 방법을 **빠짐없이** 기술한 완전한 기획서입니다.

> **최종 업데이트:** 2026-06-29

---

## 1. 프로젝트 개요

### 1.1 앱 이름
**MMM 하와이 주변 음식점** (영문: MMM Hawaii Food Map)

### 1.2 앱 설명
힐튼 하와이안 빌리지 와이키키 비치 리조트를 기준점으로, 반경 10km 이내의 음식점을 Google Maps 위에 **카테고리별 색상 핀**으로 표시하는 인터랙티브 웹 지도 앱. 각 핀을 클릭하면 음식점의 세부 정보(이름, 주소, 카테고리, 평점, 가격대, 영업시간, 거리, 사진, 메뉴, 길찾기 링크 등)가 팝업으로 표시된다.

### 1.3 기준 좌표
| 항목 | 값 |
|------|-----|
| 기준 위치 | Hilton Hawaiian Village Waikiki Beach Resort |
| 위도 (Latitude) | `21.2819` |
| 경도 (Longitude) | `-157.8394` |
| 검색 반경 | **10km (10,000m)** |

### 1.4 대상 사용자
- 하와이 와이키키 여행객 (한국인 중심, 영어 사용자 포함)
- 링크를 공유받은 특정 인원만 접근

---

## 2. 기술 스택

### 2.1 프론트엔드
| 기술 | 용도 | 비고 |
|------|------|------|
| **HTML5** | 페이지 구조 | Semantic HTML |
| **CSS3 (Vanilla)** | 스타일링 | DESIGN.md 디자인 시스템 적용 |
| **JavaScript (ES6+)** | 로직 | 프레임워크 없이 Vanilla JS |
| **Google Maps JavaScript API** | 지도 렌더링 | v3 (weekly 채널) |
| **Google Places API (New)** | 음식점 데이터 | Nearby Search, Place Details |
| **MarkerClusterer** | 핀 클러스터링 | @googlemaps/markerclusterer 라이브러리 |

### 2.2 호스팅
| 항목 | 설명 |
|------|------|
| 호스팅 방식 | 정적 웹앱 (Static Site) |
| 추천 플랫폼 | **GitHub Pages** 또는 **Netlify** (무료) |
| API 키 보호 | Google Cloud Console에서 **HTTP Referrer 제한** 설정 |

### 2.3 외부 라이브러리 (CDN)
```html
<!-- Google Maps JavaScript API (Places 라이브러리 포함) -->
<script src="https://maps.googleapis.com/maps/api/js?key=YOUR_API_KEY&libraries=places&language=ko&callback=initMap" async defer></script>

<!-- MarkerClusterer (핀 클러스터링) -->
<script src="https://unpkg.com/@googlemaps/markerclusterer/dist/index.min.js"></script>

<!-- Google Fonts (DESIGN.md 폰트 대체) -->
<!-- Reckless Neue 대체 → DM Serif Display -->
<!-- Saans 대체 → Inter -->
<link href="https://fonts.googleapis.com/css2?family=DM+Serif+Display&family=Inter:wght@400;500&display=swap" rel="stylesheet">
```

### 2.4 파일 구조
```
MMM_Map/
├── DESIGN.md                          # 디자인 시스템 (이미 존재)
├── MMM_Hawaii_App_Specification.md    # 이 기획 문서
├── index.html                         # 메인 HTML
├── css/
│   └── style.css                      # 전체 스타일 (DESIGN.md 기반)
├── js/
│   ├── app.js                         # 앱 초기화 및 메인 로직
│   ├── map.js                         # Google Maps 관련 로직
│   ├── places.js                      # Google Places API 연동
│   ├── filters.js                     # 필터링/정렬 로직
│   ├── favorites.js                   # 즐겨찾기 기능 (localStorage)
│   ├── i18n.js                        # 한/영 전환 다국어 처리
│   └── constants.js                   # 상수 (카테고리, 색상, 좌표 등)
├── assets/
│   └── icons/                         # 카테고리별 커스텀 핀 아이콘 (SVG)
└── data/
    └── category-mapping.json          # Places API 타입 → 앱 카테고리 매핑
```

---

## 3. 음식점 카테고리 시스템

### 3.1 카테고리 정의 (14개)

| # | 카테고리 ID | 한국어 이름 | 영어 이름 | 핀 색상 (HEX) | 핀 색상 이름 | 이모지 |
|---|------------|------------|-----------|---------------|-------------|--------|
| 1 | `korean` | 한식 | Korean | `#E74C3C` | 레드 | 🇰🇷 |
| 2 | `japanese` | 일식 | Japanese | `#E67E22` | 오렌지 | 🍣 |
| 3 | `chinese` | 중식 | Chinese | `#F1C40F` | 옐로우 | 🥢 |
| 4 | `steak_casual` | 스테이크 & 캐주얼 다이닝 | Steak & Casual Dining | `#8B4513` | 브라운 | 🥩 |
| 5 | `seafood_local` | 해산물 & 로컬 요리 | Seafood & Hawaiian Local | `#1ABC9C` | 틸 | 🦐 |
| 6 | `bar_pub` | 술집 & 바 | Bars & Pubs | `#9B59B6` | 퍼플 | 🍺 |
| 7 | `cafe_dessert` | 카페 & 디저트 | Café & Dessert | `#FF69B4` | 핫핑크 | ☕ |
| 8 | `fastfood_burger` | 패스트푸드 & 버거 | Fast Food & Burgers | `#FF6347` | 토마토 | 🍔 |
| 9 | `italian_pizza` | 이탈리안 & 피자 | Italian & Pizza | `#2ECC71` | 그린 | 🍕 |
| 10 | `mexican_taco` | 멕시칸 & 타코 | Mexican & Tacos | `#E91E63` | 로즈 | 🌮 |
| 11 | `thai_vietnamese` | 태국 & 베트남 (아시안 퓨전) | Thai & Vietnamese | `#00BCD4` | 시안 | 🍜 |
| 12 | `brunch_vegan` | 브런치 & 비건 | Brunch & Vegan/Healthy | `#8BC34A` | 라이트그린 | 🥗 |
| 13 | `hawaiian` | 하와이안 전통 | Hawaiian Traditional | `#FF9800` | 앰버 | 🌺 |
| 14 | `buffet_seafoodboil` | 뷔페 & 씨푸드 보틀 | Buffet & Seafood Boil | `#3F51B5` | 인디고 | 🦞 |

### 3.2 Google Places API 타입 → 카테고리 매핑 로직

Google Places API는 `types` 배열을 반환합니다. 이를 앱의 14개 카테고리로 매핑해야 합니다.

#### 매핑 우선순위 전략:
1. **음식점 이름 기반 키워드 매칭** (가장 정확)
2. **cuisine type** (Places API New의 `primaryType` 필드)
3. **types 배열 매칭**
4. **매칭 실패 시 → 기본 카테고리 없이 "기타(Other)"로 분류**

#### 이름 기반 키워드 매핑 테이블:

```javascript
// constants.js에 정의
const CATEGORY_KEYWORDS = {
  korean: ['korean', 'bibimbap', 'bulgogi', 'kimchi', 'k-bbq', 'kbbq', '한식', '한국'],
  japanese: ['japanese', 'sushi', 'ramen', 'izakaya', 'tempura', 'udon', 'sashimi', 'teriyaki', 'tonkatsu', '일식'],
  chinese: ['chinese', 'dim sum', 'wonton', 'peking', 'szechuan', 'cantonese', 'noodle house', '중식', '중국'],
  steak_casual: ['steak', 'steakhouse', 'grill', 'prime rib', 'chops', 'casual dining', 'american grill'],
  seafood_local: ['seafood', 'fish', 'crab', 'lobster', 'shrimp', 'oyster', 'clam', 'ocean', 'local'],
  bar_pub: ['bar', 'pub', 'brewery', 'cocktail', 'lounge', 'tavern', 'nightclub', 'wine bar', 'sports bar'],
  cafe_dessert: ['cafe', 'café', 'coffee', 'bakery', 'dessert', 'pastry', 'gelato', 'ice cream', 'tea', 'boba', 'shave ice', 'açaí'],
  fastfood_burger: ['mcdonald', 'burger', 'wendy', 'subway', 'kfc', 'jack in the box', 'fast food', 'drive-thru', 'five guys', "arby's"],
  italian_pizza: ['italian', 'pizza', 'pasta', 'trattoria', 'ristorante', 'pizzeria', 'calzone'],
  mexican_taco: ['mexican', 'taco', 'burrito', 'enchilada', 'quesadilla', 'cantina', 'taqueria', 'salsa'],
  thai_vietnamese: ['thai', 'vietnamese', 'pho', 'pad thai', 'banh mi', 'asian fusion', 'curry', 'lemongrass', 'spring roll'],
  brunch_vegan: ['brunch', 'vegan', 'vegetarian', 'organic', 'health', 'salad', 'smoothie', 'acai', 'farm-to-table', 'gluten-free'],
  hawaiian: ['hawaiian', 'poke', 'loco moco', 'luau', 'plate lunch', 'spam musubi', 'kalua', 'poi', 'manapua', 'aloha', 'island'],
  buffet_seafoodboil: ['buffet', 'all you can eat', 'seafood boil', 'crab boil', 'crawfish', 'hot pot', 'shabu']
};
```

---

## 4. Google Maps & Places API 연동 상세

### 4.1 API 활성화 필요 목록
Google Cloud Console에서 다음 API들을 활성화해야 합니다:
1. **Maps JavaScript API** — 지도 표시
2. **Places API (New)** — 음식점 검색 및 상세 정보
3. **Geocoding API** — (선택) 주소 변환
4. **Directions API** — (선택) 길찾기

### 4.2 API 키 보안 설정
```
Google Cloud Console → 사용자 인증 정보 → API 키 → 키 제한사항:
  - 애플리케이션 제한사항: HTTP 리퍼러
  - 웹사이트 제한사항: 
    - https://your-username.github.io/MMM_Map/*
    - http://localhost:*  (개발용)
  - API 제한사항: 위 4개 API만 허용
```

### 4.3 Nearby Search 요청 (Places API New)

```javascript
// places.js — 음식점 검색 함수
async function searchRestaurants() {
  const center = { lat: 21.2819, lng: -157.8394 }; // 힐튼 하와이안 빌리지
  const radius = 10000; // 10km in meters

  // Places API (New) — Nearby Search 사용
  // https://developers.google.com/maps/documentation/places/web-service/nearby-search
  
  const request = {
    // 검색 필드 (비용 최적화를 위해 필요한 필드만 요청)
    fields: [
      'places.id',                    // Place ID (상세 정보 요청에 사용)
      'places.displayName',           // 음식점 이름
      'places.formattedAddress',      // 주소
      'places.location',              // 위도/경도
      'places.types',                 // 장소 타입
      'places.primaryType',           // 주요 타입
      'places.rating',                // 평점 (1~5)
      'places.userRatingCount',       // 리뷰 수
      'places.priceLevel',            // 가격대 (PRICE_LEVEL_FREE ~ PRICE_LEVEL_VERY_EXPENSIVE)
      'places.currentOpeningHours',   // 영업시간
      'places.photos',                // 사진 참조
      'places.websiteUri',            // 웹사이트
      'places.googleMapsUri',         // Google Maps 링크
      'places.regularOpeningHours',   // 정규 영업시간
      'places.editorialSummary'       // 편집 요약 (메뉴/설명 대용)
    ],
    // 검색 조건
    includedTypes: ['restaurant', 'cafe', 'bar', 'bakery', 'meal_delivery', 'meal_takeaway'],
    maxResultCount: 20,  // 한 번 요청에 최대 20개 (페이지네이션으로 더 가져옴)
    locationRestriction: {
      circle: {
        center: { latitude: 21.2819, longitude: -157.8394 },
        radius: 10000.0  // 10km
      }
    },
    languageCode: 'ko'  // 한국어 결과 우선 (영어 전환 시 'en')
  };

  // Fetch API로 직접 호출 (프론트엔드)
  const response = await fetch(
    'https://places.googleapis.com/v1/places:searchNearby',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': API_KEY,
        'X-Goog-FieldMask': request.fields.join(',')
      },
      body: JSON.stringify({
        includedTypes: request.includedTypes,
        maxResultCount: request.maxResultCount,
        locationRestriction: request.locationRestriction,
        languageCode: request.languageCode
      })
    }
  );
  
  const data = await response.json();
  return data.places || [];
}
```

> **[!IMPORTANT] 페이지네이션 처리**
> Nearby Search (New)는 `maxResultCount`를 20으로 제한합니다. 
> 더 많은 결과를 얻으려면:
> 1. **Text Search API**를 카테고리별로 호출 (예: "korean restaurant near Waikiki")
> 2. 또는 반경을 나누어 여러 번 검색 (예: 0-3km, 3-6km, 6-10km)
> 3. 응답의 `nextPageToken`이 있으면 추가 페이지 요청

### 4.4 Place Details 요청 (핀 클릭 시)

```javascript
// places.js — 상세 정보 가져오기
async function getPlaceDetails(placeId) {
  const fieldMask = [
    'displayName',
    'formattedAddress',
    'location',
    'types',
    'primaryType',
    'rating',
    'userRatingCount',
    'priceLevel',
    'currentOpeningHours',
    'regularOpeningHours',
    'photos',
    'websiteUri',
    'googleMapsUri',
    'editorialSummary',
    'reviews'          // 리뷰 (선택)
  ].join(',');

  const response = await fetch(
    `https://places.googleapis.com/v1/places/${placeId}`,
    {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': API_KEY,
        'X-Goog-FieldMask': fieldMask
      }
    }
  );

  return await response.json();
}
```

### 4.5 사진 URL 생성

```javascript
// Places API (New) 사진 URL 형식
function getPhotoUrl(photoReference, maxWidth = 400) {
  // photoReference는 places.photos[0].name 형태: "places/PLACE_ID/photos/PHOTO_REF"
  return `https://places.googleapis.com/v1/${photoReference}/media?maxWidthPx=${maxWidth}&key=${API_KEY}`;
}
```

### 4.6 비용 최적화 전략

| API 호출 | 단가 (1000건당) | 절약 전략 |
|----------|----------------|-----------|
| Nearby Search | $32 (Basic), $35 (Advanced) | 앱 시작 시 1회만 호출, 결과 메모리 캐싱 |
| Place Details | $17 (Basic) ~ $25 (Advanced) | 핀 클릭 시에만 호출, 이미 로드된 정보는 캐시 사용 |
| Place Photo | $7 | 썸네일 1장만 초기 로드, 나머지는 상세 보기 시 |

> **[!WARNING] 월 무료 크레딧: $200**
> - 무료 범위 내에서 약 5,700회의 Nearby Search 또는 약 8,000회의 Place Details 호출 가능
> - **초과 방지**: 결과를 `sessionStorage`에 캐싱하여 같은 세션 내 중복 API 호출 방지

---

## 5. 데이터 모델

### 5.1 음식점 데이터 구조 (Restaurant Object)

```javascript
/**
 * 앱 내부에서 사용하는 음식점 데이터 구조
 * Google Places API 응답을 이 형식으로 변환하여 사용
 */
const restaurantSchema = {
  // === 기본 정보 ===
  placeId: "ChIJ...",                           // Google Place ID (고유 식별자)
  name: "Marukame Udon",                         // 음식점 이름 (displayName.text)
  nameKo: "마루카메 우동",                         // 한국어 이름 (있으면)
  address: "2310 Kuhio Ave, Honolulu, HI 96815", // 주소
  
  // === 위치 ===
  lat: 21.2780,                                  // 위도
  lng: -157.8265,                                // 경도
  distanceFromHilton: 1.2,                       // 힐튼에서의 거리 (km, 계산값)
  distanceFromUser: null,                        // 사용자 현재 위치에서의 거리 (km, GPS 기반)
  
  // === 카테고리 ===
  category: "japanese",                          // 앱 카테고리 ID (3.1 테이블 참조)
  categoryNameKo: "일식",                        // 카테고리 한국어 이름
  categoryNameEn: "Japanese",                    // 카테고리 영어 이름
  pinColor: "#E67E22",                           // 핀 색상
  emoji: "🍣",                                   // 카테고리 이모지
  
  // === 평가 ===
  rating: 4.5,                                   // Google 평점 (1.0~5.0)
  userRatingCount: 12847,                        // 리뷰 수
  priceLevel: "PRICE_LEVEL_MODERATE",            // 가격대 (원시값)
  priceLevelDisplay: "$$",                       // 가격대 표시용
  
  // === 영업 정보 ===
  isOpenNow: true,                               // 현재 영업중 여부
  openingHours: [                                // 영업시간 배열
    { day: "Monday", open: "10:00", close: "22:00" },
    // ...
  ],
  
  // === 미디어 ===
  photoUrl: "https://places.googleapis.com/...", // 대표 사진 URL
  photos: [],                                    // 추가 사진 URL 배열
  
  // === 링크 ===
  googleMapsUrl: "https://maps.google.com/?cid=...", // Google Maps 바로가기
  websiteUrl: "https://www.example.com",              // 공식 웹사이트
  
  // === 설명 ===
  editorialSummary: "Popular udon noodle shop...",    // 편집 요약
  
  // === 앱 내부 상태 ===
  isFavorite: false,                             // 즐겨찾기 여부 (localStorage)
  isLoaded: false                                // 상세 정보 로드 여부
};
```

### 5.2 가격대 매핑

```javascript
const PRICE_LEVEL_MAP = {
  'PRICE_LEVEL_FREE': { display: '무료', symbol: '-', en: 'Free' },
  'PRICE_LEVEL_INEXPENSIVE': { display: '저렴', symbol: '$', en: 'Inexpensive' },
  'PRICE_LEVEL_MODERATE': { display: '보통', symbol: '$$', en: 'Moderate' },
  'PRICE_LEVEL_EXPENSIVE': { display: '비싼', symbol: '$$$', en: 'Expensive' },
  'PRICE_LEVEL_VERY_EXPENSIVE': { display: '매우 비싼', symbol: '$$$$', en: 'Very Expensive' }
};
```

### 5.3 거리 계산 함수 (Haversine Formula)

```javascript
/**
 * 두 좌표 간 직선 거리 계산 (km)
 * @param {number} lat1 - 기준점 위도
 * @param {number} lng1 - 기준점 경도
 * @param {number} lat2 - 대상점 위도
 * @param {number} lng2 - 대상점 경도
 * @returns {number} 거리 (km, 소수점 1자리)
 */
function calculateDistance(lat1, lng1, lat2, lng2) {
  const R = 6371; // 지구 반지름 (km)
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10; // 소수점 1자리
}
```

---

## 6. UI/UX 설계

### 6.1 디자인 시스템

> **DESIGN.md 파일을 100% 참조**하여 스타일을 적용합니다.
> DESIGN.md는 같은 폴더에 위치합니다.

#### 핵심 디자인 토큰 요약:
| 요소 | 값 | 설명 |
|------|-----|------|
| 배경색 | `#f8f3eb` (Cream) | 페이지 전체 배경 |
| 카드 배경 | `#ffffff` (White) | 팝업, 사이드바, 필터 패널 |
| 텍스트 색 | `#080331` (Deep Ink) | 모든 텍스트 |
| 주요 액센트 | `#4865ff` (Primary Indigo) | CTA 버튼, 활성 상태 |
| 헤딩 폰트 | DM Serif Display (Reckless Neue 대체) | 제목, 앱 이름 |
| 본문 폰트 | Inter (Saans 대체) | 본문, UI 요소 |
| 카드 모서리 | `16px` | 카드, 팝업 border-radius |
| 버튼 모서리 | `1600px` (Full pill) | 모든 버튼 |
| 그림자 | `rgba(75,68,57,0.1)` 기반 | 따뜻한 톤 그림자 |

### 6.2 페이지 레이아웃

#### 모바일 (< 768px) — 기본 뷰
```
┌─────────────────────────────┐
│  🌺 MMM 하와이 주변 음식점    │  ← 상단 헤더 (앱 이름 + 언어 전환 버튼)
├─────────────────────────────┤
│ [🔍 검색...] [필터 ▼]       │  ← 검색바 + 필터 토글
├─────────────────────────────┤
│                             │
│                             │
│      Google Maps 지도        │  ← 지도 영역 (화면 70% 높이)
│     (색상별 핀 표시)          │
│                             │
│                             │
├─────────────────────────────┤
│ 📍 범례: 🇰🇷한식 🍣일식 ...  │  ← 하단 범례 (가로 스크롤)
└─────────────────────────────┘

[핀 클릭 시 → 하단에서 올라오는 Sheet]
┌─────────────────────────────┐
│ ─── (드래그 핸들)            │
│ 📸 [음식점 사진]             │
│ 🍣 Marukame Udon            │  ← 이름 + 카테고리 이모지
│ ⭐ 4.5 (12,847) · $$ · 일식  │  ← 평점, 리뷰수, 가격대, 카테고리
│ 📍 1.2km from Hilton        │  ← 힐튼 거리
│ 📍 0.8km from You           │  ← 내 위치 거리 (GPS 켜진 경우)
│ 🕐 영업중 · 10:00-22:00     │  ← 영업 상태
│ 📋 편집 요약/메뉴 정보        │
│                             │
│ [🗺️ 길찾기] [🌐 웹사이트] [⭐ 즐겨찾기] │  ← 액션 버튼
└─────────────────────────────┘
```

#### 데스크톱 (>= 768px)
```
┌──────────────────────────────────────────────────────────────┐
│  🌺 MMM 하와이 주변 음식점            [🌐 한/EN] │  ← 헤더
├────────────────────┬─────────────────────────────────────────┤
│ [🔍 검색...]       │                                         │
│ ── 필터 ──         │                                         │
│ ☑ 한식 🇰🇷         │                                         │
│ ☑ 일식 🍣          │          Google Maps 지도                │
│ ☑ 중식 🥢          │         (색상별 핀 + 클러스터링)           │
│ ...               │                                         │
│ ── 정렬 ──         │                                         │
│ ○ 거리순           │                                         │
│ ○ 평점순           │                                         │
│ ── 가격대 ──       │                                         │
│ ☑ $ ☑ $$ ☑ $$$    │                                         │
│ ── 범례 ──         │                                         │
│ 🇰🇷 한식 (#E74C3C) │        [핀 클릭 시 InfoWindow 팝업]      │
│ 🍣 일식 (#E67E22) │                                         │
│ ...               │                                         │
├────────────────────┴─────────────────────────────────────────┤
│ 📍 기준: 힐튼 하와이안 빌리지 · 반경 10km · XX개 음식점         │  ← 하단 상태바
└──────────────────────────────────────────────────────────────┘
```

### 6.3 커스텀 핀 마커 디자인

각 카테고리별로 색상이 다른 SVG 핀을 사용합니다.

```javascript
/**
 * 카테고리별 커스텀 마커 아이콘 생성
 * SVG를 동적으로 생성하여 Data URI로 반환
 */
function createCategoryMarkerIcon(color, emoji) {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="40" height="50" viewBox="0 0 40 50">
      <!-- 핀 몸체 (물방울 형태) -->
      <path d="M20 0 C8.95 0 0 8.95 0 20 C0 35 20 50 20 50 C20 50 40 35 40 20 C40 8.95 31.05 0 20 0Z"
            fill="${color}" stroke="#ffffff" stroke-width="2"/>
      <!-- 내부 원 (이모지 배경) -->
      <circle cx="20" cy="18" r="12" fill="#ffffff" opacity="0.9"/>
      <!-- 이모지 텍스트 -->
      <text x="20" y="23" text-anchor="middle" font-size="14">${emoji}</text>
    </svg>
  `;
  return 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg);
}
```

### 6.4 InfoWindow (팝업) HTML 구조

```html
<!-- 핀 클릭 시 표시되는 InfoWindow 내부 HTML -->
<div class="info-window" style="max-width: 320px; font-family: 'Inter', sans-serif;">
  <!-- 사진 영역 -->
  <div class="info-photo" style="width: 100%; height: 160px; border-radius: 12px 12px 0 0; overflow: hidden;">
    <img src="{photoUrl}" alt="{name}" style="width:100%; height:100%; object-fit:cover;">
  </div>
  
  <!-- 정보 영역 -->
  <div class="info-content" style="padding: 16px;">
    <!-- 제목 줄 -->
    <div class="info-header" style="display: flex; justify-content: space-between; align-items: center;">
      <h3 style="font-family: 'DM Serif Display'; font-size: 20px; color: #080331; margin: 0;">
        {emoji} {name}
      </h3>
      <button class="favorite-btn" onclick="toggleFavorite('{placeId}')" style="background: none; border: none; font-size: 24px; cursor: pointer;">
        {isFavorite ? '⭐' : '☆'}
      </button>
    </div>
    
    <!-- 메타 정보 줄 -->
    <div class="info-meta" style="display: flex; gap: 8px; margin: 8px 0; font-size: 14px; color: #333;">
      <span>⭐ {rating}</span>
      <span>({userRatingCount})</span>
      <span>·</span>
      <span>{priceLevelDisplay}</span>
      <span>·</span>
      <span style="color: {pinColor}; font-weight: 500;">{categoryName}</span>
    </div>
    
    <!-- 거리 정보 -->
    <div class="info-distance" style="font-size: 13px; color: #666; margin: 4px 0;">
      📍 힐튼에서 {distanceFromHilton}km
      {distanceFromUser ? ` · 내 위치에서 ${distanceFromUser}km` : ''}
    </div>
    
    <!-- 영업 상태 -->
    <div class="info-hours" style="font-size: 13px; margin: 4px 0;">
      <span style="color: {isOpenNow ? '#328a3b' : '#E74C3C'}; font-weight: 500;">
        {isOpenNow ? '🟢 영업중' : '🔴 영업 종료'}
      </span>
      <span style="color: #666;"> · {todayHours}</span>
    </div>
    
    <!-- 주소 -->
    <div class="info-address" style="font-size: 13px; color: #666; margin: 4px 0;">
      📍 {address}
    </div>
    
    <!-- 설명/메뉴 -->
    <div class="info-summary" style="font-size: 13px; color: #444; margin: 8px 0; line-height: 1.5;">
      {editorialSummary}
    </div>
    
    <!-- 액션 버튼 -->
    <div class="info-actions" style="display: flex; gap: 8px; margin-top: 12px;">
      <a href="{googleMapsUrl}" target="_blank" 
         style="flex: 1; text-align: center; padding: 10px; background: #4865ff; color: #fff; border-radius: 1600px; text-decoration: none; font-weight: 500; font-size: 14px;">
        🗺️ 길찾기
      </a>
      <a href="{websiteUrl}" target="_blank" 
         style="flex: 1; text-align: center; padding: 10px; background: #fff; color: #080331; border: 1px solid #a2baff; border-radius: 1600px; text-decoration: none; font-weight: 500; font-size: 14px;">
        🌐 웹사이트
      </a>
    </div>
  </div>
</div>
```

---

## 7. 기능 상세 명세

### 7.1 카테고리별 필터링

```javascript
// filters.js

/**
 * 필터 상태 관리 객체
 */
const filterState = {
  categories: {
    korean: true,
    japanese: true,
    chinese: true,
    steak_casual: true,
    seafood_local: true,
    bar_pub: true,
    cafe_dessert: true,
    fastfood_burger: true,
    italian_pizza: true,
    mexican_taco: true,
    thai_vietnamese: true,
    brunch_vegan: true,
    hawaiian: true,
    buffet_seafoodboil: true
  },
  priceLevel: ['$', '$$', '$$$', '$$$$'],  // 선택된 가격대
  openNow: false,                           // 영업중만 보기
  sortBy: 'distance',                       // 정렬 기준: 'distance' | 'rating'
  searchQuery: ''                            // 검색어
};

/**
 * 필터 적용 → 마커 표시/숨김
 */
function applyFilters(restaurants, markers) {
  restaurants.forEach((restaurant, index) => {
    const marker = markers[index];
    let isVisible = true;

    // 1. 카테고리 필터
    if (!filterState.categories[restaurant.category]) {
      isVisible = false;
    }

    // 2. 가격대 필터
    if (!filterState.priceLevel.includes(restaurant.priceLevelDisplay)) {
      isVisible = false;
    }

    // 3. 영업중 필터
    if (filterState.openNow && !restaurant.isOpenNow) {
      isVisible = false;
    }

    // 4. 검색어 필터
    if (filterState.searchQuery) {
      const query = filterState.searchQuery.toLowerCase();
      const nameMatch = restaurant.name.toLowerCase().includes(query);
      const nameKoMatch = restaurant.nameKo && restaurant.nameKo.toLowerCase().includes(query);
      if (!nameMatch && !nameKoMatch) {
        isVisible = false;
      }
    }

    // 마커 표시/숨김
    marker.setVisible(isVisible);
  });
}
```

### 7.2 정렬 기능

```javascript
/**
 * 음식점 목록 정렬
 */
function sortRestaurants(restaurants, sortBy) {
  const sorted = [...restaurants];
  
  switch (sortBy) {
    case 'distance':
      // 힐튼에서의 거리 기준 오름차순
      sorted.sort((a, b) => a.distanceFromHilton - b.distanceFromHilton);
      break;
    case 'rating':
      // 평점 기준 내림차순 (같으면 리뷰 수 많은 순)
      sorted.sort((a, b) => {
        if (b.rating !== a.rating) return b.rating - a.rating;
        return b.userRatingCount - a.userRatingCount;
      });
      break;
  }
  
  return sorted;
}
```

### 7.3 즐겨찾기 기능 (localStorage)

```javascript
// favorites.js

/**
 * 즐겨찾기 목록 관리
 * localStorage에 placeId 배열로 저장
 */
const FAVORITES_KEY = 'mmm_hawaii_favorites';

function getFavorites() {
  const stored = localStorage.getItem(FAVORITES_KEY);
  return stored ? JSON.parse(stored) : [];
}

function toggleFavorite(placeId) {
  const favorites = getFavorites();
  const index = favorites.indexOf(placeId);
  
  if (index === -1) {
    favorites.push(placeId);    // 추가
  } else {
    favorites.splice(index, 1); // 제거
  }
  
  localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
  updateFavoriteUI(placeId);    // UI 업데이트
}

function isFavorite(placeId) {
  return getFavorites().includes(placeId);
}
```

### 7.4 한/영 전환 (i18n)

```javascript
// i18n.js

const translations = {
  ko: {
    appTitle: 'MMM 하와이 주변 음식점',
    searchPlaceholder: '음식점 이름 검색...',
    filterTitle: '필터',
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
    radius: '반경 10km',
    restaurants: '개 음식점',
    // 카테고리 이름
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
      buffet_seafoodboil: '뷔페 & 씨푸드 보틀'
    }
  },
  en: {
    appTitle: 'MMM Hawaii Food Map',
    searchPlaceholder: 'Search restaurants...',
    filterTitle: 'Filters',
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
    radius: 'Radius 10km',
    restaurants: 'restaurants',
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
      buffet_seafoodboil: 'Buffet & Seafood Boil'
    }
  }
};

let currentLang = 'ko'; // 기본 한국어

function setLanguage(lang) {
  currentLang = lang;
  localStorage.setItem('mmm_language', lang);
  updateAllTextContent(); // 모든 텍스트 요소 업데이트
}

function t(key) {
  // 점 표기법으로 중첩 키 접근: t('categories.korean') → '한식'
  return key.split('.').reduce((obj, k) => obj?.[k], translations[currentLang]) || key;
}
```

### 7.5 사용자 위치 기반 거리 계산 (GPS)

```javascript
// map.js

/**
 * 사용자의 현재 GPS 위치 가져오기
 * 위치 권한 허용 시 → 각 음식점까지의 거리도 함께 계산
 */
function getUserLocation() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('이 브라우저에서 GPS를 지원하지 않습니다.'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const userPos = {
          lat: position.coords.latitude,
          lng: position.coords.longitude
        };
        resolve(userPos);
      },
      (error) => {
        console.warn('GPS 위치를 가져올 수 없습니다:', error.message);
        resolve(null); // 에러 시 null 반환 (힐튼 거리만 표시)
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 300000 // 5분 캐시
      }
    );
  });
}

/**
 * 사용자 위치 마커 추가 (파란 점)
 */
function addUserLocationMarker(map, userPos) {
  if (!userPos) return null;
  
  return new google.maps.Marker({
    position: userPos,
    map: map,
    icon: {
      path: google.maps.SymbolPath.CIRCLE,
      scale: 8,
      fillColor: '#4865ff',   // Primary Indigo
      fillOpacity: 1,
      strokeColor: '#ffffff',
      strokeWeight: 3
    },
    title: '내 위치',
    zIndex: 999
  });
}
```

### 7.6 지도 클러스터링

```javascript
// map.js

/**
 * 마커 클러스터러 초기화
 * 줌 아웃 시 가까운 핀들을 자동으로 묶어서 표시
 */
function initClusterer(map, markers) {
  const clusterer = new markerClusterer.MarkerClusterer({
    map: map,
    markers: markers,
    renderer: {
      render: ({ count, position }) => {
        return new google.maps.Marker({
          position: position,
          label: {
            text: String(count),
            color: '#ffffff',
            fontFamily: 'Inter',
            fontWeight: '500',
            fontSize: '14px'
          },
          icon: {
            path: google.maps.SymbolPath.CIRCLE,
            scale: 22 + Math.min(count, 50) * 0.3,
            fillColor: '#4865ff',    // Primary Indigo
            fillOpacity: 0.85,
            strokeColor: '#ffffff',
            strokeWeight: 2
          },
          zIndex: 1000 + count
        });
      }
    }
  });
  
  return clusterer;
}
```

---

## 8. 앱 초기화 플로우

```javascript
// app.js — 전체 앱 초기화 순서

/**
 * Google Maps 콜백으로 호출되는 메인 함수
 * <script> 태그의 callback=initMap
 */
async function initMap() {
  // === STEP 1: 지도 초기화 ===
  const map = new google.maps.Map(document.getElementById('map'), {
    center: { lat: 21.2819, lng: -157.8394 }, // 힐튼 하와이안 빌리지
    zoom: 14,
    mapTypeControl: false,          // 지도 타입 버튼 숨김
    streetViewControl: false,       // 스트리트뷰 버튼 숨김
    fullscreenControl: true,        // 전체화면 버튼 표시
    zoomControl: true,              // 줌 버튼 표시
    styles: CUSTOM_MAP_STYLE        // 커스텀 지도 스타일 (DESIGN.md 톤에 맞춤)
  });

  // === STEP 2: 힐튼 마커 (기준점) ===
  const hiltonMarker = new google.maps.Marker({
    position: { lat: 21.2819, lng: -157.8394 },
    map: map,
    icon: {
      path: google.maps.SymbolPath.CIRCLE,
      scale: 12,
      fillColor: '#4865ff',
      fillOpacity: 1,
      strokeColor: '#ffffff',
      strokeWeight: 3
    },
    title: 'Hilton Hawaiian Village (기준점)',
    zIndex: 9999
  });

  // 힐튼 반경 10km 원 표시
  new google.maps.Circle({
    map: map,
    center: { lat: 21.2819, lng: -157.8394 },
    radius: 10000,
    fillColor: '#4865ff',
    fillOpacity: 0.05,
    strokeColor: '#4865ff',
    strokeOpacity: 0.2,
    strokeWeight: 1
  });

  // === STEP 3: 사용자 위치 가져오기 (병렬) ===
  const userPosPromise = getUserLocation();

  // === STEP 4: 음식점 검색 ===
  showLoadingIndicator(); // 로딩 스피너 표시
  
  let allRestaurants = [];
  
  // 카테고리별로 Text Search 호출하여 더 많은 결과 확보
  // 또는 Nearby Search 1회 + 페이지네이션
  const rawPlaces = await searchRestaurants();
  
  // === STEP 5: 데이터 변환 & 카테고리 매핑 ===
  allRestaurants = rawPlaces.map(place => {
    const restaurant = transformPlaceToRestaurant(place);
    restaurant.distanceFromHilton = calculateDistance(
      21.2819, -157.8394,
      restaurant.lat, restaurant.lng
    );
    return restaurant;
  });

  // 사용자 위치가 있으면 거리 계산
  const userPos = await userPosPromise;
  if (userPos) {
    allRestaurants.forEach(r => {
      r.distanceFromUser = calculateDistance(
        userPos.lat, userPos.lng, r.lat, r.lng
      );
    });
    addUserLocationMarker(map, userPos);
  }

  // === STEP 6: 마커 생성 ===
  const markers = allRestaurants.map(restaurant => {
    const marker = new google.maps.Marker({
      position: { lat: restaurant.lat, lng: restaurant.lng },
      map: map,
      icon: {
        url: createCategoryMarkerIcon(restaurant.pinColor, restaurant.emoji),
        scaledSize: new google.maps.Size(40, 50),
        anchor: new google.maps.Point(20, 50)
      },
      title: restaurant.name
    });

    // 클릭 이벤트 → InfoWindow
    marker.addListener('click', () => {
      showInfoWindow(map, marker, restaurant);
    });

    return marker;
  });

  // === STEP 7: 클러스터러 초기화 ===
  const clusterer = initClusterer(map, markers);

  // === STEP 8: 필터/검색 UI 이벤트 바인딩 ===
  initFilterUI(allRestaurants, markers, clusterer);
  initSearchUI(allRestaurants, markers);

  // === STEP 9: 범례 생성 ===
  createLegend(map);

  // === STEP 10: 다국어 초기화 ===
  const savedLang = localStorage.getItem('mmm_language') || 'ko';
  setLanguage(savedLang);

  hideLoadingIndicator(); // 로딩 스피너 숨김

  // === STEP 11: 상태바 업데이트 ===
  updateStatusBar(allRestaurants.length);
}
```

---

## 9. 커스텀 지도 스타일

DESIGN.md의 Warm Cream 톤에 맞춘 Google Maps 커스텀 스타일:

```javascript
// constants.js

const CUSTOM_MAP_STYLE = [
  // 전체 배경을 약간 따뜻하게
  { elementType: 'geometry', stylers: [{ color: '#f5f0e8' }] },
  // 물 색상 (바다)
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#c9d6e3' }] },
  { featureType: 'water', elementType: 'labels.text.fill', stylers: [{ color: '#8eabbe' }] },
  // 도로
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#ffffff' }] },
  { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#e0dbd3' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#f0e9de' }] },
  // 건물
  { featureType: 'poi', elementType: 'geometry', stylers: [{ color: '#ebe6dc' }] },
  // 라벨 텍스트
  { featureType: 'all', elementType: 'labels.text.fill', stylers: [{ color: '#080331' }] },
  { featureType: 'all', elementType: 'labels.text.stroke', stylers: [{ color: '#f8f3eb' }] },
  // 공원
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#d5e8d0' }] },
  // POI 아이콘 숨기기 (우리 핀만 표시)
  { featureType: 'poi', elementType: 'labels', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.business', stylers: [{ visibility: 'off' }] }
];
```

---

## 10. 반응형 CSS 구조

### 10.1 핵심 CSS 변수 (DESIGN.md 기반)

```css
/* style.css */

/* === DESIGN.md에서 가져온 디자인 토큰 === */
:root {
  /* 색상 */
  --color-primary-indigo: #4865ff;
  --color-deep-ink: #080331;
  --color-midnight-violet: #1b1463;
  --color-forest: #328a3b;
  --color-ember: #ff6d39;
  --color-blossom: #f098d7;
  --color-petal: #ffaefe;
  --color-meadow: #114e0b;
  --color-lavender-mist: #a2baff;
  --color-cream: #f8f3eb;
  --color-stone: #333333;
  --color-pure-white: #ffffff;
  --color-true-black: #000000;
  --color-info-blue: #dce4fb;

  /* 폰트 */
  --font-heading: 'DM Serif Display', serif;  /* Reckless Neue 대체 */
  --font-body: 'Inter', sans-serif;           /* Saans 대체 */

  /* 간격 */
  --spacing-8: 8px;
  --spacing-16: 16px;
  --spacing-24: 24px;
  --spacing-32: 32px;
  --spacing-40: 40px;
  --spacing-64: 64px;

  /* 모서리 */
  --radius-cards: 16px;
  --radius-buttons: 1600px;

  /* 그림자 (따뜻한 톤) */
  --shadow-sm: rgba(75, 68, 57, 0.05) 0px 4px 4px 0px, rgba(75, 68, 57, 0.08) 0px 32px 16px 0px;
  --shadow-md: rgba(99, 91, 79, 0.08) 0px 8px 16px 0px, rgba(99, 91, 79, 0.04) 0px 32px 32px 0px;
  --shadow-lg: rgba(75, 68, 57, 0.1) 0px 12px 24px 0px, rgba(75, 68, 57, 0.1) 0px 48px 48px 0px;
}

/* === 기본 리셋 === */
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: var(--font-body);
  background-color: var(--color-cream);
  color: var(--color-deep-ink);
  overflow: hidden; /* 지도가 전체 화면 */
}

/* === 레이아웃 === */
.app-container {
  display: flex;
  flex-direction: column;
  height: 100vh;
  height: 100dvh; /* 모바일 동적 뷰포트 */
}

/* === 반응형 === */
@media (min-width: 768px) {
  .app-container {
    flex-direction: row;
  }
  .sidebar { width: 320px; height: 100vh; }
  .map-container { flex: 1; }
}

@media (max-width: 767px) {
  .sidebar { 
    position: fixed; 
    bottom: 0; 
    left: 0; 
    right: 0;
    z-index: 100;
  }
  .map-container { height: 100%; }
}
```

---

## 11. 에러 처리

```javascript
// app.js

/**
 * API 에러 처리 전략
 */
const ERROR_MESSAGES = {
  ko: {
    API_KEY_INVALID: 'Google Maps API 키가 유효하지 않습니다. 관리자에게 문의하세요.',
    NETWORK_ERROR: '네트워크 연결을 확인해주세요.',
    NO_RESULTS: '이 지역에서 음식점을 찾을 수 없습니다.',
    QUOTA_EXCEEDED: 'API 요청 한도를 초과했습니다. 잠시 후 다시 시도해주세요.',
    GPS_DENIED: 'GPS 권한이 거부되었습니다. 힐튼 기준 거리만 표시됩니다.'
  },
  en: {
    API_KEY_INVALID: 'Invalid Google Maps API key. Please contact the administrator.',
    NETWORK_ERROR: 'Please check your network connection.',
    NO_RESULTS: 'No restaurants found in this area.',
    QUOTA_EXCEEDED: 'API request quota exceeded. Please try again later.',
    GPS_DENIED: 'GPS permission denied. Only distance from Hilton will be shown.'
  }
};

function showError(errorKey) {
  const msg = ERROR_MESSAGES[currentLang][errorKey];
  // 토스트 메시지로 표시
  const toast = document.createElement('div');
  toast.className = 'error-toast';
  toast.textContent = msg;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 5000);
}
```

---

## 12. 성능 최적화

| 최적화 항목 | 구현 방법 |
|------------|----------|
| **API 호출 캐싱** | `sessionStorage`에 검색 결과 저장. 같은 세션에서 재방문 시 API 재호출 방지 |
| **Lazy Loading 사진** | InfoWindow 열릴 때만 사진 로드 (초기에는 placeholder) |
| **마커 클러스터링** | 줌 아웃 시 핀을 자동 묶어 렌더링 부하 감소 |
| **Debounced 검색** | 검색 입력에 300ms 디바운스 적용 |
| **이미지 크기 제한** | 사진 `maxWidthPx=400`으로 제한하여 로딩 속도 향상 |
| **Virtual DOM 없음** | Vanilla JS로 직접 DOM 조작 — 최소 번들 크기 |

---

## 13. 보안 체크리스트

| 항목 | 구현 |
|------|------|
| API 키 보호 | HTTP Referrer 제한 (Google Cloud Console) |
| API 키 노출 방지 | `.gitignore`에 API 키 포함 파일 추가, 또는 `config.js`로 분리 |
| XSS 방지 | Google Places API 데이터를 HTML에 삽입 시 `textContent` 사용 (innerHTML 주의) |
| CORS | Google APIs는 CORS 지원. 별도 설정 불필요 |
| 사용자 데이터 | 즐겨찾기는 `localStorage`에만 저장 (서버 전송 없음) |
| 개인정보 | GPS 위치 정보는 로컬에서만 사용, 서버로 전송하지 않음 |

---

## 14. 배포 가이드

### 14.1 GitHub Pages 배포

```bash
# 1. GitHub 저장소 생성
git init
git add .
git commit -m "Initial commit - MMM Hawaii Food Map"
git remote add origin https://github.com/YOUR_USERNAME/MMM_Map.git
git push -u origin main

# 2. GitHub Settings → Pages → Source: Deploy from a branch → Branch: main → /root
# 3. 접속: https://YOUR_USERNAME.github.io/MMM_Map/
```

### 14.2 config.js 파일 (API 키 관리)

```javascript
// config.js — .gitignore에 추가할 것
const CONFIG = {
  GOOGLE_MAPS_API_KEY: 'YOUR_ACTUAL_API_KEY_HERE',
  BASE_LOCATION: { lat: 21.2819, lng: -157.8394 },
  SEARCH_RADIUS: 10000,
  DEFAULT_LANGUAGE: 'ko'
};
```

```gitignore
# .gitignore
config.js
```

> **[!CAUTION] API 키 관리**
> - `config.js`는 `.gitignore`에 포함하여 GitHub에 올리지 않습니다.
> - 대신 `config.example.js`를 만들어 형식만 공유합니다.
> - 배포 시에는 수동으로 `config.js`를 추가하거나, 환경변수로 대체합니다.

---

## 15. 테스트 체크리스트

### 15.1 기능 테스트
- [ ] 지도가 정상적으로 로드되는가
- [ ] 힐튼 기준점 마커가 표시되는가
- [ ] 반경 10km 원이 표시되는가
- [ ] 음식점 핀이 카테고리별 색상으로 표시되는가
- [ ] 핀 클릭 시 InfoWindow가 올바르게 표시되는가
- [ ] 카테고리 필터가 작동하는가 (ON/OFF)
- [ ] 가격대 필터가 작동하는가
- [ ] 영업중만 보기 필터가 작동하는가
- [ ] 검색 기능이 작동하는가
- [ ] 거리순/평점순 정렬이 작동하는가
- [ ] 즐겨찾기 추가/제거가 작동하는가
- [ ] 즐겨찾기가 새로고침 후에도 유지되는가
- [ ] 한/영 전환이 작동하는가
- [ ] 길찾기 버튼이 Google Maps로 연결되는가
- [ ] 웹사이트 링크가 새 탭에서 열리는가
- [ ] GPS 위치 기반 거리가 표시되는가
- [ ] 클러스터링이 줌 레벨에 따라 작동하는가

### 15.2 반응형 테스트
- [ ] 모바일 (375px) 레이아웃 정상
- [ ] 태블릿 (768px) 레이아웃 정상
- [ ] 데스크톱 (1200px+) 레이아웃 정상
- [ ] 가로/세로 회전 시 레이아웃 유지

### 15.3 브라우저 호환성
- [ ] Chrome (최신)
- [ ] Safari (iOS)
- [ ] Samsung Internet
- [ ] Firefox

---

## 16. 향후 확장 가능성 (V2)

> 현재 스펙에는 포함하지 않지만, 향후 추가 가능한 기능 목록:

| 기능 | 설명 |
|------|------|
| 리스트 뷰 전환 | 지도 옆에 카드형 음식점 목록 표시 |
| 사용자 리뷰 메모 | 방문한 음식점에 개인 메모 추가 |
| 코스 만들기 | 여러 음식점을 선택하여 하루 코스 생성 |
| 오프라인 지원 | Service Worker로 캐싱하여 오프라인에서도 사용 |
| QR 코드 공유 | 음식점 정보를 QR 코드로 공유 |
| 예산 계산기 | 선택한 음식점들의 예상 비용 합산 |

---

## 부록 A: Google Cloud 프로젝트 설정 가이드

1. https://console.cloud.google.com 접속
2. 새 프로젝트 생성: "MMM Hawaii Map"
3. API 및 서비스 → 라이브러리 → 다음 API 활성화:
   - Maps JavaScript API
   - Places API (New)
4. 사용자 인증 정보 → API 키 생성
5. API 키 제한 설정:
   - 애플리케이션 제한: HTTP 리퍼러
   - API 제한: Maps JavaScript API, Places API (New)
6. 결제 계정 연결 (무료 크레딧 $200/월)

---

## 부록 B: Places API 타입 → 카테고리 매핑 JSON

```json
{
  "type_to_category": {
    "korean_restaurant": "korean",
    "japanese_restaurant": "japanese",
    "sushi_restaurant": "japanese",
    "ramen_restaurant": "japanese",
    "chinese_restaurant": "chinese",
    "steak_house": "steak_casual",
    "american_restaurant": "steak_casual",
    "seafood_restaurant": "seafood_local",
    "bar": "bar_pub",
    "pub": "bar_pub",
    "night_club": "bar_pub",
    "wine_bar": "bar_pub",
    "cafe": "cafe_dessert",
    "coffee_shop": "cafe_dessert",
    "bakery": "cafe_dessert",
    "ice_cream_shop": "cafe_dessert",
    "fast_food_restaurant": "fastfood_burger",
    "hamburger_restaurant": "fastfood_burger",
    "italian_restaurant": "italian_pizza",
    "pizza_restaurant": "italian_pizza",
    "mexican_restaurant": "mexican_taco",
    "thai_restaurant": "thai_vietnamese",
    "vietnamese_restaurant": "thai_vietnamese",
    "vegan_restaurant": "brunch_vegan",
    "vegetarian_restaurant": "brunch_vegan",
    "brunch_restaurant": "brunch_vegan",
    "hawaiian_restaurant": "hawaiian",
    "buffet_restaurant": "buffet_seafoodboil"
  },
  "default_category": "steak_casual"
}
```

---

> **이 문서를 읽은 AI는 위의 모든 사양에 따라 코드를 작성해야 합니다.**
> 
> **필수 참조 파일:**
> - `DESIGN.md` (같은 폴더) — 전체 디자인 토큰 및 컴포넌트 가이드
> - 이 문서의 코드 스니펫은 **예시**입니다. 실제 구현 시 에러 핸들링, 엣지 케이스 등을 추가해야 합니다.

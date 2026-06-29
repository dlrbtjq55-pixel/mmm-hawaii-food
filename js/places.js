/* =========================================================================
 * places.js  —  구글 Places API (신규) 연동 + 데이터 가공
 * =========================================================================
 * 핵심 역할:
 *  1) searchRestaurants(): 힐튼 반경 10km 음식점 목록 가져오기 (캐싱 포함)
 *  2) transformPlaceToRestaurant(): 구글 응답 → 우리 앱 데이터로 변환
 *  3) categorize(): 음식점을 14개 카테고리 중 하나로 분류
 *  4) getPlaceDetails(): 핀 클릭 시 상세정보 추가로 가져오기
 *  5) getPhotoUrl(): 사진 주소 만들기
 *  6) calculateDistance(): 두 좌표 사이 직선거리 계산
 * ========================================================================= */

// config.js 에서 API 키를 가져옵니다.
const API_KEY =
  (typeof CONFIG !== 'undefined' && CONFIG.GOOGLE_MAPS_API_KEY)
    ? CONFIG.GOOGLE_MAPS_API_KEY
    : '';

// 같은 세션(브라우저 탭) 안에서 중복 검색을 막기 위한 캐시 이름표
// (검색 방식을 바꾸면 뒤의 버전(v2, v3...)을 올려 옛 캐시를 자동 무효화합니다)
const CACHE_KEY = 'mmm_hawaii_places_cache_v5';

// 잠깐 쉬는 도우미 함수 (분당 한도 보호용)
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * 동심원 격자 검색 지점들을 만듭니다. (중심은 촘촘, 외곽은 듬성)
 * 거리대(SEARCH_RINGS)마다 다른 간격·반경을 적용해,
 * 음식점이 빽빽한 중심부에서도 빠짐없이 긁히도록 합니다.
 * @returns {Array<{lat:number, lng:number, radius:number}>}
 */
function buildSearchGrid() {
  const points = [];
  const seen = new Set();
  let prevUpTo = 0;

  // 거리대(링)마다 다른 간격으로 검색 지점을 깝니다.
  for (const ring of SEARCH_RINGS) {
    const step = ring.stepKm;
    const max = ring.upToKm;
    for (let latKm = -max; latKm <= max + 1e-9; latKm += step) {
      for (let lngKm = -max; lngKm <= max + 1e-9; lngKm += step) {
        const d = Math.sqrt(latKm * latKm + lngKm * lngKm); // 중심에서의 거리(km)
        // 이번 링 거리대에 해당하는 점만 추가 (안쪽 링과 안 겹치게)
        if (d > prevUpTo && d <= max) {
          const lat = BASE_LOCATION.lat + latKm * KM_PER_DEG_LAT;
          const lng = BASE_LOCATION.lng + lngKm * KM_PER_DEG_LNG;
          const key = lat.toFixed(4) + ',' + lng.toFixed(4);
          if (!seen.has(key)) {
            seen.add(key);
            points.push({ lat, lng, radius: ring.radiusM });
          }
        }
      }
    }
    prevUpTo = max;
  }
  return points;
}

/* -------------------------------------------------------------------------
 * 0. 저장해둔 파일에서 음식점 불러오기 (API 호출 0회!)
 *    data/restaurants.json 이 있으면 그 데이터를 그대로 씁니다.
 * ----------------------------------------------------------------------- */
async function loadRestaurantsFromFile() {
  try {
    const res = await fetch('data/restaurants.json', { cache: 'no-store' });
    if (!res.ok) return null;
    const data = await res.json();
    if (Array.isArray(data) && data.length > 0) {
      console.log('[places] 저장 파일에서 불러옴:', data.length, '개 (API 호출 0)');
      return data;
    }
    return null;
  } catch (e) {
    console.log('[places] 저장 파일 없음 → 구글 API 로 수집합니다.');
    return null;
  }
}

/* -------------------------------------------------------------------------
 * 1. 음식점 검색 (Nearby Search, 신규 버전)
 *    - 기준 위치를 조금씩 옮겨가며(격자) 여러 번 검색해 합칩니다.
 *      → 한 지점 20개 제한을 사실상 뛰어넘어 훨씬 많이 모읍니다.
 *    - 한 번 검색하면 sessionStorage 에 저장해 두고,
 *      새로고침/재방문 시 API 를 다시 부르지 않습니다. (비용 절약!)
 * ----------------------------------------------------------------------- */
async function searchRestaurants(radiusKm) {
  // (1) 캐시가 있으면 그대로 사용 — API 호출 0회 (반경별로 따로 저장)
  const cacheKey = `${CACHE_KEY}_${radiusKm}km`;
  const cached = sessionStorage.getItem(cacheKey);
  if (cached) {
    try {
      const parsed = JSON.parse(cached);
      if (Array.isArray(parsed) && parsed.length > 0) {
        console.log('[places] 캐시에서 음식점 불러옴:', parsed.length, '개');
        return parsed;
      }
    } catch (e) {
      console.warn('[places] 캐시 읽기 실패, 새로 검색합니다.', e);
    }
  }

  // (2) 응답에서 받아올 필드 목록 (필요한 것만 요청해야 비용이 절약됩니다)
  const fieldMask = [
    'places.id',
    'places.displayName',
    'places.formattedAddress',
    'places.location',
    'places.types',
    'places.primaryType',
    'places.rating',
    'places.userRatingCount',
    'places.priceLevel',
    'places.currentOpeningHours',
    'places.regularOpeningHours',
    'places.photos',
    'places.websiteUri',
    'places.googleMapsUri',
    'places.editorialSummary'
  ].join(',');

  // (3) 동심원 격자로 검색 지점 만들기 (중심 촘촘, 외곽 듬성)
  const points = buildSearchGrid();
  console.log('[places] 격자 검색 지점:', points.length, '곳');

  // (4) 분당 한도(600/분) 보호를 위해 배치(묶음) + 쉬는시간으로 나눠 검색
  const groupedResults = [];
  for (let i = 0; i < points.length; i += FETCH_BATCH_SIZE) {
    const chunk = points.slice(i, i + FETCH_BATCH_SIZE);
    const res = await Promise.all(
      chunk.map((pt) =>
        fetchNearby(SEARCH_INCLUDED_TYPES, fieldMask, { lat: pt.lat, lng: pt.lng }, pt.radius)
      )
    );
    groupedResults.push(...res);

    const done = Math.min(i + FETCH_BATCH_SIZE, points.length);
    console.log(`[places] 진행: ${done}/${points.length} 지점`);
    if (typeof updateLoadingProgress === 'function') {
      updateLoadingProgress(done, points.length); // 화면 로딩에 진행률 표시
    }

    // 마지막 배치가 아니면 잠깐 쉬어 분당 한도를 지킵니다
    if (done < points.length) await sleep(BATCH_DELAY_MS);
  }

  // (5) 모든 결과를 하나로 합치고, placeId 기준으로 중복 제거
  const seen = new Set();
  const merged = [];
  groupedResults.flat().forEach((place) => {
    if (place && place.id && !seen.has(place.id)) {
      seen.add(place.id);
      merged.push(place);
    }
  });

  // (5) 캐시에 저장 (이번 세션 동안 재사용)
  try {
    sessionStorage.setItem(cacheKey, JSON.stringify(merged));
  } catch (e) {
    console.warn('[places] 캐시 저장 실패(용량 초과 가능):', e);
  }

  console.log('[places] API 로 음식점 검색 완료:', merged.length, '개');
  return merged;
}

/**
 * Nearby Search 한 번 호출 (내부용 도우미 함수)
 * @param {string[]} includedTypes - 검색할 장소 타입들
 * @param {string} fieldMask - 받아올 필드 목록
 * @param {{lat:number, lng:number}} center - 이 검색 지점의 중심 좌표
 * @param {number} radius - 이 검색 지점의 반경(미터)
 * @returns {Promise<Array>} 음식점 원본 배열
 */
async function fetchNearby(includedTypes, fieldMask, center, radius) {
  const body = {
    includedTypes: includedTypes,
    maxResultCount: 20, // 신규 Nearby Search 의 1회 최대치
    locationRestriction: {
      circle: {
        center: {
          latitude: center.lat,
          longitude: center.lng
        },
        radius: radius
      }
    },
    languageCode: currentLang // 'ko' 또는 'en'
  };

  try {
    const response = await fetch(
      'https://places.googleapis.com/v1/places:searchNearby',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': API_KEY,
          'X-Goog-FieldMask': fieldMask
        },
        body: JSON.stringify(body)
      }
    );

    if (!response.ok) {
      // 4xx/5xx 응답이면 에러 본문을 읽어서 콘솔에 남깁니다.
      const errText = await response.text();
      console.error('[places] 검색 응답 오류:', response.status, errText);
      // 상태 코드에 따라 화면에 안내 (app.js 의 showError 사용)
      if (response.status === 403) {
        showError('API_KEY_INVALID');
      } else if (response.status === 429) {
        showError('QUOTA_EXCEEDED');
      }
      return [];
    }

    const data = await response.json();
    return data.places || [];
  } catch (e) {
    console.error('[places] 네트워크 오류:', e);
    showError('NETWORK_ERROR');
    return [];
  }
}

/* -------------------------------------------------------------------------
 * 2. 구글 응답 → 우리 앱 데이터로 변환
 * ----------------------------------------------------------------------- */
function transformPlaceToRestaurant(place) {
  // 위치 (없을 수도 있으니 안전하게 접근)
  const lat = place.location ? place.location.latitude : null;
  const lng = place.location ? place.location.longitude : null;

  // 이름
  const name = place.displayName ? place.displayName.text : '(이름 없음)';

  // 카테고리 분류
  const categoryId = categorize(place);
  const cat = CATEGORIES[categoryId];

  // 가격대 표시 기호 만들기
  const priceInfo = place.priceLevel ? PRICE_LEVEL_MAP[place.priceLevel] : null;

  // 영업시간 텍스트 (요일별 설명 배열)
  const openingHours =
    (place.regularOpeningHours && place.regularOpeningHours.weekdayDescriptions) ||
    (place.currentOpeningHours && place.currentOpeningHours.weekdayDescriptions) ||
    [];

  return {
    // 기본 정보
    placeId: place.id,
    name: name,
    address: place.formattedAddress || '',

    // 위치
    lat: lat,
    lng: lng,
    distanceFromHilton: null, // 나중에 calculateDistance 로 채움
    distanceFromUser: null,

    // 카테고리
    category: categoryId,
    categoryNameKo: cat.nameKo,
    categoryNameEn: cat.nameEn,
    pinColor: cat.color,
    emoji: cat.emoji,

    // 평가
    rating: place.rating || null,
    userRatingCount: place.userRatingCount || 0,
    priceLevel: place.priceLevel || null,
    priceLevelDisplay: priceInfo ? priceInfo.symbol : '',

    // 영업 정보
    isOpenNow: place.currentOpeningHours
      ? place.currentOpeningHours.openNow
      : null,
    openingHours: openingHours,

    // 미디어 (사진 참조 이름만 저장, 실제 주소는 필요할 때 생성)
    photoRef:
      place.photos && place.photos.length > 0 ? place.photos[0].name : null,
    photos: place.photos || [],

    // 링크
    googleMapsUrl: place.googleMapsUri || '',
    websiteUrl: place.websiteUri || '',

    // 설명
    editorialSummary: place.editorialSummary
      ? place.editorialSummary.text
      : '',

    // 앱 내부 상태
    isFavorite: isFavorite(place.id),
    isLoaded: false
  };
}

/* -------------------------------------------------------------------------
 * 3. 카테고리 분류
 *    우선순위: (1) 이름 키워드 → (2) primaryType → (3) types → (4) 기타
 * ----------------------------------------------------------------------- */
function categorize(place) {
  const name = (place.displayName ? place.displayName.text : '').toLowerCase();

  // (1) 이름에 키워드가 들어있는지 검사 (가장 정확)
  for (const categoryId of CATEGORY_ORDER) {
    const keywords = CATEGORY_KEYWORDS[categoryId];
    if (!keywords) continue;
    for (const kw of keywords) {
      if (name.includes(kw.toLowerCase())) {
        return categoryId;
      }
    }
  }

  // (2) primaryType 으로 분류
  if (place.primaryType && TYPE_TO_CATEGORY[place.primaryType]) {
    return TYPE_TO_CATEGORY[place.primaryType];
  }

  // (3) types 배열 중 매칭되는 첫 타입으로 분류
  if (Array.isArray(place.types)) {
    for (const type of place.types) {
      if (TYPE_TO_CATEGORY[type]) {
        return TYPE_TO_CATEGORY[type];
      }
    }
  }

  // (4) 끝까지 못 찾으면 기타
  return DEFAULT_CATEGORY;
}

/* -------------------------------------------------------------------------
 * 4. 상세정보 가져오기 (핀 클릭 시, 리뷰 등 추가 정보가 필요할 때)
 *    지금 버전은 검색 단계에서 대부분 정보를 이미 받아오므로 선택적으로 사용합니다.
 * ----------------------------------------------------------------------- */
async function getPlaceDetails(placeId) {
  const fieldMask = [
    'displayName',
    'formattedAddress',
    'location',
    'rating',
    'userRatingCount',
    'priceLevel',
    'currentOpeningHours',
    'regularOpeningHours',
    'photos',
    'websiteUri',
    'googleMapsUri',
    'editorialSummary',
    'reviews'
  ].join(',');

  try {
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
    if (!response.ok) {
      console.error('[places] 상세정보 오류:', response.status);
      return null;
    }
    return await response.json();
  } catch (e) {
    console.error('[places] 상세정보 네트워크 오류:', e);
    return null;
  }
}

/* -------------------------------------------------------------------------
 * 5. 사진 주소 만들기
 *    photoRef 예시: "places/XXX/photos/YYY"
 * ----------------------------------------------------------------------- */
function getPhotoUrl(photoRef, maxWidth = 400) {
  if (!photoRef) return null;
  return `https://places.googleapis.com/v1/${photoRef}/media?maxWidthPx=${maxWidth}&key=${API_KEY}`;
}

/* -------------------------------------------------------------------------
 * 6. 두 좌표 사이 직선거리 계산 (하버사인 공식)
 *    @returns {number} 거리(km), 소수점 1자리
 * ----------------------------------------------------------------------- */
function calculateDistance(lat1, lng1, lat2, lng2) {
  const R = 6371; // 지구 반지름(km)
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

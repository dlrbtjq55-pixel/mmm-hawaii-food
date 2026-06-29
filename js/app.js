/* =========================================================================
 * app.js  —  앱의 두뇌 (초기화 + 화면 구성 + 이벤트 연결)
 * =========================================================================
 * 실행 순서 요약:
 *   페이지 로드 → config 확인 → 구글지도 스크립트 동적 로드
 *   → initMap() 호출 → 지도/마커/UI 구성
 * ========================================================================= */

/* -------------------------------------------------------------------------
 * 전역(앱 전체에서 공유) 변수
 * ----------------------------------------------------------------------- */
let map = null; // 구글 지도 객체
let allRestaurants = []; // 음식점 데이터 전체
let markers = []; // 음식점 마커 전체 (allRestaurants 와 1:1 대응)
let clusterer = null; // 마커 클러스터러
let infoWindow = null; // 팝업창 (하나를 재사용)
let lastVisibleCount = 0; // 상태바에 표시할 마지막 개수
let hiltonCircle = null; // 힐튼 반경 원 (반경 바뀌면 크기 조절)
let userPosPromise = null; // 사용자 GPS 위치 (한 번만 요청)
let userMarker = null; // 내 위치 파란 점 (중복 생성 방지)
let currentRadiusKm = DEFAULT_RADIUS_KM; // 현재 선택된 검색 반경(km)
let ALL_RESTAURANTS = []; // 전체 음식점(파일 또는 API 에서 1회 확보) — 반경 변경은 여기서 필터
let dataSource = ''; // 데이터 출처: 'file'(저장파일) | 'api'(구글)

/* =========================================================================
 * 0. 페이지가 열리면 가장 먼저 실행되는 부분
 * ========================================================================= */
window.addEventListener('DOMContentLoaded', () => {
  // 저장된 언어 설정을 먼저 불러옵니다.
  const savedLang = localStorage.getItem('mmm_language');
  if (savedLang) currentLang = savedLang;

  // config.js 가 없거나 키를 안 넣었으면 안내 화면을 보여주고 멈춥니다.
  if (
    typeof CONFIG === 'undefined' ||
    !CONFIG.GOOGLE_MAPS_API_KEY ||
    CONFIG.GOOGLE_MAPS_API_KEY === 'YOUR_ACTUAL_API_KEY_HERE'
  ) {
    showConfigError();
    return;
  }

  // 언어 전환 버튼 연결
  const langBtn = document.getElementById('lang-toggle');
  if (langBtn) {
    langBtn.addEventListener('click', () => {
      setLanguage(currentLang === 'ko' ? 'en' : 'ko');
      updateStatusBar(lastVisibleCount); // 상태바 문구도 새 언어로
    });
  }

  // 모바일: '필터' 버튼으로 사이드바 열고/닫기
  const filterToggle = document.getElementById('filter-toggle');
  const sidebar = document.getElementById('sidebar');
  const backdrop = document.getElementById('sidebar-backdrop');
  if (filterToggle && sidebar && backdrop) {
    const openSidebar = () => {
      sidebar.classList.add('open');
      backdrop.classList.add('show');
    };
    const closeSidebar = () => {
      sidebar.classList.remove('open');
      backdrop.classList.remove('show');
    };
    filterToggle.addEventListener('click', openSidebar);
    backdrop.addEventListener('click', closeSidebar);
  }

  // 구글 지도 스크립트를 동적으로 불러옵니다 (키를 코드에 직접 안 박기 위해)
  loadGoogleMapsScript();
});

/* -------------------------------------------------------------------------
 * 구글 지도 스크립트를 동적으로 삽입
 *  - 로드가 끝나면 콜백으로 initMap 이 자동 호출됩니다.
 * ----------------------------------------------------------------------- */
function loadGoogleMapsScript() {
  const script = document.createElement('script');
  script.src =
    'https://maps.googleapis.com/maps/api/js' +
    `?key=${CONFIG.GOOGLE_MAPS_API_KEY}` +
    '&libraries=places' +
    `&language=${currentLang}` +
    '&callback=initMap' +
    '&loading=async';
  script.async = true;
  script.defer = true;
  // 스크립트 자체를 못 불러온 경우(네트워크/키 차단 등)
  script.onerror = () => showError('API_KEY_INVALID');
  document.head.appendChild(script);
}

/* =========================================================================
 * 1. 메인 초기화 (구글 지도가 준비되면 자동 호출됨)
 * ========================================================================= */
async function initMap() {
  // --- 지도 생성 ---
  map = new google.maps.Map(document.getElementById('map'), {
    center: BASE_LOCATION,
    zoom: 14,
    mapTypeControl: false,
    streetViewControl: false,
    fullscreenControl: true,
    zoomControl: true,
    clickableIcons: false,
    styles: CUSTOM_MAP_STYLE
  });

  // 팝업창 하나를 미리 만들어 재사용
  infoWindow = new google.maps.InfoWindow();

  // --- 힐튼 기준점 마커 ---
  new google.maps.Marker({
    position: BASE_LOCATION,
    map: map,
    icon: {
      path: google.maps.SymbolPath.CIRCLE,
      scale: 12,
      fillColor: '#4865ff',
      fillOpacity: 1,
      strokeColor: '#ffffff',
      strokeWeight: 3
    },
    title: 'Hilton Hawaiian Village',
    zIndex: 9999
  });

  // --- 힐튼 반경 원 (반경 바뀌면 크기를 조절하므로 전역에 저장) ---
  hiltonCircle = new google.maps.Circle({
    map: map,
    center: BASE_LOCATION,
    radius: currentRadiusKm * 1000,
    fillColor: '#4865ff',
    fillOpacity: 0.05,
    strokeColor: '#4865ff',
    strokeOpacity: 0.2,
    strokeWeight: 1
  });

  // --- 사용자 위치(GPS) 가져오기 시작 (한 번만, 병렬로) ---
  userPosPromise = getUserLocation();

  // --- 필터/검색/반경 UI 만들기 (최초 1회) ---
  buildRadiusOptions();
  buildCategoryFilters();
  buildPriceFilters();
  buildLegend();
  initFilterEvents();
  initSearchEvents();
  initRadiusEvents();

  // --- 언어 적용 (모든 문구 그리기) ---
  setLanguage(currentLang);

  // --- 전체 음식점 데이터 1회 확보 (파일 우선, 없으면 API) ---
  await loadAllData();

  // --- 현재 반경에 맞춰 지도에 표시 (이후 반경 변경은 API 없이 즉시) ---
  renderRestaurants(currentRadiusKm);
}

/* =========================================================================
 * 1-1. 전체 음식점 데이터 확보 (앱 시작 시 딱 1회)
 *   - data/restaurants.json 이 있으면 그걸 사용 → API 호출 0회!
 *   - 없으면 구글 API 로 기준 위치를 옮겨가며 최대 반경까지 한 번 싹 수집
 * ========================================================================= */
async function loadAllData() {
  showLoadingIndicator();

  // (1) 저장해둔 파일 먼저 시도
  const fromFile = await loadRestaurantsFromFile();
  if (fromFile) {
    ALL_RESTAURANTS = fromFile;
    dataSource = 'file';
  } else {
    // (2) 파일이 없으면 API 로 최대 반경(COLLECT_RADIUS_KM) 싹 수집
    const rawPlaces = await searchRestaurants(COLLECT_RADIUS_KM);
    ALL_RESTAURANTS = rawPlaces
      .map((place) => transformPlaceToRestaurant(place))
      .filter((r) => r.lat !== null && r.lng !== null);
    // 힐튼 거리 계산 (파일에는 이미 저장돼 있음)
    ALL_RESTAURANTS.forEach((r) => {
      r.distanceFromHilton = calculateDistance(
        BASE_LOCATION.lat,
        BASE_LOCATION.lng,
        r.lat,
        r.lng
      );
    });
    dataSource = 'api';
  }

  console.log(
    `[app] 데이터 출처: ${dataSource === 'file' ? '저장 파일(무료)' : '구글 API'} · 총 ${ALL_RESTAURANTS.length}개`
  );

  // GPS 위치가 있으면 '내 위치에서 거리'도 계산 + 파란 점(한 번만)
  const userPos = await userPosPromise;
  if (userPos) {
    ALL_RESTAURANTS.forEach((r) => {
      r.distanceFromUser = calculateDistance(userPos.lat, userPos.lng, r.lat, r.lng);
    });
    if (!userMarker) userMarker = addUserLocationMarker(map, userPos);
  }

  hideLoadingIndicator();
}

/* =========================================================================
 * 1-2. 선택한 반경에 맞춰 음식점을 지도에 표시 (API 호출 없음!)
 *   확보해둔 ALL_RESTAURANTS 에서 거리로 추려 마커만 다시 그립니다.
 * ========================================================================= */
function renderRestaurants(radiusKm) {
  // 기존 마커/클러스터 깨끗이 정리
  if (clusterer) {
    clusterer.clearMarkers();
    clusterer = null;
  }
  markers.forEach((m) => m.setMap(null));
  markers = [];

  // 전체 데이터에서 선택 반경 이내만 추리기
  allRestaurants = ALL_RESTAURANTS.filter(
    (r) => r.distanceFromHilton !== null && r.distanceFromHilton <= radiusKm
  );

  // 즐겨찾기 상태 최신화
  allRestaurants.forEach((r) => {
    r.isFavorite = isFavorite(r.placeId);
  });

  if (allRestaurants.length === 0) {
    showError('NO_RESULTS');
    updateStatusBar(0);
    resizeMapToRadius(radiusKm);
    return;
  }

  // 음식점 마커 생성
  markers = allRestaurants.map((restaurant) => {
    const marker = new google.maps.Marker({
      position: { lat: restaurant.lat, lng: restaurant.lng },
      icon: {
        url: createCategoryMarkerIcon(restaurant.pinColor, restaurant.emoji),
        scaledSize: new google.maps.Size(40, 50),
        anchor: new google.maps.Point(20, 50)
      },
      title: restaurant.name
    });
    marker.addListener('click', () => showInfoWindow(marker, restaurant));
    return marker;
  });

  // 클러스터러 초기화 (마커를 지도에 올림)
  clusterer = initClusterer(map, markers);

  // 현재 필터 상태 반영
  const count = applyFilters(allRestaurants, markers, clusterer);

  // 지도 보기 범위/원 크기를 선택 반경에 맞춤
  resizeMapToRadius(radiusKm);

  updateStatusBar(count);
}

/* 힐튼 반경 원 크기와 지도 보기 범위를 선택 반경에 맞춥니다. */
function resizeMapToRadius(radiusKm) {
  if (!hiltonCircle) return;
  hiltonCircle.setRadius(radiusKm * 1000);
  const bounds = hiltonCircle.getBounds();
  if (bounds) map.fitBounds(bounds);
}

/* =========================================================================
 * 2. 팝업(InfoWindow) 표시
 *    보안을 위해 innerHTML 대신 DOM 요소를 직접 만들어 텍스트를 넣습니다.
 * ========================================================================= */
function showInfoWindow(marker, r) {
  const box = document.createElement('div');
  box.className = 'info-window';

  // (1) 사진 영역 (SHOW_PHOTOS 가 켜져 있고 사진 참조가 있을 때만)
  if (SHOW_PHOTOS && r.photoRef) {
    const photoWrap = document.createElement('div');
    photoWrap.className = 'info-photo';
    const img = document.createElement('img');
    img.src = getPhotoUrl(r.photoRef, 400);
    img.alt = r.name;
    img.loading = 'lazy';
    // 사진 로드 실패(API 비활성/한도 등) 시 사진 영역 숨김 → 깨진 이미지 방지
    img.onerror = () => {
      photoWrap.style.display = 'none';
    };
    photoWrap.appendChild(img);
    box.appendChild(photoWrap);
  }

  // (2) 내용 영역
  const content = document.createElement('div');
  content.className = 'info-content';

  // 제목 줄 (이모지 + 이름 + 즐겨찾기 버튼)
  const header = document.createElement('div');
  header.className = 'info-header';

  const title = document.createElement('h3');
  title.textContent = `${r.emoji} ${r.name}`;
  header.appendChild(title);

  const favBtn = document.createElement('button');
  favBtn.className = 'favorite-btn';
  favBtn.setAttribute('data-place-id', r.placeId);
  favBtn.setAttribute('aria-label', t('favorite'));
  favBtn.textContent = isFavorite(r.placeId) ? '⭐' : '☆';
  favBtn.addEventListener('click', () => toggleFavorite(r.placeId));
  header.appendChild(favBtn);

  content.appendChild(header);

  // 메타 줄 (평점 · 리뷰수 · 가격 · 카테고리)
  const meta = document.createElement('div');
  meta.className = 'info-meta';
  const catName = currentLang === 'ko' ? r.categoryNameKo : r.categoryNameEn;
  const parts = [];
  if (r.rating) parts.push(`⭐ ${r.rating}`);
  if (r.userRatingCount) parts.push(`(${r.userRatingCount.toLocaleString()})`);
  if (r.priceLevelDisplay) {
    // 가격 기호 옆에 1인 대략 예상금액(원화) 표시
    const pinfo = r.priceLevel ? PRICE_LEVEL_MAP[r.priceLevel] : null;
    parts.push(
      pinfo && pinfo.estWon
        ? `${r.priceLevelDisplay} (${pinfo.estWon})`
        : r.priceLevelDisplay
    );
  }
  meta.textContent = parts.join(' · ');
  const catSpan = document.createElement('span');
  catSpan.className = 'info-cat';
  catSpan.style.color = r.pinColor;
  catSpan.textContent = ` · ${catName}`;
  meta.appendChild(catSpan);
  content.appendChild(meta);

  // 거리 줄
  const dist = document.createElement('div');
  dist.className = 'info-distance';
  let distText = `📍 ${t('fromHilton')} ${r.distanceFromHilton}km`;
  if (r.distanceFromUser !== null && r.distanceFromUser !== undefined) {
    distText += ` · ${t('fromYou')} ${r.distanceFromUser}km`;
  }
  dist.textContent = distText;
  content.appendChild(dist);

  // 영업 상태 줄
  if (r.isOpenNow !== null) {
    const hours = document.createElement('div');
    hours.className = 'info-hours';
    hours.textContent = r.isOpenNow ? `🟢 ${t('open')}` : `🔴 ${t('closed')}`;
    hours.style.color = r.isOpenNow ? '#328a3b' : '#E74C3C';
    content.appendChild(hours);
  }

  // 주소 줄
  if (r.address) {
    const addr = document.createElement('div');
    addr.className = 'info-address';
    addr.textContent = `📍 ${r.address}`;
    content.appendChild(addr);
  }

  // 설명 줄
  if (r.editorialSummary) {
    const summary = document.createElement('div');
    summary.className = 'info-summary';
    summary.textContent = r.editorialSummary;
    content.appendChild(summary);
  }

  // 액션 버튼 (길찾기 / 웹사이트)
  const actions = document.createElement('div');
  actions.className = 'info-actions';

  const dirLink = document.createElement('a');
  dirLink.className = 'btn-primary';
  dirLink.href =
    r.googleMapsUrl ||
    `https://www.google.com/maps/dir/?api=1&destination=${r.lat},${r.lng}`;
  dirLink.target = '_blank';
  dirLink.rel = 'noopener';
  dirLink.textContent = `🗺️ ${t('directions')}`;
  actions.appendChild(dirLink);

  if (r.websiteUrl) {
    const webLink = document.createElement('a');
    webLink.className = 'btn-ghost';
    webLink.href = r.websiteUrl;
    webLink.target = '_blank';
    webLink.rel = 'noopener';
    webLink.textContent = `🌐 ${t('website')}`;
    actions.appendChild(webLink);
  }

  content.appendChild(actions);
  box.appendChild(content);

  infoWindow.setContent(box);
  infoWindow.open(map, marker);
}

/* =========================================================================
 * 3. 필터 UI 만들기 & 이벤트 연결
 * ========================================================================= */

// 카테고리 체크박스들을 동적으로 생성
function buildCategoryFilters() {
  const container = document.getElementById('category-filters');
  if (!container) return;
  container.innerHTML = '';

  CATEGORY_ORDER.forEach((id) => {
    const cat = CATEGORIES[id];
    const label = document.createElement('label');
    label.className = 'filter-item';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = true;
    checkbox.value = id;
    checkbox.className = 'cat-checkbox';

    const dot = document.createElement('span');
    dot.className = 'color-dot';
    dot.style.backgroundColor = cat.color;

    const text = document.createElement('span');
    text.setAttribute('data-i18n', `categories.${id}`);
    text.textContent = currentLang === 'ko' ? cat.nameKo : cat.nameEn;

    label.appendChild(checkbox);
    label.appendChild(dot);
    label.appendChild(text);
    container.appendChild(label);
  });
}

// 가격대 체크박스 4개 생성
function buildPriceFilters() {
  const container = document.getElementById('price-filters');
  if (!container) return;
  container.innerHTML = '';

  // 가격 기호 + 1인 대략 예상금액(원화)
  const priceOptions = [
    { symbol: '$', est: '약 1.4만원 이하' },
    { symbol: '$$', est: '약 1.5~4.2만원' },
    { symbol: '$$$', est: '약 4.2만원 이상' },
    { symbol: '$$$$', est: '최고급' }
  ];

  priceOptions.forEach(({ symbol, est }) => {
    const label = document.createElement('label');
    label.className = 'filter-item';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = true;
    checkbox.value = symbol;
    checkbox.className = 'price-checkbox';

    const text = document.createElement('span');
    text.className = 'price-sym';
    text.textContent = symbol;

    const estText = document.createElement('span');
    estText.className = 'price-est';
    estText.textContent = est;

    label.appendChild(checkbox);
    label.appendChild(text);
    label.appendChild(estText);
    container.appendChild(label);
  });
}

// 범례(색상 안내) 만들기
function buildLegend() {
  const container = document.getElementById('legend-items');
  if (!container) return;
  container.innerHTML = '';

  CATEGORY_ORDER.forEach((id) => {
    const cat = CATEGORIES[id];
    const item = document.createElement('span');
    item.className = 'legend-item';

    const dot = document.createElement('span');
    dot.className = 'color-dot';
    dot.style.backgroundColor = cat.color;

    const text = document.createElement('span');
    text.setAttribute('data-i18n', `categories.${id}`);
    text.textContent = currentLang === 'ko' ? cat.nameKo : cat.nameEn;

    item.appendChild(dot);
    item.appendChild(text);
    container.appendChild(item);
  });
}

// 필터 관련 이벤트 연결
function initFilterEvents() {
  // 카테고리 체크박스
  document.querySelectorAll('.cat-checkbox').forEach((cb) => {
    cb.addEventListener('change', () => {
      filterState.categories[cb.value] = cb.checked;
      refreshFilters();
    });
  });

  // 가격 체크박스
  document.querySelectorAll('.price-checkbox').forEach((cb) => {
    cb.addEventListener('change', () => {
      if (cb.checked) {
        if (!filterState.priceLevel.includes(cb.value)) {
          filterState.priceLevel.push(cb.value);
        }
      } else {
        filterState.priceLevel = filterState.priceLevel.filter((p) => p !== cb.value);
      }
      refreshFilters();
    });
  });

  // 영업중만 보기
  const openNowToggle = document.getElementById('open-now-toggle');
  if (openNowToggle) {
    openNowToggle.addEventListener('change', () => {
      filterState.openNow = openNowToggle.checked;
      refreshFilters();
    });
  }

  // 전체 선택 / 전체 해제
  const selectAllBtn = document.getElementById('select-all');
  const deselectAllBtn = document.getElementById('deselect-all');
  if (selectAllBtn) {
    selectAllBtn.addEventListener('click', () => toggleAllCategories(true));
  }
  if (deselectAllBtn) {
    deselectAllBtn.addEventListener('click', () => toggleAllCategories(false));
  }
}

// 모든 카테고리를 한 번에 켜고/끄기
function toggleAllCategories(checked) {
  CATEGORY_ORDER.forEach((id) => {
    filterState.categories[id] = checked;
  });
  document.querySelectorAll('.cat-checkbox').forEach((cb) => {
    cb.checked = checked;
  });
  refreshFilters();
}

// 검색창 이벤트 연결 (300ms 디바운스: 타이핑 멈추면 적용)
function initSearchEvents() {
  const input = document.getElementById('search-input');
  if (!input) return;

  let timer = null;
  input.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      filterState.searchQuery = input.value.trim();
      refreshFilters();
    }, 300);
  });
}

// 검색 반경 드롭다운 옵션 만들기 (1 km, 2 km, ...)
function buildRadiusOptions() {
  const sel = document.getElementById('radius-select');
  if (!sel) return;
  sel.innerHTML = '';
  RADIUS_OPTIONS.forEach((km) => {
    const opt = document.createElement('option');
    opt.value = km;
    opt.textContent = `${km} km`;
    if (km === currentRadiusKm) opt.selected = true;
    sel.appendChild(opt);
  });
}

// 검색 반경 변경 이벤트: 반경이 바뀌면 음식점을 다시 불러옵니다.
function initRadiusEvents() {
  const sel = document.getElementById('radius-select');
  if (!sel) return;
  sel.addEventListener('change', () => {
    currentRadiusKm = parseInt(sel.value, 10);
    renderRestaurants(currentRadiusKm); // API 없이 메모리에서 즉시 필터
  });
}

// 필터를 다시 적용하고 상태바를 갱신하는 공통 함수
function refreshFilters() {
  const count = applyFilters(allRestaurants, markers, clusterer);
  updateStatusBar(count);
}

/* =========================================================================
 * 4. 상태바 / 로딩 / 에러 표시
 * ========================================================================= */

// 하단 상태바 갱신: "기준: 힐튼 · 반경 10km · XX개 음식점"
function updateStatusBar(count) {
  lastVisibleCount = count;
  const bar = document.getElementById('status-bar');
  if (!bar) return;
  bar.textContent = `📍 ${t('baseLocation')} · ${t('radius')} ${currentRadiusKm}km · ${count}${t('restaurants')}`;
}

function showLoadingIndicator() {
  const el = document.getElementById('loading');
  if (el) el.style.display = 'flex';
}

// 수집 진행률을 로딩 화면에 표시 (예: "음식점 수집 중... 1200/4473")
function updateLoadingProgress(done, total) {
  const el = document.querySelector('#loading p');
  if (el) {
    const pct = Math.round((done / total) * 100);
    el.textContent = `음식점 수집 중... ${done}/${total} (${pct}%)`;
  }
}

function hideLoadingIndicator() {
  const el = document.getElementById('loading');
  if (el) el.style.display = 'none';
}

// 에러 토스트 (잠깐 떴다 사라지는 알림)
function showError(errorKey) {
  const messages = {
    ko: {
      API_KEY_INVALID: 'Google Maps API 키가 유효하지 않습니다. 키 설정을 확인하세요.',
      NETWORK_ERROR: '네트워크 연결을 확인해주세요.',
      NO_RESULTS: '이 지역에서 음식점을 찾을 수 없습니다.',
      QUOTA_EXCEEDED: 'API 요청 한도를 초과했습니다. 잠시 후 다시 시도해주세요.',
      GPS_DENIED: 'GPS 권한이 거부되었습니다. 힐튼 기준 거리만 표시됩니다.'
    },
    en: {
      API_KEY_INVALID: 'Invalid Google Maps API key. Please check your config.',
      NETWORK_ERROR: 'Please check your network connection.',
      NO_RESULTS: 'No restaurants found in this area.',
      QUOTA_EXCEEDED: 'API request quota exceeded. Please try again later.',
      GPS_DENIED: 'GPS permission denied. Only distance from Hilton will be shown.'
    }
  };
  const msg = (messages[currentLang] || messages.ko)[errorKey] || errorKey;

  const toast = document.createElement('div');
  toast.className = 'error-toast';
  toast.textContent = msg;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 5000);
}

// config.js 가 없을 때 보여주는 큰 안내 화면
function showConfigError() {
  const overlay = document.createElement('div');
  overlay.className = 'config-error';
  overlay.innerHTML = `
    <div class="config-error-box">
      <h2>⚙️ API 키 설정이 필요합니다</h2>
      <p><b>config.example.js</b> 파일을 복사해서<br><b>config.js</b> 로 이름을 바꾼 뒤,</p>
      <p>그 안의 <code>YOUR_ACTUAL_API_KEY_HERE</code> 부분을<br>발급받은 진짜 API 키로 바꿔 넣어주세요.</p>
      <p class="config-error-hint">파일을 저장한 뒤 새로고침(F5)하면 지도가 나타납니다.</p>
    </div>
  `;
  document.body.appendChild(overlay);
}

/* =========================================================================
 * 5. 수집한 음식점을 JSON 파일로 저장(다운로드)
 *    내려받은 restaurants.json 을 data 폴더에 넣으면,
 *    이후엔 그 파일로 작동 → 검색 API 호출 0회!
 * ========================================================================= */
function downloadData() {
  if (!ALL_RESTAURANTS || ALL_RESTAURANTS.length === 0) {
    alert('아직 저장할 음식점 데이터가 없습니다. 지도가 다 뜬 뒤에 눌러주세요.');
    return;
  }
  // 안 쓰는 사진목록(photos) 제거 + 최대 반경(20km) 이내만 → 파일 7배 가볍게
  const slim = ALL_RESTAURANTS
    .filter((r) => r.distanceFromHilton !== null && r.distanceFromHilton <= COLLECT_RADIUS_KM)
    .map((r) => {
      const copy = { ...r };
      delete copy.photos;
      return copy;
    });

  const json = JSON.stringify(slim, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'restaurants.json';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  alert(
    `음식점 ${slim.length}개를 restaurants.json 으로 저장했습니다.\n\n` +
      `이 파일을 프로젝트의 data 폴더에 넣고 새로고침하면,\n` +
      `이후로는 구글 검색 API 를 전혀 쓰지 않습니다!`
  );
}

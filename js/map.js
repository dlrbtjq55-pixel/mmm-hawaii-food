/* =========================================================================
 * map.js  —  지도 관련 기능 모음
 * =========================================================================
 * - createCategoryMarkerIcon(): 카테고리 색상별 핀 아이콘(SVG) 만들기
 * - getUserLocation(): 사용자의 현재 GPS 위치 가져오기
 * - addUserLocationMarker(): 내 위치 파란 점 찍기
 * - initClusterer(): 가까운 핀들을 묶어주는 클러스터러 초기화
 * ========================================================================= */

/* -------------------------------------------------------------------------
 * 1. 카테고리별 커스텀 핀 아이콘 만들기
 *    SVG(그림)를 글자로 만들어 Data URI 형태로 반환합니다.
 *    color: 핀 색상, emoji: 핀 안에 넣을 이모지
 * ----------------------------------------------------------------------- */
function createCategoryMarkerIcon(color, emoji) {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="40" height="50" viewBox="0 0 40 50">
      <!-- 핀 몸체 (물방울 모양) -->
      <path d="M20 0 C8.95 0 0 8.95 0 20 C0 35 20 50 20 50 C20 50 40 35 40 20 C40 8.95 31.05 0 20 0Z"
            fill="${color}" stroke="#ffffff" stroke-width="2"/>
      <!-- 안쪽 흰 원 (이모지 배경) -->
      <circle cx="20" cy="18" r="12" fill="#ffffff" opacity="0.92"/>
      <!-- 이모지 -->
      <text x="20" y="23" text-anchor="middle" font-size="14">${emoji}</text>
    </svg>
  `;
  // SVG 문자열을 브라우저가 이미지로 인식하도록 Data URI 로 변환
  return 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg);
}

/* -------------------------------------------------------------------------
 * 2. 사용자 현재 위치(GPS) 가져오기
 *    - 권한 허용 시: { lat, lng } 반환
 *    - 거부/실패 시: null 반환 (앱은 힐튼 기준 거리만 표시)
 *    Promise 로 만들어 'await' 로 기다릴 수 있게 합니다.
 * ----------------------------------------------------------------------- */
function getUserLocation() {
  return new Promise((resolve) => {
    if (!navigator.geolocation) {
      console.warn('이 브라우저는 GPS를 지원하지 않습니다.');
      resolve(null);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          lat: position.coords.latitude,
          lng: position.coords.longitude
        });
      },
      (error) => {
        // 권한 거부 등으로 실패해도 앱이 멈추지 않도록 null 반환
        console.warn('GPS 위치를 가져올 수 없습니다:', error.message);
        if (error.code === error.PERMISSION_DENIED) {
          showError('GPS_DENIED');
        }
        resolve(null);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 300000 // 5분간 캐시
      }
    );
  });
}

/* -------------------------------------------------------------------------
 * 3. 내 위치 마커(파란 점) 추가
 * ----------------------------------------------------------------------- */
function addUserLocationMarker(map, userPos) {
  if (!userPos) return null;

  return new google.maps.Marker({
    position: userPos,
    map: map,
    icon: {
      path: google.maps.SymbolPath.CIRCLE,
      scale: 8,
      fillColor: '#4865ff', // Primary Indigo
      fillOpacity: 1,
      strokeColor: '#ffffff',
      strokeWeight: 3
    },
    title: currentLang === 'ko' ? '내 위치' : 'My Location',
    zIndex: 999
  });
}

/* -------------------------------------------------------------------------
 * 4. 마커 클러스터러 초기화
 *    줌을 멀리 당기면 가까운 핀들을 동그라미 하나로 묶어 보여줍니다.
 *    (외부 라이브러리 markerClusterer 가 먼저 로드돼 있어야 합니다)
 * ----------------------------------------------------------------------- */
function initClusterer(map, markers) {
  // 라이브러리가 로드되지 않았으면 클러스터링 없이 진행
  if (typeof markerClusterer === 'undefined') {
    console.warn('markerClusterer 라이브러리를 찾을 수 없어 클러스터링을 건너뜁니다.');
    markers.forEach((m) => m.setMap(map));
    return null;
  }

  return new markerClusterer.MarkerClusterer({
    map: map,
    markers: markers,
    renderer: {
      render: ({ count, position }) => {
        return new google.maps.Marker({
          position: position,
          label: {
            text: String(count),
            color: '#ffffff',
            fontFamily: 'Inter, sans-serif',
            fontWeight: '500',
            fontSize: '14px'
          },
          icon: {
            path: google.maps.SymbolPath.CIRCLE,
            scale: 22 + Math.min(count, 50) * 0.3,
            fillColor: '#4865ff', // Primary Indigo
            fillOpacity: 0.85,
            strokeColor: '#ffffff',
            strokeWeight: 2
          },
          zIndex: 1000 + count
        });
      }
    }
  });
}

/* =========================================================================
 * favorites.js  —  즐겨찾기 기능 (브라우저에만 저장)
 * =========================================================================
 * - localStorage 라는 브라우저 저장공간에 음식점의 placeId 목록을 저장합니다.
 * - 서버로 전송하지 않으므로 개인정보 걱정이 없고, 새로고침해도 유지됩니다.
 * ========================================================================= */

// localStorage 에 저장할 때 쓰는 이름표(키)
const FAVORITES_KEY = 'mmm_hawaii_favorites';

/**
 * 저장된 즐겨찾기 목록(placeId 배열)을 불러옵니다.
 * @returns {string[]} placeId 배열 (없으면 빈 배열)
 */
function getFavorites() {
  const stored = localStorage.getItem(FAVORITES_KEY);
  // 저장값은 문자열이므로 JSON.parse 로 배열로 되돌립니다.
  // 혹시 깨진 값이 들어있어도 앱이 멈추지 않게 try/catch 로 감쌉니다.
  try {
    return stored ? JSON.parse(stored) : [];
  } catch (e) {
    console.warn('즐겨찾기 데이터를 읽는 중 오류:', e);
    return [];
  }
}

/**
 * 특정 음식점이 즐겨찾기에 있는지 확인합니다.
 * @param {string} placeId
 * @returns {boolean}
 */
function isFavorite(placeId) {
  return getFavorites().includes(placeId);
}

/**
 * 즐겨찾기를 켜고/끄는 토글 함수입니다.
 * 이미 있으면 제거하고, 없으면 추가합니다.
 * @param {string} placeId
 * @returns {boolean} 토글 후 즐겨찾기 상태 (true=즐겨찾기됨)
 */
function toggleFavorite(placeId) {
  const favorites = getFavorites();
  const index = favorites.indexOf(placeId);

  if (index === -1) {
    favorites.push(placeId); // 목록에 없으면 추가
  } else {
    favorites.splice(index, 1); // 있으면 제거
  }

  localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));

  const nowFavorite = index === -1;
  updateFavoriteUI(placeId, nowFavorite); // 화면의 별 아이콘 갱신
  return nowFavorite;
}

/**
 * 즐겨찾기 별 아이콘(⭐/☆) 표시를 갱신합니다.
 * 현재 열려있는 팝업(InfoWindow) 안의 버튼을 찾아서 바꿔줍니다.
 * @param {string} placeId
 * @param {boolean} nowFavorite
 */
function updateFavoriteUI(placeId, nowFavorite) {
  // data-place-id 속성으로 해당 버튼을 찾습니다.
  const btn = document.querySelector(`.favorite-btn[data-place-id="${placeId}"]`);
  if (btn) {
    btn.textContent = nowFavorite ? '⭐' : '☆';
    btn.setAttribute('aria-pressed', String(nowFavorite));
  }
}

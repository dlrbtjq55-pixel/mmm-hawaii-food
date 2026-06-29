/* =========================================================================
 * filters.js  —  필터링 / 정렬 로직
 * =========================================================================
 * - filterState: 현재 어떤 필터가 켜져 있는지 담아두는 객체
 * - applyFilters(): 필터 조건에 맞는 음식점만 지도에 보이게 함
 * - sortRestaurants(): 거리순/평점순 정렬 (목록 표시용 도우미)
 * ========================================================================= */

/* -------------------------------------------------------------------------
 * 1. 필터 상태 객체
 *    카테고리는 모두 true(켜짐)로 시작합니다.
 * ----------------------------------------------------------------------- */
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
    buffet_seafoodboil: true,
    other: true
  },
  priceLevel: ['$', '$$', '$$$', '$$$$'], // 선택된 가격대
  openNow: false, // 영업중만 보기
  sortBy: 'distance', // 'distance' | 'rating'
  searchQuery: '' // 검색어
};

/* -------------------------------------------------------------------------
 * 2. 필터 적용 → 마커 표시/숨김 + 클러스터 갱신
 *    @param {Array} restaurants - 음식점 데이터 배열
 *    @param {Array} markers - 음식점과 1:1로 대응되는 마커 배열
 *    @param {Object} clusterer - 마커 클러스터러 (없으면 생략)
 *    @returns {number} 화면에 보이는 음식점 개수
 * ----------------------------------------------------------------------- */
function applyFilters(restaurants, markers, clusterer) {
  const visibleMarkers = [];

  restaurants.forEach((restaurant, index) => {
    const marker = markers[index];
    if (!marker) return;

    let isVisible = true;

    // (1) 카테고리 필터
    if (!filterState.categories[restaurant.category]) {
      isVisible = false;
    }

    // (2) 가격대 필터
    //     가격 정보가 있는 경우에만 검사하고,
    //     정보가 없는 음식점('' 또는 '-')은 항상 표시합니다.
    if (isVisible && restaurant.priceLevelDisplay && restaurant.priceLevelDisplay !== '-') {
      if (!filterState.priceLevel.includes(restaurant.priceLevelDisplay)) {
        isVisible = false;
      }
    }

    // (3) 영업중 필터
    if (isVisible && filterState.openNow && restaurant.isOpenNow !== true) {
      isVisible = false;
    }

    // (4) 검색어 필터 (음식점 이름에 검색어가 들어있는지)
    if (isVisible && filterState.searchQuery) {
      const query = filterState.searchQuery.toLowerCase();
      const nameMatch = restaurant.name.toLowerCase().includes(query);
      if (!nameMatch) {
        isVisible = false;
      }
    }

    // 마커 표시/숨김 적용
    marker.setVisible(isVisible);
    if (isVisible) visibleMarkers.push(marker);
  });

  // (5) 클러스터러가 있으면, 보이는 마커만으로 다시 묶어줍니다.
  //     (setVisible 만으로는 클러스터 숫자가 갱신되지 않기 때문)
  if (clusterer) {
    clusterer.clearMarkers();
    clusterer.addMarkers(visibleMarkers);
  }

  return visibleMarkers.length;
}

/* -------------------------------------------------------------------------
 * 3. 정렬 (목록 형태로 보여줄 때 사용하는 도우미)
 *    지금은 지도 중심 앱이라 직접 쓰이진 않지만, 향후 리스트뷰에 사용합니다.
 * ----------------------------------------------------------------------- */
function sortRestaurants(restaurants, sortBy) {
  const sorted = [...restaurants]; // 원본을 건드리지 않게 복사

  switch (sortBy) {
    case 'distance':
      sorted.sort(
        (a, b) => (a.distanceFromHilton ?? 9999) - (b.distanceFromHilton ?? 9999)
      );
      break;
    case 'rating':
      sorted.sort((a, b) => {
        const ra = a.rating ?? 0;
        const rb = b.rating ?? 0;
        if (rb !== ra) return rb - ra;
        return (b.userRatingCount ?? 0) - (a.userRatingCount ?? 0);
      });
      break;
  }

  return sorted;
}

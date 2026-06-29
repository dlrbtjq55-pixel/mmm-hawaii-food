# 🌺 MMM 하와이 주변 음식점 (MMM Hawaii Food Map)

힐튼 하와이안 빌리지 기준 반경 10km 음식점을 구글 지도 위에 **카테고리별 색상 핀**으로 보여주는 웹 지도 앱입니다.

---

## 📁 폴더 구조

```
MMM_Map/
├── index.html                 # 메인 페이지
├── config.example.js          # 설정 견본 (복사해서 config.js 만들기)
├── config.js                  # 내 진짜 API 키 (직접 생성, 깃허브 X)
├── css/
│   └── style.css              # 전체 스타일
├── js/
│   ├── constants.js           # 카테고리·색상·좌표 등 상수
│   ├── i18n.js                # 한/영 전환
│   ├── favorites.js           # 즐겨찾기 (localStorage)
│   ├── places.js              # 구글 Places API 연동
│   ├── filters.js             # 필터/정렬
│   ├── map.js                 # 지도·마커·GPS·클러스터
│   └── app.js                 # 앱 초기화 + 화면 구성
└── data/
    └── category-mapping.json  # 타입→카테고리 매핑표
```

---

## 🚀 실행 방법 (3단계)

### 1단계 — `config.js` 만들기
1. `config.example.js` 파일을 복사합니다.
2. 복사본 이름을 **`config.js`** 로 바꿉니다.
3. `config.js` 를 열어 `YOUR_ACTUAL_API_KEY_HERE` 부분을 발급받은 **진짜 API 키**로 바꿉니다.

### 2단계 — 로컬 서버로 열기
> ⚠️ `index.html` 을 더블클릭(file://)으로 열면 일부 기능이 막힐 수 있어요. **로컬 서버**로 여는 것을 권장합니다.

**VS Code 사용 시 (가장 쉬움):**
- 확장팩 **"Live Server"** 설치 → `index.html` 우클릭 → **"Open with Live Server"**

**또는 터미널에서 (Python이 있다면):**
```bash
# MMM_Map 폴더에서 실행
python -m http.server 5500
```
그 후 브라우저에서 `http://localhost:5500` 접속.

### 3단계 — 확인
- 지도가 뜨고, 색깔 핀들이 나타나면 성공입니다! 🎉
- 핀을 클릭하면 음식점 상세 팝업이 열립니다.

---

## 🛡️ API 키 보안 (배포 전 필수!)

구글 클라우드 콘솔에서 키에 아래 제한을 걸어두면 안전합니다.

1. **애플리케이션 제한 → HTTP 리퍼러**
   - `http://localhost:*`  (개발용)
   - `https://<내깃허브아이디>.github.io/*`  (배포용)
2. **API 제한** → `Maps JavaScript API`, `Places API (New)` 만 허용
3. **할당량(Quota) 낮추기** → 하루 요청 수를 작게 제한하면 요금 폭탄 방지

---

## ✨ 주요 기능

- 14개 카테고리별 색상 핀 + 클러스터링
- 카테고리 / 가격대 / 영업중 필터, 이름 검색
- 핀 클릭 시 사진·평점·거리·영업시간·길찾기 팝업
- 한/영 전환, 즐겨찾기(별표), 내 위치(GPS) 거리 표시
- API 결과 캐싱으로 호출 최소화 (비용 절약)

# Vercel 배포 가이드

## 광양항운카팀 고박작업 업무공유 웹 앱

이 문서는 Vercel에 웹 앱을 배포하는 방법을 설명합니다.

### 필수 요구사항

1. **GitHub 계정** (https://github.com)
2. **Vercel 계정** (https://vercel.com)

### 배포 단계

#### 1단계: GitHub에 코드 업로드

```bash
# 리포지토리 초기화 (이미 되어 있으면 생략)
git init
git add .
git commit -m "Initial commit: 고박작업 업무공유 웹 앱"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/lashing-work-share-app.git
git push -u origin main
```

#### 2단계: Vercel에 배포

1. https://vercel.com 방문
2. GitHub 계정으로 로그인
3. "New Project" 클릭
4. GitHub 리포지토리 선택 (`lashing-work-share-app`)
5. "Deploy" 클릭

#### 3단계: 배포 완료

- Vercel이 자동으로 배포를 진행합니다
- 배포 완료 후 공유 가능한 URL을 받습니다
- 예: `https://lashing-work-share-app.vercel.app`

### 배포 후 사용

1. 팀원들에게 배포된 URL을 공유합니다
2. 브라우저에서 URL에 접근합니다
3. 게시글 작성, 댓글, 삭제 등 모든 기능 사용 가능합니다

### 주요 기능

- ✅ 게시글 작성 (사진, 제목, 선박명, 데크번호, 작업 일시)
- ✅ 게시글 목록 조회
- ✅ 게시글 상세 보기
- ✅ 댓글 작성/조회
- ✅ 게시글 삭제 (작성자 또는 관리자)
- ✅ 중앙 데이터베이스 (모든 팀원이 같은 데이터 공유)
- ✅ 24/7 온라인 상태 유지

### 관리자 기능

- 관리자 비밀번호: `admin123`
- 모든 게시글 삭제 가능
- 게시글 상세 화면에서 "삭제" 버튼 클릭 후 비밀번호 입력

### 문제 해결

**배포 실패 시:**
1. GitHub 리포지토리가 공개 상태인지 확인
2. Vercel 대시보드에서 배포 로그 확인
3. 필요하면 Vercel 고객 지원 연락

**앱이 느릴 때:**
1. 브라우저 캐시 삭제
2. 페이지 새로고침 (F5)
3. 다른 브라우저에서 시도

### 추가 정보

- 웹 앱은 로컬 데이터베이스(SQLite)를 사용합니다
- 모든 게시글과 댓글은 중앙 서버에 저장됩니다
- 데이터는 영구적으로 유지됩니다

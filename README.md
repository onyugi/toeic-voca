# TOEIC VOCABULARY

TOEIC 단어 암기 웹사이트 — 사용자 단어장 + 미암기 순환 학습

## 기술 스택

- React + Vite + TypeScript
- Tailwind CSS
- React Router
- localStorage (UI와 저장 로직 분리)

## 실행 방법

```bash
npm install
npm run dev
```

브라우저에서 `http://localhost:5173` 접속

## 주요 기능

- 단어장 생성 / 이름 수정 / 삭제 (기본 단어장 제외)
- 단어장별 단어 추가 · 수정 · 삭제
- 단어장별 독립 암기 상태 + 전체 통합 진도
- 미암기 단어 자동 순환 학습 (다음 / 이전 / 넘기기 / 암기 완료)
- 미암기 소진 시 학습 완료 화면
- 기본 TOEIC 단어 10개 유지 (`/study`, `/words`도 기본 단어장으로 연결)

## 폴더 구조

```
src/
  data/defaultWordBook.ts     # 기본 단어장 + 테스트 단어 10개
  types/vocabulary.ts
  storage/appStorage.ts       # 단어장·단어·진도·학습위치 저장
  utils/studyCycle.ts         # 미암기 순환 네비게이션
  hooks/useVocabulary.ts
  context/ProgressContext.tsx
  components/
  pages/
```

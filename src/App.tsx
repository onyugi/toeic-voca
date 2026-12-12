import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { ProgressProvider, useProgressContext } from './context/ProgressContext'
import { HomePage } from './pages/HomePage'
import { StudyPage } from './pages/StudyPage'
import { WordBookDetailPage } from './pages/WordBookDetailPage'
import { WordBooksPage } from './pages/WordBooksPage'
import { WordListPage } from './pages/WordListPage'

/** 기존 /study → 기본 단어장 학습으로 연결 */
function LegacyStudyRedirect() {
  const { defaultWordBookId } = useProgressContext()
  return <Navigate to={`/wordbooks/${defaultWordBookId}/study`} replace />
}

/**
 * 앱 진입점
 * - ProgressProvider: 단어장·진도 전역 공유
 * - 기존 /study, /words 경로도 유지 (기본 단어장으로 연결)
 */
function App() {
  return (
    <ProgressProvider>
      <BrowserRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/wordbooks" element={<WordBooksPage />} />
            <Route path="/wordbooks/:bookId" element={<WordBookDetailPage />} />
            <Route
              path="/wordbooks/:bookId/study"
              element={<StudyPage />}
            />
            <Route path="/study" element={<LegacyStudyRedirect />} />
            <Route path="/words" element={<WordListPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </ProgressProvider>
  )
}

export default App

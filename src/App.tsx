import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { AuthLoading, AuthProvider, useAuth } from './context/AuthContext'
import { ProgressProvider, useProgressContext } from './context/ProgressContext'
import { ServerVocabularyProvider } from './context/ServerVocabularyContext'
import { HomePage } from './pages/HomePage'
import { LoginPage } from './pages/LoginPage'
import { StudyPage } from './pages/StudyPage'
import { WordBookDetailPage } from './pages/WordBookDetailPage'
import { WordBooksPage } from './pages/WordBooksPage'
import { WordListPage } from './pages/WordListPage'

/** 기존 /study → 기본 단어장 학습으로 연결 */
function LegacyStudyRedirect() {
  const { defaultWordBookId } = useProgressContext()
  return <Navigate to={`/wordbooks/${defaultWordBookId}/study`} replace />
}

/** 로그인된 사용자만 기존 학습 화면으로 들여보낸다 */
function RequireAuth() {
  const { loading, user } = useAuth()
  if (loading) return <AuthLoading />
  if (!user) return <Navigate to="/login" replace />
  return (
    <Layout>
      <Outlet />
    </Layout>
  )
}

const DevVocabularyVerificationPage = import.meta.env.DEV
  ? lazy(() =>
      import('./dev/VocabularyVerificationPage').then((module) => ({
        default: module.VocabularyVerificationPage,
      })),
    )
  : null

const DevSupabaseReadTestPage = import.meta.env.DEV
  ? lazy(() =>
      import('./dev/SupabaseReadTestPage').then((module) => ({
        default: module.SupabaseReadTestPage,
      })),
    )
  : null

/**
 * 앱 진입점
 * - AuthProvider: 로그인 세션
 * - ServerVocabularyProvider: 서버 읽기 전용 상태. localStorage와 분리
 * - ProgressProvider: 단어장·진도 (localStorage 유지)
 */
function App() {
  return (
    <AuthProvider>
      <ServerVocabularyProvider>
        <ProgressProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              {DevVocabularyVerificationPage && (
                <Route
                  path="/dev/vocabulary-verify"
                  element={
                    <Suspense fallback={null}>
                      <DevVocabularyVerificationPage />
                    </Suspense>
                  }
                />
              )}
              <Route element={<RequireAuth />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/wordbooks" element={<WordBooksPage />} />
                <Route path="/wordbooks/:bookId" element={<WordBookDetailPage />} />
                <Route path="/wordbooks/:bookId/study" element={<StudyPage />} />
                <Route path="/study" element={<LegacyStudyRedirect />} />
                <Route path="/words" element={<WordListPage />} />
                {DevSupabaseReadTestPage && (
                  <Route
                    path="/dev/supabase-read"
                    element={
                      <Suspense fallback={null}>
                        <DevSupabaseReadTestPage />
                      </Suspense>
                    }
                  />
                )}
                <Route path="*" element={<Navigate to="/" replace />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </ProgressProvider>
      </ServerVocabularyProvider>
    </AuthProvider>
  )
}

export default App

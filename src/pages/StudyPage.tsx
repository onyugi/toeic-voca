import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom'
import { StudyComplete } from '../components/StudyComplete'
import { WordCard } from '../components/WordCard'
import { useProgressContext } from '../context/ProgressContext'
import {
  findNextUnmemorized,
  findPrevUnmemorized,
  getUnmemorizedWords,
} from '../utils/studyCycle'

/**
 * 단어장별 미암기 순환 학습 화면
 * - /wordbooks/:bookId/study
 * - 기존 /study 는 App에서 기본 단어장으로 리다이렉트
 */
export function StudyPage() {
  const { bookId = '' } = useParams()
  const [searchParams] = useSearchParams()
  const {
    getWordBook,
    getWordsByBook,
    getBookProgress,
    getBookStats,
    isMemorized,
    markMemorized,
    markUnmemorized,
    getStudyPosition,
    setStudyPosition,
  } = useProgressContext()

  const book = getWordBook(bookId)
  const bookWords = getWordsByBook(bookId)
  const progress = getBookProgress(bookId)
  const stats = getBookStats(bookId)

  const unmemorized = useMemo(
    () => getUnmemorizedWords(bookWords, progress),
    [bookWords, progress],
  )

  const requestedWordId = searchParams.get('word')
  const savedPosition = getStudyPosition(bookId)

  // 시작 단어: URL > 저장된 위치(미암기일 때) > 첫 미암기
  const [currentWordId, setCurrentWordId] = useState<string | null>(() => {
    if (requestedWordId && bookWords.some((w) => w.id === requestedWordId)) {
      return requestedWordId
    }
    if (savedPosition && unmemorized.some((w) => w.id === savedPosition)) {
      return savedPosition
    }
    return unmemorized[0]?.id ?? null
  })

  // 단어장/미암기 목록이 바뀌면 현재 위치 보정
  useEffect(() => {
    if (unmemorized.length === 0) {
      setCurrentWordId(null)
      return
    }

    if (requestedWordId && bookWords.some((w) => w.id === requestedWordId)) {
      setCurrentWordId(requestedWordId)
      return
    }

    setCurrentWordId((prev) => {
      if (prev && unmemorized.some((w) => w.id === prev)) return prev
      if (prev && bookWords.some((w) => w.id === prev)) return prev
      return unmemorized[0].id
    })
  }, [bookId, requestedWordId, unmemorized, bookWords])

  // 학습 위치 저장
  useEffect(() => {
    if (bookId) setStudyPosition(bookId, currentWordId)
  }, [bookId, currentWordId, setStudyPosition])

  if (!book) {
    return <Navigate to="/wordbooks" replace />
  }

  // 단어가 아예 없는 경우
  if (bookWords.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 py-16 text-center">
        <p className="text-muted">이 단어장에 단어가 없습니다.</p>
        <Link
          to={`/wordbooks/${bookId}`}
          className="rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white"
        >
          단어 추가하러 가기
        </Link>
      </div>
    )
  }

  // 미암기 없음 → 학습 완료
  if (unmemorized.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center py-8">
        <StudyComplete
          bookName={book.name}
          totalCount={stats.totalCount}
          memorizedCount={stats.memorizedCount}
          bookId={bookId}
        />
      </div>
    )
  }

  const currentWord =
    bookWords.find((w) => w.id === currentWordId) ?? unmemorized[0]

  const cycleIndex = unmemorized.findIndex((w) => w.id === currentWord.id)
  const displayIndex = cycleIndex >= 0 ? cycleIndex : 0
  const inUnmemorizedCycle = cycleIndex >= 0
  // 미암기가 2개 이상이거나, 현재가 암기 단어(복습)라서 미암기로 이동할 수 있으면 활성
  const canMoveInCycle =
    unmemorized.length > 1 || (!inUnmemorizedCycle && unmemorized.length >= 1)

  const goNextUnmemorized = () => {
    const next = findNextUnmemorized(bookWords, progress, currentWord.id)
    if (next) setCurrentWordId(next.id)
  }

  const goPrevUnmemorized = () => {
    const prev = findPrevUnmemorized(bookWords, progress, currentWord.id)
    if (prev) setCurrentWordId(prev.id)
  }

  const handleMemorize = () => {
    markMemorized(bookId, currentWord.id)
    // 암기 직후 progress는 아직 이전 값일 수 있으므로, 현재 단어를 암기된 것으로 가정해 다음을 찾음
    const nextProgress = { ...progress, [currentWord.id]: true }
    const next = findNextUnmemorized(bookWords, nextProgress, currentWord.id)
    setCurrentWordId(next ? next.id : null)
  }

  return (
    <div className="flex flex-1 flex-col items-center justify-center py-4">
      <div className="mb-6 text-center">
        <p className="text-sm font-semibold text-brand-600">{book.name}</p>
        <h1 className="mt-1 text-2xl font-extrabold text-ink sm:text-3xl">
          단어 학습
        </h1>
      </div>

      <WordCard
        word={currentWord}
        isMemorized={isMemorized(bookId, currentWord.id)}
        onMemorize={handleMemorize}
        onUnmemorize={() => markUnmemorized(bookId, currentWord.id)}
        onPrev={goPrevUnmemorized}
        onNext={goNextUnmemorized}
        onSkip={goNextUnmemorized}
        hasPrev={canMoveInCycle}
        hasNext={canMoveInCycle}
        currentIndex={displayIndex}
        totalCount={unmemorized.length}
        bookTotalCount={bookWords.length}
      />

      <Link
        to={`/wordbooks/${bookId}`}
        className="mt-6 text-sm font-semibold text-muted hover:text-brand-700"
      >
        단어 목록으로
      </Link>
    </div>
  )
}

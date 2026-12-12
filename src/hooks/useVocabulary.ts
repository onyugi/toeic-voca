import { useCallback, useEffect, useMemo, useState } from 'react'
import { DEFAULT_WORD_BOOK_ID } from '../data/defaultWordBook'
import {
  loadAppData,
  saveProgressByBook,
  saveStudyPositionByBook,
  saveWordBooks,
  saveWords,
} from '../storage/appStorage'
import type {
  ProgressByBook,
  ProgressMap,
  StudyPositionByBook,
  Word,
  WordBook,
  WordFilter,
  WordInput,
} from '../types/vocabulary'
import { calcProgressStats } from '../utils/studyCycle'

function createId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

/**
 * 단어장 · 단어 · 진도를 한곳에서 관리하는 훅
 * 변경 시 localStorage에 자동 저장 (UI와 저장 로직 분리)
 */
export function useVocabulary() {
  const initial = useMemo(() => loadAppData(), [])

  const [wordBooks, setWordBooks] = useState<WordBook[]>(initial.wordBooks)
  const [words, setWords] = useState<Word[]>(initial.words)
  const [progressByBook, setProgressByBook] = useState<ProgressByBook>(
    initial.progressByBook,
  )
  const [studyPositionByBook, setStudyPositionByBook] =
    useState<StudyPositionByBook>(initial.studyPositionByBook)

  useEffect(() => {
    saveWordBooks(wordBooks)
  }, [wordBooks])

  useEffect(() => {
    saveWords(words)
  }, [words])

  useEffect(() => {
    saveProgressByBook(progressByBook)
  }, [progressByBook])

  useEffect(() => {
    saveStudyPositionByBook(studyPositionByBook)
  }, [studyPositionByBook])

  // ——— 단어장 CRUD ———

  const createWordBook = useCallback((name: string): WordBook => {
    const trimmed = name.trim()
    const book: WordBook = {
      id: createId(),
      name: trimmed || '새 단어장',
      createdAt: Date.now(),
    }
    setWordBooks((prev) => [...prev, book])
    setProgressByBook((prev) => ({ ...prev, [book.id]: {} }))
    return book
  }, [])

  const renameWordBook = useCallback((bookId: string, name: string) => {
    const trimmed = name.trim()
    if (!trimmed) return
    setWordBooks((prev) =>
      prev.map((book) =>
        book.id === bookId ? { ...book, name: trimmed } : book,
      ),
    )
  }, [])

  const deleteWordBook = useCallback((bookId: string) => {
    // 기본 단어장은 삭제하지 않음
    if (bookId === DEFAULT_WORD_BOOK_ID) return

    setWordBooks((prev) => prev.filter((book) => book.id !== bookId))
    setWords((prev) => prev.filter((word) => word.wordBookId !== bookId))
    setProgressByBook((prev) => {
      const next = { ...prev }
      delete next[bookId]
      return next
    })
    setStudyPositionByBook((prev) => {
      const next = { ...prev }
      delete next[bookId]
      return next
    })
  }, [])

  const getWordBook = useCallback(
    (bookId: string) => wordBooks.find((b) => b.id === bookId),
    [wordBooks],
  )

  // ——— 단어 CRUD ———

  const getWordsByBook = useCallback(
    (bookId: string) => words.filter((w) => w.wordBookId === bookId),
    [words],
  )

  const addWord = useCallback((bookId: string, input: WordInput): Word => {
    const word: Word = {
      id: createId(),
      wordBookId: bookId,
      english: input.english.trim(),
      korean: input.korean.trim(),
      partOfSpeech: input.partOfSpeech.trim(),
      example: input.example.trim(),
      exampleMeaning: input.exampleMeaning.trim(),
    }
    setWords((prev) => [...prev, word])
    return word
  }, [])

  const updateWord = useCallback((wordId: string, input: WordInput) => {
    setWords((prev) =>
      prev.map((word) =>
        word.id === wordId
          ? {
              ...word,
              english: input.english.trim(),
              korean: input.korean.trim(),
              partOfSpeech: input.partOfSpeech.trim(),
              example: input.example.trim(),
              exampleMeaning: input.exampleMeaning.trim(),
            }
          : word,
      ),
    )
  }, [])

  const deleteWord = useCallback((wordId: string) => {
    setWords((prev) => {
      const target = prev.find((w) => w.id === wordId)
      if (target) {
        setProgressByBook((progressPrev) => {
          const bookProgress = { ...(progressPrev[target.wordBookId] ?? {}) }
          delete bookProgress[wordId]
          return { ...progressPrev, [target.wordBookId]: bookProgress }
        })
        setStudyPositionByBook((positionPrev) => {
          if (positionPrev[target.wordBookId] === wordId) {
            return { ...positionPrev, [target.wordBookId]: null }
          }
          return positionPrev
        })
      }
      return prev.filter((w) => w.id !== wordId)
    })
  }, [])

  // ——— 진도 ———

  const getBookProgress = useCallback(
    (bookId: string): ProgressMap => progressByBook[bookId] ?? {},
    [progressByBook],
  )

  const isMemorized = useCallback(
    (bookId: string, wordId: string) =>
      Boolean(progressByBook[bookId]?.[wordId]),
    [progressByBook],
  )

  const markMemorized = useCallback((bookId: string, wordId: string) => {
    setProgressByBook((prev) => ({
      ...prev,
      [bookId]: { ...(prev[bookId] ?? {}), [wordId]: true },
    }))
  }, [])

  const markUnmemorized = useCallback((bookId: string, wordId: string) => {
    setProgressByBook((prev) => ({
      ...prev,
      [bookId]: { ...(prev[bookId] ?? {}), [wordId]: false },
    }))
  }, [])

  const getBookStats = useCallback(
    (bookId: string) => {
      const bookWords = words.filter((w) => w.wordBookId === bookId)
      return calcProgressStats(bookWords, progressByBook[bookId] ?? {})
    },
    [words, progressByBook],
  )

  /** 전체 단어장 통합 진도 */
  const overallStats = useMemo(
    () => calcProgressStats(words, flattenProgress(words, progressByBook)),
    [words, progressByBook],
  )

  const getFilteredWords = useCallback(
    (bookId: string, filter: WordFilter): Word[] => {
      const bookWords = words.filter((w) => w.wordBookId === bookId)
      const progress = progressByBook[bookId] ?? {}
      if (filter === 'memorized') {
        return bookWords.filter((w) => progress[w.id])
      }
      if (filter === 'unmemorized') {
        return bookWords.filter((w) => !progress[w.id])
      }
      return bookWords
    },
    [words, progressByBook],
  )

  // ——— 학습 위치 ———

  const getStudyPosition = useCallback(
    (bookId: string) => studyPositionByBook[bookId] ?? null,
    [studyPositionByBook],
  )

  const setStudyPosition = useCallback(
    (bookId: string, wordId: string | null) => {
      setStudyPositionByBook((prev) => ({ ...prev, [bookId]: wordId }))
    },
    [],
  )

  return {
    wordBooks,
    words,
    progressByBook,
    defaultWordBookId: DEFAULT_WORD_BOOK_ID,
    createWordBook,
    renameWordBook,
    deleteWordBook,
    getWordBook,
    getWordsByBook,
    addWord,
    updateWord,
    deleteWord,
    getBookProgress,
    isMemorized,
    markMemorized,
    markUnmemorized,
    getBookStats,
    overallStats,
    getFilteredWords,
    getStudyPosition,
    setStudyPosition,
    // 홈/기존 화면 호환용 별칭
    totalCount: overallStats.totalCount,
    memorizedCount: overallStats.memorizedCount,
    unmemorizedCount: overallStats.unmemorizedCount,
    progressPercent: overallStats.progressPercent,
  }
}

/** 단어마다 소속 단어장의 암기 여부를 평탄화 (통합 진도용) */
function flattenProgress(
  words: Word[],
  progressByBook: ProgressByBook,
): ProgressMap {
  const map: ProgressMap = {}
  for (const word of words) {
    map[word.id] = Boolean(progressByBook[word.wordBookId]?.[word.id])
  }
  return map
}

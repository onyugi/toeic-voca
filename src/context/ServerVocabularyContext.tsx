import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { useAuth } from './AuthContext'
import {
  getStudyPositions,
  getWordBooks,
  getWordProgress,
  getWords,
  type VocabularyReadError,
} from '../services/vocabularyReadService'
import type {
  ProgressByBook,
  StudyPositionByBook,
  Word,
  WordBook,
} from '../types/vocabulary'

/**
 * 서버에서 읽은 단어장 데이터.
 * localStorage를 쓰는 useVocabulary와 상태를 공유하지 않는다.
 * 이 단계에서는 서버에 저장하지 않는다.
 */

export type AuthInitPhase = 'checking' | 'ready'
export type ServerInitPhase = 'idle' | 'loading' | 'success' | 'error'

interface ServerVocabularyValue {
  authPhase: AuthInitPhase
  serverPhase: ServerInitPhase
  userId: string | null
  wordBooks: WordBook[]
  words: Word[]
  progressByBook: ProgressByBook
  studyPositionByBook: StudyPositionByBook
  error: VocabularyReadError | null
  /** 서버 조회가 성공해 초기 스냅샷이 준비된 상태 */
  serverInitialized: boolean
  /** 초기 스냅샷 이후 사용자가 데이터를 바꾼 상태. 이번 단계에서는 바뀌지 않는다. */
  userEdited: boolean
  /**
   * 서버 저장은 초기화가 끝났고, 그 다음 사용자 변경이 있을 때만 허용한다.
   * 로딩 중·실패·초기 조회 직후에는 false다.
   */
  canPersistToServer: boolean
  noteUserEdit: () => void
}

const EMPTY_PROGRESS: ProgressByBook = {}
const EMPTY_POSITIONS: StudyPositionByBook = {}

const ServerVocabularyContext = createContext<ServerVocabularyValue | null>(null)

export function ServerVocabularyProvider({ children }: { children: ReactNode }) {
  const { loading: authLoading, user } = useAuth()
  const [serverPhase, setServerPhase] = useState<ServerInitPhase>('idle')
  const [wordBooks, setWordBooks] = useState<WordBook[]>([])
  const [words, setWords] = useState<Word[]>([])
  const [progressByBook, setProgressByBook] = useState<ProgressByBook>(EMPTY_PROGRESS)
  const [studyPositionByBook, setStudyPositionByBook] =
    useState<StudyPositionByBook>(EMPTY_POSITIONS)
  const [error, setError] = useState<VocabularyReadError | null>(null)
  const [serverInitialized, setServerInitialized] = useState(false)
  const [userEdited, setUserEdited] = useState(false)

  useEffect(() => {
    if (authLoading) return

    if (!user) {
      setServerPhase('idle')
      setWordBooks([])
      setWords([])
      setProgressByBook(EMPTY_PROGRESS)
      setStudyPositionByBook(EMPTY_POSITIONS)
      setError(null)
      setServerInitialized(false)
      setUserEdited(false)
      return
    }

    let ignore = false
    setServerPhase('loading')
    setWordBooks([])
    setWords([])
    setProgressByBook(EMPTY_PROGRESS)
    setStudyPositionByBook(EMPTY_POSITIONS)
    setError(null)
    setServerInitialized(false)
    setUserEdited(false)

    Promise.all([
      getWordBooks(user.id),
      getWords(user.id),
      getWordProgress(user.id),
      getStudyPositions(user.id),
    ]).then(([books, wordRows, progress, positions]) => {
      if (ignore) return

      const failure = [books, wordRows, progress, positions].find((result) => !result.ok)
      if (failure && !failure.ok) {
        setServerPhase('error')
        setError(failure.error)
        setServerInitialized(false)
        return
      }

      if (books.ok) setWordBooks(books.data)
      if (wordRows.ok) setWords(wordRows.data)
      if (progress.ok) setProgressByBook(progress.data)
      if (positions.ok) setStudyPositionByBook(positions.data)
      setError(null)
      setServerPhase('success')
      setServerInitialized(true)
      setUserEdited(false)
    })

    return () => {
      ignore = true
    }
  }, [authLoading, user])

  const value = useMemo<ServerVocabularyValue>(
    () => ({
      authPhase: authLoading ? 'checking' : 'ready',
      serverPhase,
      userId: user?.id ?? null,
      wordBooks,
      words,
      progressByBook,
      studyPositionByBook,
      error,
      serverInitialized,
      userEdited,
      canPersistToServer: serverInitialized && userEdited,
      noteUserEdit: () => setUserEdited(true),
    }),
    [
      authLoading,
      serverPhase,
      user?.id,
      wordBooks,
      words,
      progressByBook,
      studyPositionByBook,
      error,
      serverInitialized,
      userEdited,
    ],
  )

  return (
    <ServerVocabularyContext.Provider value={value}>
      {children}
    </ServerVocabularyContext.Provider>
  )
}

export function useServerVocabulary() {
  const context = useContext(ServerVocabularyContext)
  if (!context) {
    throw new Error('useServerVocabulary는 ServerVocabularyProvider 안에서만 사용할 수 있습니다.')
  }
  return context
}

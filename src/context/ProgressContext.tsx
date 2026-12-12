import { createContext, useContext, type ReactNode } from 'react'
import { useVocabulary } from '../hooks/useVocabulary'

/** useVocabulary 훅의 반환 타입을 Context로 공유 */
type ProgressContextValue = ReturnType<typeof useVocabulary>

const ProgressContext = createContext<ProgressContextValue | null>(null)

/** 앱 전역에서 단어장·진도를 공유하기 위한 Provider */
export function ProgressProvider({ children }: { children: ReactNode }) {
  const value = useVocabulary()
  return (
    <ProgressContext.Provider value={value}>
      {children}
    </ProgressContext.Provider>
  )
}

/** 하위 컴포넌트에서 단어장·진도 Context를 사용할 때 호출 */
export function useProgressContext() {
  const context = useContext(ProgressContext)
  if (!context) {
    throw new Error('useProgressContext는 ProgressProvider 안에서만 사용할 수 있습니다.')
  }
  return context
}

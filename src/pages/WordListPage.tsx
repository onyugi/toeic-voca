import { Navigate } from 'react-router-dom'
import { useProgressContext } from '../context/ProgressContext'

/**
 * 기존 /words 경로 유지
 * → 기본 TOEIC 단어장 상세로 이동
 */
export function WordListPage() {
  const { defaultWordBookId } = useProgressContext()
  return <Navigate to={`/wordbooks/${defaultWordBookId}`} replace />
}

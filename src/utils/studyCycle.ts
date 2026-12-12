import type { ProgressMap, Word } from '../types/vocabulary'

/** 미암기 단어만 순서대로 반환 */
export function getUnmemorizedWords(
  words: Word[],
  progress: ProgressMap,
): Word[] {
  return words.filter((word) => !progress[word.id])
}

/**
 * 현재 단어 기준 다음 미암기 단어
 * - 뒤에 없으면 앞에서부터 다시 탐색 (순환)
 * - 미암기가 없으면 null
 */
export function findNextUnmemorized(
  words: Word[],
  progress: ProgressMap,
  currentWordId: string | null,
): Word | null {
  const unmemorized = getUnmemorizedWords(words, progress)
  if (unmemorized.length === 0) return null

  if (!currentWordId) return unmemorized[0]

  const currentIndex = unmemorized.findIndex((w) => w.id === currentWordId)
  if (currentIndex === -1) {
    // 현재 단어가 이미 암기됐거나 목록에 없으면 첫 미암기로
    return unmemorized[0]
  }

  const nextIndex = (currentIndex + 1) % unmemorized.length
  return unmemorized[nextIndex]
}

/**
 * 현재 단어 기준 이전 미암기 단어 (순환)
 */
export function findPrevUnmemorized(
  words: Word[],
  progress: ProgressMap,
  currentWordId: string | null,
): Word | null {
  const unmemorized = getUnmemorizedWords(words, progress)
  if (unmemorized.length === 0) return null

  if (!currentWordId) return unmemorized[unmemorized.length - 1]

  const currentIndex = unmemorized.findIndex((w) => w.id === currentWordId)
  if (currentIndex === -1) {
    return unmemorized[unmemorized.length - 1]
  }

  const prevIndex =
    (currentIndex - 1 + unmemorized.length) % unmemorized.length
  return unmemorized[prevIndex]
}

/** 진도 통계 계산 */
export function calcProgressStats(words: Word[], progress: ProgressMap) {
  const totalCount = words.length
  const memorizedCount = words.filter((w) => progress[w.id]).length
  const unmemorizedCount = totalCount - memorizedCount
  const progressPercent =
    totalCount === 0 ? 0 : Math.round((memorizedCount / totalCount) * 100)

  return { totalCount, memorizedCount, unmemorizedCount, progressPercent }
}

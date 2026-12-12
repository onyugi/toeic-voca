import { useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { WordForm } from '../components/WordForm'
import { WordList } from '../components/WordList'
import { useProgressContext } from '../context/ProgressContext'
import type { WordFilter } from '../types/vocabulary'

/** 단어장 상세: 진도 · 단어 CRUD · 학습 이동 */
export function WordBookDetailPage() {
  const { bookId = '' } = useParams()
  const navigate = useNavigate()
  const {
    getWordBook,
    getBookStats,
    getFilteredWords,
    isMemorized,
    markMemorized,
    markUnmemorized,
    addWord,
    updateWord,
    deleteWord,
    words,
  } = useProgressContext()

  const book = getWordBook(bookId)
  const [filter, setFilter] = useState<WordFilter>('all')
  const [showAddForm, setShowAddForm] = useState(false)
  const [editingWordId, setEditingWordId] = useState<string | null>(null)

  if (!book) {
    return <Navigate to="/wordbooks" replace />
  }

  const stats = getBookStats(bookId)
  const filteredWords = getFilteredWords(bookId, filter)
  const editingWord = words.find((w) => w.id === editingWordId) ?? null

  return (
    <div className="mx-auto w-full max-w-2xl py-2">
      <div className="mb-4">
        <Link
          to="/wordbooks"
          className="text-sm font-semibold text-brand-600 hover:text-brand-700"
        >
          ← 단어장 목록
        </Link>
      </div>

      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-ink sm:text-3xl">
            {book.name}
          </h1>
          <p className="mt-2 text-sm text-muted">
            {stats.progressPercent}% · {stats.memorizedCount}/{stats.totalCount}{' '}
            암기
          </p>
        </div>
        <Link
          to={`/wordbooks/${bookId}/study`}
          className="rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-brand-700"
        >
          이 단어장 학습
        </Link>
      </div>

      <div className="mb-6 h-2 overflow-hidden rounded-full bg-brand-100">
        <div
          className="h-full rounded-full bg-brand-600 transition-all"
          style={{ width: `${stats.progressPercent}%` }}
        />
      </div>

      <div className="mb-6">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-ink">
            {editingWord ? '단어 수정' : '단어 추가'}
          </h2>
          {!editingWord && (
            <button
              type="button"
              onClick={() => setShowAddForm((v) => !v)}
              className="text-sm font-semibold text-brand-600"
            >
              {showAddForm ? '폼 닫기' : '단어 추가'}
            </button>
          )}
        </div>

        {(showAddForm || editingWord) && (
          <WordForm
            initialWord={editingWord}
            submitLabel={editingWord ? '수정 저장' : '단어 추가'}
            onSubmit={(input) => {
              if (editingWord) {
                updateWord(editingWord.id, input)
                setEditingWordId(null)
              } else {
                addWord(bookId, input)
                setShowAddForm(false)
              }
            }}
            onCancel={() => {
              setEditingWordId(null)
              setShowAddForm(false)
            }}
          />
        )}
      </div>

      <WordList
        words={filteredWords}
        filter={filter}
        onFilterChange={setFilter}
        isMemorized={(wordId) => isMemorized(bookId, wordId)}
        onSelectWord={(wordId) =>
          navigate(`/wordbooks/${bookId}/study?word=${wordId}`)
        }
        onEditWord={(wordId) => {
          setEditingWordId(wordId)
          setShowAddForm(false)
          window.scrollTo({ top: 0, behavior: 'smooth' })
        }}
        onDeleteWord={(wordId) => {
          if (window.confirm('이 단어를 삭제할까요?')) {
            deleteWord(wordId)
            if (editingWordId === wordId) setEditingWordId(null)
          }
        }}
        onToggleMemorized={(wordId) => {
          if (isMemorized(bookId, wordId)) {
            markUnmemorized(bookId, wordId)
          } else {
            markMemorized(bookId, wordId)
          }
        }}
      />
    </div>
  )
}

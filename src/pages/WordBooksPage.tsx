import { useState, type FormEvent } from 'react'
import { WordBookCard } from '../components/WordBookCard'
import { useProgressContext } from '../context/ProgressContext'

/** 단어장 목록 · 생성 · 이름 수정 · 삭제 */
export function WordBooksPage() {
  const {
    wordBooks,
    createWordBook,
    renameWordBook,
    deleteWordBook,
    getBookStats,
  } = useProgressContext()

  const [newName, setNewName] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')

  const handleCreate = (event: FormEvent) => {
    event.preventDefault()
    if (!newName.trim()) return
    createWordBook(newName)
    setNewName('')
  }

  const startRename = (bookId: string, currentName: string) => {
    setEditingId(bookId)
    setEditName(currentName)
  }

  const submitRename = (event: FormEvent) => {
    event.preventDefault()
    if (!editingId || !editName.trim()) return
    renameWordBook(editingId, editName)
    setEditingId(null)
    setEditName('')
  }

  return (
    <div className="mx-auto w-full max-w-2xl py-2">
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold text-ink sm:text-3xl">단어장</h1>
        <p className="mt-2 text-sm text-muted">
          단어장을 만들고 선택해 학습하세요. 각 단어장의 암기 상태는 독립적입니다.
        </p>
      </div>

      <form
        onSubmit={handleCreate}
        className="mb-6 flex flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row"
      >
        <input
          type="text"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="예: Day 1, 비즈니스 어휘"
          className="flex-1 rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
        />
        <button
          type="submit"
          className="rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700"
        >
          새 단어장 만들기
        </button>
      </form>

      {editingId && (
        <form
          onSubmit={submitRename}
          className="mb-4 flex flex-col gap-2 rounded-2xl border border-brand-200 bg-brand-50 p-4 sm:flex-row"
        >
          <input
            type="text"
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
            className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-brand-500"
            autoFocus
          />
          <button
            type="submit"
            className="rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white"
          >
            저장
          </button>
          <button
            type="button"
            onClick={() => setEditingId(null)}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-muted"
          >
            취소
          </button>
        </form>
      )}

      <div className="space-y-3">
        {wordBooks.map((book) => {
          const stats = getBookStats(book.id)
          return (
            <WordBookCard
              key={book.id}
              book={book}
              totalCount={stats.totalCount}
              memorizedCount={stats.memorizedCount}
              progressPercent={stats.progressPercent}
              onRename={() => startRename(book.id, book.name)}
              onDelete={() => {
                if (
                  window.confirm(
                    `"${book.name}" 단어장과 안의 단어를 모두 삭제할까요?`,
                  )
                ) {
                  deleteWordBook(book.id)
                }
              }}
            />
          )
        })}
      </div>
    </div>
  )
}

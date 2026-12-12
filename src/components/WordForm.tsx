import { useEffect, useState, type FormEvent } from 'react'
import type { Word, WordInput } from '../types/vocabulary'

const EMPTY: WordInput = {
  english: '',
  korean: '',
  partOfSpeech: '',
  example: '',
  exampleMeaning: '',
}

interface WordFormProps {
  /** 수정 모드일 때 기존 단어 */
  initialWord?: Word | null
  submitLabel?: string
  onSubmit: (input: WordInput) => void
  onCancel?: () => void
}

/** 단어 추가/수정 폼 */
export function WordForm({
  initialWord = null,
  submitLabel = '단어 추가',
  onSubmit,
  onCancel,
}: WordFormProps) {
  const [form, setForm] = useState<WordInput>(EMPTY)

  useEffect(() => {
    if (initialWord) {
      setForm({
        english: initialWord.english,
        korean: initialWord.korean,
        partOfSpeech: initialWord.partOfSpeech,
        example: initialWord.example,
        exampleMeaning: initialWord.exampleMeaning,
      })
    } else {
      setForm(EMPTY)
    }
  }, [initialWord])

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (!form.english.trim() || !form.korean.trim()) return
    onSubmit(form)
    if (!initialWord) setForm(EMPTY)
  }

  const field = (
    label: string,
    key: keyof WordInput,
    options?: { required?: boolean; multiline?: boolean },
  ) => (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-muted">
        {label}
        {options?.required ? ' *' : ''}
      </span>
      {options?.multiline ? (
        <textarea
          value={form[key]}
          onChange={(e) => setForm((prev) => ({ ...prev, [key]: e.target.value }))}
          rows={2}
          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-ink outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
        />
      ) : (
        <input
          type="text"
          value={form[key]}
          onChange={(e) => setForm((prev) => ({ ...prev, [key]: e.target.value }))}
          required={options?.required}
          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-ink outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
        />
      )}
    </label>
  )

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4"
    >
      {field('영어 단어', 'english', { required: true })}
      {field('한국어 뜻', 'korean', { required: true })}
      {field('품사', 'partOfSpeech')}
      {field('영어 예문', 'example', { multiline: true })}
      {field('예문 해석', 'exampleMeaning', { multiline: true })}

      <div className="flex flex-col gap-2 pt-1 sm:flex-row">
        <button
          type="submit"
          className="flex-1 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700"
        >
          {submitLabel}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-muted transition hover:bg-slate-50"
          >
            취소
          </button>
        )}
      </div>
    </form>
  )
}

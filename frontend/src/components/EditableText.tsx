import { useState, useRef, useEffect } from 'react'

interface Props {
  value: string
  onSave: (val: string) => void
  multiline?: boolean
  className?: string
}

export default function EditableText({ value, onSave, multiline = false, className = '' }: Props) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(value)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (editing) {
      textareaRef.current?.focus()
      inputRef.current?.focus()
    }
  }, [editing])

  const commit = () => {
    setEditing(false)
    if (draft.trim() !== value) onSave(draft.trim())
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !multiline) {
      e.preventDefault()
      commit()
    }
    if (e.key === 'Escape') {
      setDraft(value)
      setEditing(false)
    }
  }

  const sharedProps = {
    value: draft,
    onChange: (e: React.ChangeEvent<HTMLTextAreaElement | HTMLInputElement>) =>
      setDraft(e.target.value),
    onBlur: commit,
    onKeyDown: handleKeyDown,
    className: `w-full bg-slate-50 border border-slate-300 rounded px-2 py-1 text-sm outline-none focus:border-slate-500 ${className}`,
  }

  if (editing) {
    return multiline ? (
      <textarea ref={textareaRef} rows={3} {...sharedProps} />
    ) : (
      <input ref={inputRef} type="text" {...sharedProps} />
    )
  }

  return (
    <span
      role="button"
      tabIndex={0}
      title="Click to edit"
      onClick={() => { setDraft(value); setEditing(true) }}
      onKeyDown={(e) => e.key === 'Enter' && setEditing(true)}
      className={`cursor-text hover:bg-slate-100 rounded px-1 -mx-1 transition-colors ${className}`}
    >
      {value}
    </span>
  )
}

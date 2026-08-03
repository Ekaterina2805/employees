import { useState, useEffect, useRef } from 'react'

export default function DropdownSearch({
  employees,
  value,
  onChange,
  hasError,
  placeholder = 'Поиск по ФИО...',
}) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const wrapRef = useRef(null)

  useEffect(() => {
    const emp = employees.find((e) => e.id === value)
    setQuery(emp ? emp.full_name_nom : '')
  }, [value, employees])

  useEffect(() => {
    const h = (e) => { if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [])

  const filtered = employees.filter((e) =>
    e.full_name_nom.toLowerCase().includes(query.toLowerCase()),
  )

  function pick(emp) {
    onChange(emp.id)
    setQuery(emp.full_name_nom)
    setOpen(false)
  }

  return (
    <div className="dropdown-wrap" ref={wrapRef}>
      <input
        className={`dropdown-inp${hasError ? ' error' : ''}`}
        value={query}
        placeholder={placeholder}
        autoComplete="off"
        onChange={(e) => { setQuery(e.target.value); setOpen(true); if (!e.target.value) onChange(null) }}
        onFocus={() => setOpen(true)}
      />
      {open && (
        <div className="dropdown-list">
          {filtered.length === 0
            ? <div className="dropdown-empty">Ничего не найдено</div>
            : filtered.map((emp) => (
                <div
                  key={emp.id}
                  className={`dropdown-item${emp.id === value ? ' selected' : ''}`}
                  onMouseDown={() => pick(emp)}
                >
                  {emp.full_name_nom}
                  <div className="dropdown-sub">{emp.position_nom}</div>
                </div>
              ))}
        </div>
      )}
    </div>
  )
}

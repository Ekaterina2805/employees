import { useState, useEffect, useRef, useCallback } from 'react'
import { api, extractError } from '../api'

const EDITABLE = [
  { key: 'full_name_nom', label: 'ФИО (им. п.)' },
  { key: 'position_nom',  label: 'Должность (им. п.)' },
  { key: 'full_name_dat', label: 'ФИО (дат. п.)' },
  { key: 'position_dat',  label: 'Должность (дат. п.)' },
]

export default function Employees({ onToast, onConflict }) {
  const [rows, setRows]       = useState([])
  const [loading, setLoading] = useState(true)
  const [sort, setSort]       = useState({ col: 'full_name_nom', dir: 'asc' })
  const [editCell, setEditCell]   = useState(null)
  const [editValue, setEditValue] = useState('')
  const [showForm, setShowForm]   = useState(false)
  const [form, setForm]           = useState({ full_name_nom: '', full_name_dat: '', position_nom: '', position_dat: '' })
  const [errors, setErrors]       = useState({})
  const [saving, setSaving]       = useState(false)
  const inputRef = useRef(null)

  const load = useCallback(async () => {
    try {
      setLoading(true)
      const data = await api.employees.list()
      setRows(data)
    } catch (e) {
      onToast('error', 'Ошибка загрузки', extractError(e))
    } finally {
      setLoading(false)
    }
  }, [onToast])

  useEffect(() => { load() }, [load])

  const sorted = [...rows].sort((a, b) => {
    if (sort.col === 'is_active') {
      if (a.is_active !== b.is_active) return a.is_active ? -1 : 1
      return a.full_name_nom.localeCompare(b.full_name_nom, 'ru')
    }
    const va = a[sort.col] ?? '', vb = b[sort.col] ?? ''
    return sort.dir === 'asc' ? va.localeCompare(vb, 'ru') : vb.localeCompare(va, 'ru')
  })

  function toggleSort(col) {
    setSort((s) => ({ col, dir: s.col === col ? (s.dir === 'asc' ? 'desc' : 'asc') : 'asc' }))
  }

  function startEdit(id, field, val) {
    setEditCell({ id, field })
    setEditValue(val)
    setTimeout(() => inputRef.current?.focus(), 10)
  }

  async function commitEdit() {
    if (!editCell) return
    const v = editValue.trim()
    if (!v) { onToast('error', 'Поле обязательно', ''); setEditCell(null); return }
    try {
      await api.employees.update(editCell.id, { [editCell.field]: v })
      onToast('success', 'Сохранено', '')
      setEditCell(null)
      load()
    } catch (e) {
      onToast('error', 'Ошибка сохранения', extractError(e))
    }
  }

  async function toggleActive(emp) {
    try {
      await api.employees.update(emp.id, { is_active: !emp.is_active })
      onToast(emp.is_active ? 'warning' : 'success',
        emp.is_active ? 'Сотрудник деактивирован' : 'Сотрудник восстановлен',
        emp.full_name_nom)
      load()
    } catch (e) {
      const err = e?.response?.data
      if (err?.conflicts) {
        onConflict({ title: err.message, name: err.employeeName, conflicts: err.conflicts })
      } else {
        onToast('error', 'Ошибка', extractError(e))
      }
    }
  }

  async function submitForm() {
    const errs = {}
    ;['full_name_nom', 'full_name_dat', 'position_nom', 'position_dat'].forEach((f) => {
      if (!form[f].trim()) errs[f] = true
    })
    if (Object.keys(errs).length) { setErrors(errs); return }
    try {
      setSaving(true)
      await api.employees.create(form)
      onToast('success', 'Сотрудник добавлен', form.full_name_nom)
      setForm({ full_name_nom: '', full_name_dat: '', position_nom: '', position_dat: '' })
      setErrors({}); setShowForm(false); load()
    } catch (e) {
      onToast('error', 'Ошибка создания', extractError(e))
    } finally { setSaving(false) }
  }

  const active = rows.filter((e) => e.is_active).length

  return (
    <>
      <div className="section-header">
        <div>
          <div className="section-title">Сотрудники</div>
          <div className="section-meta">{rows.length} записей · {active} активных</div>
        </div>
      </div>

      {loading ? <Spinner /> : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th onClick={() => toggleSort('id')} className={sort.col === 'id' ? 'sorted' : ''}>
                  ID <i className="sort-icon">{sort.col === 'id' ? (sort.dir === 'asc' ? '↑' : '↓') : '↕'}</i>
                </th>
                {EDITABLE.map((c) => (
                  <th key={c.key} onClick={() => toggleSort(c.key)} className={sort.col === c.key ? 'sorted' : ''}>
                    {c.label} <i className="sort-icon">{sort.col === c.key ? (sort.dir === 'asc' ? '↑' : '↓') : '↕'}</i>
                  </th>
                ))}
                <th style={{ cursor: 'default' }}>Подпись</th>
                <th onClick={() => toggleSort('is_active')} className={sort.col === 'is_active' ? 'sorted' : ''}>
                  Статус <i className="sort-icon">{sort.col === 'is_active' ? (sort.dir === 'asc' ? '↑' : '↓') : '↕'}</i>
                </th>
                <th style={{ width: 100 }} />
              </tr>
            </thead>
            <tbody>
              {sorted.length === 0 && <tr><td colSpan={8} className="empty-cell">Нет сотрудников</td></tr>}
              {sorted.map((emp) => (
                <tr key={emp.id} className={[editCell?.id === emp.id ? 'row-editing' : '', !emp.is_active ? 'row-inactive' : ''].join(' ')}>
                  <td><IdTag id={emp.id} /></td>
                  {EDITABLE.map(({ key }) => (
                    <td key={key}>
                      {editCell?.id === emp.id && editCell?.field === key ? (
                        <input ref={inputRef} className="cell-input" value={editValue}
                          onChange={(e) => setEditValue(e.target.value)}
                          onBlur={commitEdit}
                          onKeyDown={(e) => { if (e.key === 'Enter') commitEdit(); if (e.key === 'Escape') setEditCell(null) }}
                        />
                      ) : (
                        <div className="cell-view" onClick={() => startEdit(emp.id, key, emp[key])}>
                          {emp[key]} <span className="edit-hint">✎</span>
                        </div>
                      )}
                    </td>
                  ))}
                  <td style={{ textAlign: 'center' }}>
                    {emp.signature
                      ? <span style={{ color: 'var(--green)', fontSize: 16 }} title="Подпись есть">✓</span>
                      : <span style={{ color: 'var(--gray-300)' }}>—</span>}
                  </td>
                  <td><StatusBadge active={emp.is_active} /></td>
                  <td>
                    <div className="row-actions">
                      <button
                        className={`btn btn-sm ${emp.is_active ? 'btn-danger' : ''}`}
                        onClick={() => toggleActive(emp)}
                      >
                        {emp.is_active ? 'Убрать' : '↩ Вернуть'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={8} style={{ borderTop: '2px dashed var(--gray-200)' }}>
                  {!showForm ? (
                    <div className="add-trigger" onClick={() => setShowForm(true)}>
                      <PlusIcon /> Добавить сотрудника
                    </div>
                  ) : (
                    <div className="add-form">
                      <div className="add-row-fields">
                        <Field label="ФИО (им. п.) *">
                          <input className={errors.full_name_nom ? 'error' : ''} autoFocus
                            placeholder="Иванов Иван Иванович" value={form.full_name_nom}
                            onChange={(e) => setForm((f) => ({ ...f, full_name_nom: e.target.value }))} />
                        </Field>
                        <Field label="Должность (им. п.) *">
                          <input className={errors.position_nom ? 'error' : ''}
                            placeholder="Генеральный директор" value={form.position_nom}
                            onChange={(e) => setForm((f) => ({ ...f, position_nom: e.target.value }))} />
                        </Field>
                      </div>
                      <div className="add-row-fields">
                        <Field label="ФИО (дат. п.) *">
                          <input className={errors.full_name_dat ? 'error' : ''}
                            placeholder="Иванову Ивану Ивановичу" value={form.full_name_dat}
                            onChange={(e) => setForm((f) => ({ ...f, full_name_dat: e.target.value }))} />
                        </Field>
                        <Field label="Должность (дат. п.) *">
                          <input className={errors.position_dat ? 'error' : ''}
                            placeholder="Генеральному директору" value={form.position_dat}
                            onChange={(e) => setForm((f) => ({ ...f, position_dat: e.target.value }))} />
                        </Field>
                      </div>
                      <div className="add-actions">
                        <button className="btn btn-primary btn-sm" onClick={submitForm} disabled={saving}>
                          {saving ? 'Сохранение...' : 'Сохранить'}
                        </button>
                        <button className="btn btn-sm" onClick={() => { setShowForm(false); setErrors({}) }}>Отмена</button>
                        <span className="add-hint">* обязательные поля</span>
                      </div>
                    </div>
                  )}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </>
  )
}

function Field({ label, children }) {
  return <div className="add-field"><label>{label}</label>{children}</div>
}
function IdTag({ id }) {
  return <span style={{ fontSize: 12, color: 'var(--gray-400)', fontWeight: 600 }}>#{id}</span>
}
function StatusBadge({ active }) {
  return (
    <span className={`status ${active ? 'status-active' : 'status-inactive'}`}>
      <span className="status-dot" />{active ? 'Активный' : 'Неактивный'}
    </span>
  )
}
function Spinner() {
  return <div style={{ padding: 40, textAlign: 'center', color: 'var(--gray-400)' }}>Загрузка...</div>
}
function PlusIcon() {
  return (
    <svg width="15" height="15" fill="none" viewBox="0 0 15 15">
      <circle cx="7.5" cy="7.5" r="6.5" stroke="currentColor" strokeWidth="1.2" />
      <path d="M7.5 4.5v6M4.5 7.5h6" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  )
}

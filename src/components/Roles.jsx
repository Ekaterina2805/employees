import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { api, extractError } from '../api'
import DropdownSearch from './DropdownSearch'

export default function Roles({ onToast }) {
  const [roles, setRoles]         = useState([])
  const [employees, setEmployees] = useState([])
  const [loading, setLoading]     = useState(true)
  const [sort, setSort]           = useState({ col: 'role_name', dir: 'asc' })
  const [editCell, setEditCell]   = useState(null)
  const [editValue, setEditValue] = useState('')
  const [showForm, setShowForm]   = useState(false)
  const [form, setForm]           = useState({ role_name: '', default_employee_id: null })
  const [errors, setErrors]       = useState({})
  const [saving, setSaving]       = useState(false)
  const inputRef = useRef(null)

  const load = useCallback(async () => {
    try {
      setLoading(true)
      const [r, e] = await Promise.all([api.roles.list(), api.employees.list({ is_active: true })])
      setRoles(r); setEmployees(e)
    } catch (e) {
      onToast('error', 'Ошибка загрузки', extractError(e))
    } finally { setLoading(false) }
  }, [onToast])

  useEffect(() => { load() }, [load])

  const sorted = useMemo(() => [...roles].sort((a, b) => {
    if (sort.col === 'is_active') {
      if (a.is_active !== b.is_active) return a.is_active ? -1 : 1
      return a.role_name.localeCompare(b.role_name, 'ru')
    }
    const va = String(a[sort.col] ?? ''), vb = String(b[sort.col] ?? '')
    return sort.dir === 'asc' ? va.localeCompare(vb, 'ru') : vb.localeCompare(va, 'ru')
  }), [roles, sort])

  function toggleSort(col) {
    setSort((s) => ({ col, dir: s.col === col ? (s.dir === 'asc' ? 'desc' : 'asc') : 'asc' }))
  }

  function startEdit(id, val) {
    setEditCell(id); setEditValue(val)
    setTimeout(() => inputRef.current?.focus(), 10)
  }

  async function commitEdit(id) {
    const v = editValue.trim()
    if (!v) { onToast('error', 'Поле обязательно', ''); setEditCell(null); return }
    try {
      await api.roles.update(id, { role_name: v })
      onToast('success', 'Сохранено', ''); setEditCell(null); load()
    } catch (e) {
      onToast('error', 'Ошибка', extractError(e))
    }
  }

  async function toggleActive(role) {
    try {
      await api.roles.update(role.id, { is_active: !role.is_active })
      onToast(role.is_active ? 'warning' : 'success',
        role.is_active ? 'Роль деактивирована' : 'Роль восстановлена', role.role_name)
      if (role.is_active) setShowForm(true) // business rule
      load()
    } catch (e) { onToast('error', 'Ошибка', extractError(e)) }
  }

  async function submitForm() {
    const errs = {}
    if (!form.role_name.trim()) errs.role_name = true
    if (!form.default_employee_id) errs.default_employee_id = true
    if (Object.keys(errs).length) { setErrors(errs); return }
    try {
      setSaving(true)
      await api.roles.create({ role_name: form.role_name.trim(), default_employee_id: form.default_employee_id })
      onToast('success', 'Роль добавлена', form.role_name)
      setForm({ role_name: '', default_employee_id: null }); setErrors({}); setShowForm(false); load()
    } catch (e) { onToast('error', 'Ошибка', extractError(e))
    } finally { setSaving(false) }
  }

  const activeCount = roles.filter((r) => r.is_active).length

  if (loading) return <Spinner />

  return (
    <>
      <div className="section-header">
        <div>
          <div className="section-title">Роли</div>
          <div className="section-meta">{roles.length} записей · {activeCount} активных</div>
        </div>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <SortTh label="ID" col="id" sort={sort} onSort={toggleSort} />
              <SortTh label="Название роли" col="role_name" sort={sort} onSort={toggleSort} />
              <th style={{ cursor: 'default' }}>Сотрудник по умолчанию</th>
              <SortTh label="Статус" col="is_active" sort={sort} onSort={toggleSort} />
              <th style={{ width: 100 }} />
            </tr>
          </thead>
          <tbody>
            {sorted.length === 0 && <tr><td colSpan={5} className="empty-cell">Нет ролей</td></tr>}
            {sorted.map((role) => {
              const emp = role.default_employee
              return (
                <tr key={role.id} className={[editCell === role.id ? 'row-editing' : '', !role.is_active ? 'row-inactive' : ''].join(' ')}>
                  <td><span style={{ fontSize: 12, color: 'var(--gray-400)', fontWeight: 600 }}>#{role.id}</span></td>
                  <td>
                    {editCell === role.id ? (
                      <input ref={inputRef} className="cell-input" value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        onBlur={() => commitEdit(role.id)}
                        onKeyDown={(e) => { if (e.key === 'Enter') commitEdit(role.id); if (e.key === 'Escape') setEditCell(null) }}
                      />
                    ) : (
                      <div className="cell-view" onClick={() => startEdit(role.id, role.role_name)}>
                        {role.role_name} <span className="edit-hint">✎</span>
                      </div>
                    )}
                  </td>
                  <td>
                    {emp ? (
                      <span>{emp.full_name_nom}
                        <span style={{ fontSize: 11, color: 'var(--gray-400)', marginLeft: 6 }}>{emp.position_nom}</span>
                      </span>
                    ) : '—'}
                  </td>
                  <td>
                    <span className={`status ${role.is_active ? 'status-active' : 'status-inactive'}`}>
                      <span className="status-dot" />{role.is_active ? 'Активная' : 'Неактивная'}
                    </span>
                  </td>
                  <td>
                    <div className="row-actions">
                      <button className={`btn btn-sm ${role.is_active ? 'btn-danger' : ''}`} onClick={() => toggleActive(role)}>
                        {role.is_active ? 'Убрать' : '↩ Вернуть'}
                      </button>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={5} style={{ borderTop: '2px dashed var(--gray-200)' }}>
                {!showForm ? (
                  <div className="add-trigger" onClick={() => setShowForm(true)}>
                    <PlusIcon /> Добавить роль
                  </div>
                ) : (
                  <div className="add-form">
                    <div className="add-row-fields">
                      <div className="add-field">
                        <label>Название роли *</label>
                        <input className={errors.role_name ? 'error' : ''} autoFocus
                          placeholder="Директор по маркетингу" value={form.role_name}
                          onChange={(e) => setForm((f) => ({ ...f, role_name: e.target.value }))} />
                      </div>
                      <div className="add-field">
                        <label>Сотрудник по умолчанию *</label>
                        <DropdownSearch employees={employees} value={form.default_employee_id}
                          onChange={(id) => setForm((f) => ({ ...f, default_employee_id: id }))}
                          hasError={!!errors.default_employee_id} />
                      </div>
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
    </>
  )
}

function SortTh({ label, col, sort, onSort }) {
  return (
    <th onClick={() => onSort(col)} className={sort.col === col ? 'sorted' : ''}>
      {label} <i className="sort-icon">{sort.col === col ? (sort.dir === 'asc' ? '↑' : '↓') : '↕'}</i>
    </th>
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

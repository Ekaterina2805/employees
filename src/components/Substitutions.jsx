import { useState, useEffect, useCallback, useMemo } from 'react'
import { api, extractError } from '../api'
import { fmtDate, isCurrentlyActive } from '../utils'
import DropdownSearch from './DropdownSearch'

const EMPTY = { main_employee_id: null, substitute_employee_id: null, start_date: '', end_date: '' }

export default function Substitutions({ onToast }) {
  const [subs, setSubs]           = useState([])
  const [employees, setEmployees] = useState([])
  const [loading, setLoading]     = useState(true)
  const [sort, setSort]           = useState({ col: 'start_date', dir: 'desc' })
  const [showForm, setShowForm]   = useState(false)
  const [form, setForm]           = useState(EMPTY)
  const [errors, setErrors]       = useState({})
  const [saving, setSaving]       = useState(false)

  const load = useCallback(async () => {
    try {
      setLoading(true)
      const [s, e] = await Promise.all([api.substitutions.list(), api.employees.list({ is_active: true })])
      setSubs(s); setEmployees(e)
    } catch (e) { onToast('error', 'Ошибка загрузки', extractError(e))
    } finally { setLoading(false) }
  }, [onToast])

  useEffect(() => { load() }, [load])

  const sorted = useMemo(() => [...subs].sort((a, b) => {
    if (sort.col === 'is_active') {
      if (a.is_active !== b.is_active) return a.is_active ? -1 : 1
    }
    const va = a[sort.col] ?? '', vb = b[sort.col] ?? ''
    if (typeof va === 'boolean') return (va ? -1 : 1)
    return sort.dir === 'asc' ? String(va).localeCompare(String(vb)) : String(vb).localeCompare(String(va))
  }), [subs, sort])

  function toggleSort(col) {
    setSort((s) => ({ col, dir: s.col === col ? (s.dir === 'asc' ? 'desc' : 'asc') : 'asc' }))
  }

  async function toggleActive(sub) {
    try {
      await api.substitutions.update(sub.id, { is_active: !sub.is_active })
      onToast(sub.is_active ? 'warning' : 'success',
        sub.is_active ? 'Замещение деактивировано' : 'Замещение восстановлено', `#${sub.id}`)
      load()
    } catch (e) { onToast('error', 'Ошибка', extractError(e)) }
  }

  async function submitForm() {
    const errs = {}
    if (!form.main_employee_id)       errs.main_employee_id = true
    if (!form.substitute_employee_id) errs.substitute_employee_id = true
    if (!form.start_date)             errs.start_date = true
    if (!form.end_date)               errs.end_date = true
    if (Object.keys(errs).length) { setErrors(errs); return }
    try {
      setSaving(true)
      await api.substitutions.create(form)
      onToast('success', 'Замещение добавлено', `${fmtDate(form.start_date)} → ${fmtDate(form.end_date)}`)
      setForm(EMPTY); setErrors({}); setShowForm(false); load()
    } catch (e) { onToast('error', 'Ошибка', extractError(e))
    } finally { setSaving(false) }
  }

  const activeCount = subs.filter((s) => s.is_active).length

  if (loading) return <Spinner />

  return (
    <>
      <div className="section-header">
        <div>
          <div className="section-title">Замещения</div>
          <div className="section-meta">{subs.length} записей · {activeCount} активных</div>
        </div>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <SortTh label="ID" col="id" sort={sort} onSort={toggleSort} />
              <th style={{ cursor: 'default' }}>Основной сотрудник</th>
              <th style={{ cursor: 'default' }}>Заместитель</th>
              <SortTh label="Период (с → по)" col="start_date" sort={sort} onSort={toggleSort} />
              <SortTh label="Статус" col="is_active" sort={sort} onSort={toggleSort} />
              <th style={{ width: 100 }} />
            </tr>
          </thead>
          <tbody>
            {sorted.length === 0 && <tr><td colSpan={6} className="empty-cell">Нет замещений</td></tr>}
            {sorted.map((sub) => {
              const nowActive = sub.is_active && isCurrentlyActive(sub.start_date, sub.end_date)
              const main  = sub.main_employee
              const subst = sub.substitute_employee
              return (
                <tr key={sub.id} className={!sub.is_active ? 'row-inactive' : ''}>
                  <td><span style={{ fontSize: 12, color: 'var(--gray-400)', fontWeight: 600 }}>#{sub.id}</span></td>
                  <td>{main?.full_name_nom ?? '—'}</td>
                  <td>{subst?.full_name_nom ?? '—'}</td>
                  <td>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      {fmtDate(sub.start_date)}
                      <span style={{ color: 'var(--gray-400)' }}>→</span>
                      {fmtDate(sub.end_date)}
                      {nowActive && <span className="period-now">сейчас</span>}
                    </span>
                  </td>
                  <td>
                    <span className={`status ${sub.is_active ? 'status-active' : 'status-inactive'}`}>
                      <span className="status-dot" />{sub.is_active ? 'Активное' : 'Неактивное'}
                    </span>
                  </td>
                  <td>
                    <div className="row-actions">
                      <button className={`btn btn-sm ${sub.is_active ? 'btn-danger' : ''}`} onClick={() => toggleActive(sub)}>
                        {sub.is_active ? 'Убрать' : '↩ Вернуть'}
                      </button>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={6} style={{ borderTop: '2px dashed var(--gray-200)' }}>
                {!showForm ? (
                  <div className="add-trigger" onClick={() => setShowForm(true)}>
                    <PlusIcon /> Добавить замещение
                  </div>
                ) : (
                  <div className="add-form">
                    <div className="add-row-fields">
                      <div className="add-field">
                        <label>Основной сотрудник *</label>
                        <DropdownSearch employees={employees} value={form.main_employee_id}
                          onChange={(id) => setForm((f) => ({ ...f, main_employee_id: id }))}
                          hasError={!!errors.main_employee_id} />
                      </div>
                      <div className="add-field">
                        <label>Заместитель *</label>
                        <DropdownSearch employees={employees} value={form.substitute_employee_id}
                          onChange={(id) => setForm((f) => ({ ...f, substitute_employee_id: id }))}
                          hasError={!!errors.substitute_employee_id} />
                      </div>
                      <div className="add-field" style={{ minWidth: 140, maxWidth: 160 }}>
                        <label>Дата начала *</label>
                        <input type="date" className={errors.start_date ? 'error' : ''} value={form.start_date}
                          onChange={(e) => setForm((f) => ({ ...f, start_date: e.target.value }))} />
                      </div>
                      <div className="add-field" style={{ minWidth: 140, maxWidth: 160 }}>
                        <label>Дата окончания *</label>
                        <input type="date" className={errors.end_date ? 'error' : ''} value={form.end_date}
                          min={form.start_date || undefined}
                          onChange={(e) => setForm((f) => ({ ...f, end_date: e.target.value }))} />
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

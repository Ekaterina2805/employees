import { useState } from 'react'
import { useToast } from './hooks/useToast'
import Employees from './components/Employees'
import Roles from './components/Roles'
import Substitutions from './components/Substitutions'
import Toasts from './components/Toasts'
import Modal from './components/Modal'

const TABS = [
  { key: 'employees',     label: '👤 Сотрудники' },
  { key: 'roles',         label: '🏷️ Роли' },
  { key: 'substitutions', label: '🔄 Замещения' },
]

export default function App() {
  const [tab, setTab] = useState('employees')
  const [modal, setModal] = useState(null)
  const { toasts, addToast, removeToast } = useToast()

  return (
    <div className="app">
      <header className="topbar">
        <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
          <rect width="22" height="22" rx="6" fill="#2563EB" />
          <path d="M6 11h10M6 7.5h8M6 14.5h6" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
        <span className="topbar-title">Справочник</span>
        <span className="topbar-badge">v1.0</span>
      </header>

      <main className="main">
        <div className="tabs">
          {TABS.map((t) => (
            <button
              key={t.key}
              className={`tab${tab === t.key ? ' active' : ''}`}
              onClick={() => setTab(t.key)}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === 'employees' && (
          <Employees onToast={addToast} onConflict={setModal} />
        )}
        {tab === 'roles' && (
          <Roles onToast={addToast} />
        )}
        {tab === 'substitutions' && (
          <Substitutions onToast={addToast} />
        )}
      </main>

      <Toasts toasts={toasts} onRemove={removeToast} />
      {modal && <Modal {...modal} onClose={() => setModal(null)} />}
    </div>
  )
}

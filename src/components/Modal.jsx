export default function Modal({ title, name, conflicts, onClose }) {
  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true">
        <div className="modal-title">
          <span style={{ color: 'var(--red)' }}>⚠</span> {title}
        </div>
        <div className="modal-body">
          <p>Сотрудник <strong>{name}</strong> используется в следующих записях:</p>
          <div className="modal-conflicts">
            <ul>{conflicts.map((c, i) => <li key={i}>{c}</li>)}</ul>
          </div>
          <p>Сначала внесите изменения в указанные записи.</p>
        </div>
        <div className="modal-footer">
          <button className="btn btn-sm" onClick={onClose}>Закрыть</button>
        </div>
      </div>
    </div>
  )
}

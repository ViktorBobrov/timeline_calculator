export default function CopyLink({ copyState, linkRef, onCopy }) {
  return (
    <div className="share">
      <button type="button" onClick={onCopy}>
        Скопировать ссылку
      </button>
      {copyState === 'copied' && <p>Ссылка скопирована</p>}
      {copyState === 'manual' && (
        <input
          ref={linkRef}
          className="link-field"
          readOnly
          value={window.location.href}
          aria-label="Ссылка на расчёт"
          onFocus={(event) => {
            event.target.select();
          }}
        />
      )}
    </div>
  );
}

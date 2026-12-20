export default function CopyLink({ copyState, linkRef, onCopy, shareUrl }) {
  return (
    <div className="share">
      <span className="visually-hidden" role="status">
        {copyState === 'copied' ? 'Ссылка скопирована' : ''}
      </span>
      <button type="button" onClick={onCopy}>
        Скопировать ссылку
      </button>
      {copyState === 'copied' && <p>Ссылка скопирована</p>}
      {copyState === 'manual' && (
        <input
          ref={linkRef}
          className="link-field"
          readOnly
          value={shareUrl}
          aria-label="Ссылка на расчёт"
          onFocus={(event) => {
            event.target.select();
          }}
        />
      )}
    </div>
  );
}
export default function ThemeSwitcher({ theme, themes, onChange }) {
  return (
    <label className="theme-switch">
      Оформление
      <select
        value={theme}
        onChange={(event) => {
          onChange(event.target.value);
        }}
      >
        {themes.map((item) => (
          <option key={item.id} value={item.id}>
            {item.label}
          </option>
        ))}
      </select>
    </label>
  );
}
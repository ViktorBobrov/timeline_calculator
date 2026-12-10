export const MODE_OPTIONS = [
  { id: 'ru', label: 'Россия' },
  { id: 'by', label: 'Беларусь' },
  { id: 'joint', label: 'Совместные рабочие дни' },
];

export function getModeLabel(id) {
  return MODE_OPTIONS.find((option) => option.id === id)?.label ?? id;
}

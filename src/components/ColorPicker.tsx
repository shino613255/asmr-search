import { TAG_COLORS } from '../domain/colors'
import type { ColorKey } from '../domain/types'
import './ColorPicker.css'

interface Props {
  value: ColorKey
  onChange: (key: ColorKey) => void
}

/** 18色のパレット（6列×3行） */
export function ColorPicker({ value, onChange }: Props) {
  return (
    <div className="color-picker" role="radiogroup" aria-label="色">
      {TAG_COLORS.map((c) => (
        <button
          key={c.key}
          type="button"
          role="radio"
          aria-checked={value === c.key}
          aria-label={c.name}
          title={c.name}
          className={`color-swatch${value === c.key ? ' is-selected' : ''}`}
          style={{ background: c.hex }}
          onClick={() => onChange(c.key)}
        >
          {value === c.key && (
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#111827" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
        </button>
      ))}
    </div>
  )
}

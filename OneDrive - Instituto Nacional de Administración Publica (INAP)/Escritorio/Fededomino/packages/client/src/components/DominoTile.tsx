import React from 'react'

export interface DominoTileProps {
  top: number      // 0-6
  bottom: number   // 0-6
  isSelected?: boolean
  isPlayable?: boolean
  onClick?: () => void
  size?: 'small' | 'medium' | 'large'  // para diferentes contextos
  hidden?: boolean // para fichas de otros jugadores
}

/**
 * Renders a beautiful, responsive domino tile using SVG
 * Pips (dots) are arranged in standard domino pattern
 */
export const DominoTile: React.FC<DominoTileProps> = ({
  top,
  bottom,
  isSelected = false,
  isPlayable = true,
  onClick,
  size = 'medium',
  hidden = false,
}) => {
  // Size configurations (width x height in pixels)
  const sizes = {
    small: { w: 40, h: 60, pip: 4 },
    medium: { w: 60, h: 90, pip: 6 },
    large: { w: 90, h: 135, pip: 9 },
  }

  const config = sizes[size]
  const tileWidth = config.w
  const tileHeight = config.h
  const pipRadius = config.pip / 2
  const halfHeight = tileHeight / 2

  // Standard domino pip positions (3x2 grid per half)
  const getPipPositions = (value: number): Array<[number, number]> => {
    const w = tileWidth / 2
    const h = halfHeight / 2

    const positions: Record<number, Array<[number, number]>> = {
      0: [],
      1: [[w, h]],
      2: [[w - w / 3, h - h / 3], [w + w / 3, h + h / 3]],
      3: [[w - w / 3, h - h / 3], [w, h], [w + w / 3, h + h / 3]],
      4: [
        [w - w / 3, h - h / 3],
        [w + w / 3, h - h / 3],
        [w - w / 3, h + h / 3],
        [w + w / 3, h + h / 3],
      ],
      5: [
        [w - w / 3, h - h / 3],
        [w + w / 3, h - h / 3],
        [w, h],
        [w - w / 3, h + h / 3],
        [w + w / 3, h + h / 3],
      ],
      6: [
        [w - w / 3, h - h / 3],
        [w + w / 3, h - h / 3],
        [w - w / 3, h],
        [w + w / 3, h],
        [w - w / 3, h + h / 3],
        [w + w / 3, h + h / 3],
      ],
    }

    return positions[value] || []
  }

  const topPips = getPipPositions(top)
  const bottomPips = getPipPositions(bottom)

  return (
    <svg
      width={tileWidth}
      height={tileHeight}
      viewBox={`0 0 ${tileWidth} ${tileHeight}`}
      onClick={onClick}
      className={`
        cursor-pointer transition-all duration-200
        ${isSelected ? 'drop-shadow-lg scale-105' : 'drop-shadow'}
        ${isPlayable && !hidden ? 'hover:scale-110 hover:drop-shadow-xl' : 'opacity-60 cursor-not-allowed'}
        ${hidden ? 'opacity-90' : ''}
      `}
      style={{
        userSelect: 'none',
      }}
    >
      {/* Background */}
      <rect
        x="0"
        y="0"
        width={tileWidth}
        height={tileHeight}
        fill={hidden ? '#e5e7eb' : '#f5f5f5'}
        stroke={isSelected ? '#dc2626' : '#d1d5db'}
        strokeWidth="2"
        rx="4"
      />

      {/* Center divider line */}
      <line
        x1="0"
        y1={halfHeight}
        x2={tileWidth}
        y2={halfHeight}
        stroke="#9ca3af"
        strokeWidth="1"
      />

      {/* Top half - pips */}
      {!hidden &&
        topPips.map((pos, idx) => (
          <circle
            key={`top-${idx}`}
            cx={pos[0]}
            cy={pos[1]}
            r={pipRadius}
            fill="#1f2937"
          />
        ))}

      {/* Bottom half - pips */}
      {!hidden &&
        bottomPips.map((pos, idx) => (
          <circle
            key={`bottom-${idx}`}
            cx={pos[0]}
            cy={pos[1] + halfHeight}
            r={pipRadius}
            fill="#1f2937"
          />
        ))}

      {/* Hidden tile - show back pattern */}
      {hidden && (
        <>
          <rect
            x="5"
            y="5"
            width={tileWidth - 10}
            height={tileHeight - 10}
            fill="none"
            stroke="#9ca3af"
            strokeWidth="1"
            strokeDasharray="4"
            rx="2"
          />
          <text
            x={tileWidth / 2}
            y={tileHeight / 2 + 2}
            textAnchor="middle"
            dominantBaseline="middle"
            fontSize={size === 'small' ? '8' : size === 'medium' ? '10' : '14'}
            fill="#9ca3af"
            fontWeight="bold"
          >
            ?
          </text>
        </>
      )}

      {/* Selection indicator */}
      {isSelected && (
        <rect
          x="2"
          y="2"
          width={tileWidth - 4}
          height={tileHeight - 4}
          fill="none"
          stroke="#dc2626"
          strokeWidth="2"
          rx="3"
        />
      )}
    </svg>
  )
}

export default DominoTile

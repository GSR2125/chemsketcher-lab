import React from 'react';

interface RulersProps {
  visible: boolean;
  zoomPercent: number;
}

const MAJOR_STEP_PX_AT_100 = 56; // ~2 cm visual guide interval

export const RulerCorner: React.FC<{ visible: boolean }> = ({ visible }) =>
  visible ? <div className="csl-ruler-corner" title="Canvas scale (cm guide)">cm</div> : null;

export const TopRuler: React.FC<RulersProps> = ({ visible, zoomPercent }) => {
  if (!visible) return null;
  const step = Math.max(24, (MAJOR_STEP_PX_AT_100 * zoomPercent) / 100);
  const count = 40;
  const width = Math.ceil(step * count);

  return (
    <div className="csl-ruler-top" aria-hidden="true">
      <svg width={width} height={22} viewBox={`0 0 ${width} 22`}>
        {Array.from({ length: count }).map((_, i) => {
          const x = i * step;
          return (
            <g key={i}>
              <line x1={x} y1={10} x2={x} y2={22} stroke="#6e8191" strokeWidth="1" />
              <line x1={x + step / 2} y1={15} x2={x + step / 2} y2={22} stroke="#8c9eab" strokeWidth="1" />
              <text x={x + 3} y={9} fontSize="8" fill="#4f6374" fontFamily="monospace">
                {i}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

export const LeftRuler: React.FC<RulersProps> = ({ visible, zoomPercent }) => {
  if (!visible) return null;
  const step = Math.max(24, (MAJOR_STEP_PX_AT_100 * zoomPercent) / 100);
  const count = 30;
  const height = Math.ceil(step * count);

  return (
    <div className="csl-ruler-left" aria-hidden="true">
      <svg width={22} height={height} viewBox={`0 0 22 ${height}`}>
        {Array.from({ length: count }).map((_, i) => {
          const y = i * step;
          return (
            <g key={i}>
              <line x1={10} y1={y} x2={22} y2={y} stroke="#6e8191" strokeWidth="1" />
              <line x1={15} y1={y + step / 2} x2={22} y2={y + step / 2} stroke="#8c9eab" strokeWidth="1" />
              <text x={2} y={y + 8} fontSize="7.5" fill="#4f6374" fontFamily="monospace">
                {i}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

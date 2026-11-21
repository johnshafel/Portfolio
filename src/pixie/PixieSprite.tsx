import { memo } from 'react';

// 16 × 18 sprite (spec §7.1)
const MATRIX = [
  '....KKKKKKKK....',
  '...KhhHHHHHHK...',
  '..KhHHHHHHHHHK..',
  '..KHHHHHHHHHHK..',
  '.GKHSSSSSSSSHKG.',
  '.GKSSEESSEESSKG.',
  '.GKSSEESSEESSKG.',
  '.GKSSSSSSSSSSKG.',
  '..KsSSSMMSSSsKg.',
  '...KssssssssKg..',
  '....KKKKKKKK....',
  '..KKTTTTTTTTKK..',
  '.KTWTTTTTTTTTtK.',
  '.KTWTTTggTTTTtK.',
  'KSKTTTTTTTTTTKSK',
  '...KttttttttK...',
  '...KPPPKKPPPK...',
  '...KBBBK.KBBBK..',
];

const PALETTE: Record<string, string> = {
  K: '#1B1A2E',
  H: '#3B2D5C',
  h: '#5E4B8B',
  S: '#F6C29B',
  s: '#D9956C',
  E: '#1B1A2E',
  M: '#7A2A1A',
  G: '#5BE3A3',
  g: '#5BE3A3',
  T: 'var(--accent)',
  t: '#3A2F8F',
  W: '#A79CFF',
  P: '#2E2A48',
  B: '#F4EFE6',
};

type Props = {
  /** cell size in px */
  cell?: number;
  talking?: boolean;
  /** idle bob + 3D turn + ground shadow */
  idle?: boolean;
  className?: string;
};

function PixieSpriteBase({ cell = 9, talking = false, idle = true, className = '' }: Props) {
  const tiny = cell <= 3;
  const shade = tiny ? undefined : 'inset -2px -2px 0 rgba(0,0,0,.22), inset 2px 2px 0 rgba(255,255,255,.25)';
  const cells: JSX.Element[] = [];
  MATRIX.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      if (ch === '.') {
        cells.push(<span key={`${x}-${y}`} />);
        return;
      }
      let color = PALETTE[ch]!;
      if (tiny && ch === 'K') color = '#E9E6FF'; // light outline at 3px so it reads on the dark launcher
      cells.push(
        <span
          key={`${x}-${y}`}
          className={ch === 'E' ? 'px-eye' : ch === 'M' ? 'px-mouth' : undefined}
          style={{ backgroundColor: color, boxShadow: shade }}
        />,
      );
    }),
  );

  const sprite = (
    <div
      className={talking ? 'talking' : undefined}
      style={{
        display: 'grid',
        gridTemplateColumns: `repeat(16, ${cell}px)`,
        gridAutoRows: `${cell}px`,
        filter: tiny ? undefined : 'drop-shadow(5px 5px 0 rgba(0,0,0,.35))',
      }}
    >
      {cells}
    </div>
  );

  if (!idle) return <div className={className} aria-hidden="true">{sprite}</div>;

  return (
    <div className={`pixie-stage inline-flex flex-col items-center ${className}`} aria-hidden="true">
      <div className="pixie-bob">
        <div className="pixie-turn">{sprite}</div>
      </div>
      <div
        className="pixie-shadow bg-black"
        style={{ width: cell * 11, height: Math.max(3, cell), marginTop: cell * 0.9 }}
      />
    </div>
  );
}

export const PixieSprite = memo(PixieSpriteBase);

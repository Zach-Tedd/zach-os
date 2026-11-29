import { motion } from 'framer-motion';
import { forwardRef } from 'react';
import type { Block } from '../core/blocks';
import { areaById } from '../core/areas';

/** A unique artwork made from your real week: one ring per day, arcs where work was done. */
export const Fingerprint = forwardRef<SVGSVGElement, { days: string[]; blocks: Block[]; size?: number }>(function Fingerprint({ days, blocks, size = 300 }, ref) {
  const C = 150;
  const arcs: { d: string; color: string; w: number; key: string }[] = [];
  days.forEach((date, di) => {
    const r = 46 + di * 14;
    blocks.filter((b) => b.date === date && b.status === 'done' && b.areaId !== 'rest').forEach((b) => {
      const a0 = ((b.start - 240) / 1200) * Math.PI * 2 - Math.PI / 2;
      const a1 = ((b.start + b.duration - 240) / 1200) * Math.PI * 2 - Math.PI / 2;
      const p = (a: number) => `${C + r * Math.cos(a)} ${C + r * Math.sin(a)}`;
      arcs.push({ d: `M ${p(a0)} A ${r} ${r} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${p(a1)}`, color: areaById(b.areaId).color, w: 6 + Math.min(4, b.duration / 40), key: b.id });
    });
  });
  const total = arcs.length;
  return (
    <svg ref={ref} viewBox="0 0 300 300" width={size} height={size} role="img" aria-label={`Week fingerprint with ${total} completed blocks`} xmlns="http://www.w3.org/2000/svg">
      <rect width="300" height="300" rx="28" fill="#0E0F11" />
      {days.map((_, di) => <circle key={di} cx={C} cy={C} r={46 + di * 14} fill="none" stroke="#1C1E21" strokeWidth="1" />)}
      {arcs.map((a, i) => (
        <motion.path key={a.key} d={a.d} stroke={a.color} strokeWidth={a.w} strokeLinecap="round" fill="none"
          initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 0.95 }} transition={{ duration: 0.6, delay: i * 0.015 }} />
      ))}
      <circle cx={C} cy={C} r="30" fill="#0E0F11" />
      <text x={C} y={C - 2} textAnchor="middle" fill="#F2F2EF" fontFamily="Space Grotesk, sans-serif" fontSize="20" fontWeight="700">{total}</text>
      <text x={C} y={C + 14} textAnchor="middle" fill="#9A9B96" fontFamily="Inter, sans-serif" fontSize="8">blocks done</text>
      <text x="150" y="288" textAnchor="middle" fill="#5F625F" fontFamily="Inter, sans-serif" fontSize="8">Zach OS · week fingerprint</text>
    </svg>
  );
});

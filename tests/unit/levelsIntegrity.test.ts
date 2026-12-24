import { describe, expect, it } from 'vitest';
import { buildProceduralPatrol } from '@/ai/sectorGenerator';
import { kindForChar } from '@/data/legend';
import { CAMPAIGN } from '@/levels/worlds';
import { PUZZLES } from '@/story/puzzles';
import { CHAPTERS, ENDING_COMMON, ENDING_WHOLE, ENDING_WITHHELD } from '@/story/story';
import type { LevelDef } from '@/types';

function auditLevelGeometry(lvl: LevelDef): string[] {
  const issues: string[] = [];
  const h = lvl.map.length;
  const w = lvl.map[0]?.length ?? 0;

  const kind = (x: number, y: number) => {
    if (y < 0 || y >= h || x < 0 || x >= w) return 'oob';
    return kindForChar(lvl, lvl.map[y][x]) ?? 'empty';
  };

  const ps = lvl.playerStart;
  if (kind(ps.x, ps.y) !== 'empty') {
    issues.push(`${lvl.id}: playerStart (${ps.x},${ps.y}) is not on empty tile`);
  }
  if (!['solid', 'oneway', 'breakable'].includes(kind(ps.x, ps.y + 1))) {
    issues.push(`${lvl.id}: playerStart (${ps.x},${ps.y}) has no ground directly below`);
  }

  for (const [i, obj] of (lvl.objects ?? []).entries()) {
    const x = Math.round(obj.x);
    const y = Math.round(obj.y);
    const at = kind(x, y);
    const below = kind(x, y + 1);

    // Triggers are invisible zones that span a whole column, walls included,
    // and things may be hidden inside walls that are only painted on.
    if (at !== 'empty' && at !== 'phantom' && obj.type !== 'trigger') {
      issues.push(`${lvl.id}: objects[${i}] (${obj.type} at ${x},${y}) overlaps ${at} tile`);
    }

    if (
      ['enemy.walker', 'enemy.sentry', 'boss.warden', 'console', 'checkpoint', 'goal'].includes(
        obj.type,
      )
    ) {
      if (!['solid', 'oneway', 'breakable'].includes(below)) {
        issues.push(`${lvl.id}: objects[${i}] (${obj.type} at ${x},${y}) is floating (${below})`);
      }
    }

    if (obj.type === 'goal' && (kind(x, y - 1) !== 'empty' || kind(x, y - 2) !== 'empty')) {
      issues.push(`${lvl.id}: goal at (${x},${y}) lacks 3-tile vertical clearance`);
    }

    if (obj.type === 'checkpoint' && kind(x, y - 1) !== 'empty') {
      issues.push(`${lvl.id}: checkpoint at (${x},${y}) lacks 2-tile vertical clearance`);
    }

    if (obj.type === 'platform.moving') {
      const dx = Number(obj.dx ?? 0);
      const dy = Number(obj.dy ?? 0);
      const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) * 2));
      for (let s = 0; s <= steps; s++) {
        const px = obj.x + (dx * s) / steps;
        const py = Math.round(obj.y + (dy * s) / steps);
        for (const off of [-1, 0, 1]) {
          const tx = Math.round(px + off);
          const k = kind(tx, py);
          if (k === 'solid' || k === 'breakable') {
            issues.push(
              `${lvl.id}: moving platform (${obj.x},${obj.y}) clips ${k} at (${tx},${py})`,
            );
          }
        }
      }
    }
  }

  return issues;
}

describe('campaign and procedural level geometry integrity', () => {
  it('places every object, platform sweep, checkpoint, and goal cleanly across all 10 chapters', () => {
    const campaign = CAMPAIGN;
    expect(campaign).toHaveLength(10);

    for (const lvl of campaign) {
      expect(auditLevelGeometry(lvl)).toEqual([]);
      const objects = lvl.objects ?? [];
      expect(objects.filter((o) => o.type === 'fragment')).toHaveLength(3);
      expect(objects.filter((o) => o.type === 'checkpoint').length).toBeGreaterThanOrEqual(1);
      expect(objects.filter((o) => o.type === 'goal')).toHaveLength(1);
    }
  });

  it('gives every chapter a complete script and its own look', () => {
    expect(CHAPTERS.map((c) => c.id)).toEqual(CAMPAIGN.map((l) => l.id));
    for (const c of CHAPTERS) {
      for (const text of [c.name, c.place, c.briefing, c.objective])
        expect(text.length, c.id).toBeGreaterThan(3);
      expect(c.intro.length, c.id).toBeGreaterThan(1);
      // The last chapter closes with one of the two endings instead.
      if (c.id !== 'ch10') expect(c.outro.length, c.id).toBeGreaterThan(1);
      expect(c.evidence, c.id).toHaveLength(3);
    }
    for (const part of [ENDING_COMMON, ENDING_WHOLE, ENDING_WITHHELD])
      expect(part.length).toBeGreaterThan(1);
    expect(new Set(CAMPAIGN.map((l) => l.theme)).size).toBe(10);
  });

  it('only uses puzzles that exist and can be solved', () => {
    const used = CAMPAIGN.flatMap((l) =>
      (l.objects ?? []).flatMap((o) => (o.puzzle ? [String(o.puzzle)] : [])),
    );
    expect(new Set(used)).toEqual(new Set(Object.keys(PUZZLES)));
    for (const p of Object.values(PUZZLES)) {
      if (p.kind === 'deduction')
        for (const q of p.questions) expect(q.options[q.answer]).toBeDefined();
      if (p.kind === 'order') {
        expect([...p.shuffled].sort((a, b) => a - b)).toEqual(p.shuffled.map((_, i) => i));
        expect(p.shuffled).not.toEqual(p.shuffled.map((_, i) => i));
      }
    }
  });

  it('places every object and platform cleanly across procedural sector seeds', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const sector = buildProceduralPatrol('rooftops', seed * 97);
      expect(auditLevelGeometry(sector)).toEqual([]);
    }
  });
});

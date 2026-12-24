import type { Page } from '@playwright/test';
import { PUZZLES } from '../../src/story/puzzles';

/** One complete, honest route through every chapter, evidence included. */
type Run = (fn: (bot: any) => unknown) => Promise<any>;
export type Route = (run: Run, solve: (puzzleId: string) => Promise<void>) => Promise<void>;

export async function solvePuzzle(page: Page, id: string, choice = 'whole'): Promise<void> {
  const puzzle = PUZZLES[id];
  const tick = (n = 4) =>
    page.evaluate((count) => {
      for (let i = 0; i < count; i++) (window as any).bot.raw();
    }, n);
  await tick();
  await page.locator('.puzzle').waitFor({ timeout: 5000 });
  switch (puzzle.kind) {
    case 'dials':
      for (const [i, value] of puzzle.target.entries())
        await page.locator(`#dial-${i}`).fill(String(value));
      break;
    case 'tones':
      for (const [r, round] of puzzle.rounds.entries()) {
        await page.locator('.puzzle-note', { hasText: `Round ${r + 1}` }).waitFor();
        await page.locator('.puzzle-note', { hasText: 'Your turn' }).waitFor({ timeout: 10_000 });
        for (const tone of round) await page.locator(`[data-tone="${tone}"]`).click();
      }
      break;
    case 'deduction':
      for (const q of puzzle.questions) {
        await page.locator('.puzzle h2', { hasText: q.ask }).waitFor();
        await page.locator(`[data-answer="${q.answer}"]`).click();
      }
      break;
    case 'order': {
      const order = [...puzzle.shuffled];
      for (let want = 0; want < order.length; want++) {
        const at = order.indexOf(want);
        if (at === want) continue;
        await page.locator('.reel').nth(want).click();
        await page.locator('.reel').nth(at).click();
        [order[want], order[at]] = [order[at], order[want]];
      }
      await page.locator('[data-id="check"]').click();
      break;
    }
    case 'choice':
      await page.locator(`[data-choice="${choice}"]`).click();
  }
  await page.waitForTimeout(1250);
  await tick();
}

export const ROUTES: Record<string, Route> = {
  async ch01(run, solve) {
    await run((b) => {
      b.hop(8.5, { from: 6, y: 11 });
      b.hop(20, { from: 15, dbl: true, y: 12 });
      b.sense(true);
      b.hop(23.4, { from: 22, y: 12 });
      b.sense(false);
      b.hop(26.5, { from: 24, y: 10 });
      b.go(30);
      b.hop(39, { from: 31, dbl: true, dash: true, y: 13 });
      b.go(41.8);
      b.lunge(1);
      b.sense(true);
      b.hop(49, { from: 48, y: 13 });
      b.sense(false);
      b.go(51.8);
      b.swing(63, { y: 11 });
      b.auto(true);
      b.go(76);
      b.auto(false);
      b.go(78);
      b.face(1);
      b.quill();
      b.wait(900);
      b.auto(true);
      b.go(87);
      b.wait(1500);
      b.auto(false);
      b.hop(91.5, { from: 88, y: 8 });
      b.hop(99.5, { from: 94, dbl: true, y: 5 });
      b.sense(true);
      b.wait(300);
      b.hop(100, { y: 5 });
      b.sense(false);
      b.go(106);
      b.use();
    });
    await solve('transmitter');
    await run((b) => {
      b.wait(600);
      b.finish(115.6);
    });
  },

  async ch02(run, solve) {
    await run((b) => {
      b.auto(true);
      b.hop(9, { from: 6, dbl: true, y: 10 });
      b.hop(15, { from: 12, dbl: true, y: 7 });
      b.hop(21, { from: 18, dbl: true, y: 4 });
      b.sense(true);
      b.go(24);
      b.sense(false);
      b.hop(34.5, { from: 27, dbl: true, y: 13 });
      b.go(38.6);
      b.lunge(1);
      b.sense(true);
      b.go(45);
      b.go(48.6);
      b.sense(false);
      b.lunge(1);
      b.clear('lane');
      b.wait(600);
      b.go(72);
      b.charge();
      b.sense(true);
      b.hop(75, { from: 73, dbl: true, y: 10 });
      b.hop(81, { from: 77, dbl: true, y: 7 });
      b.hop(87, { from: 83, dbl: true, y: 4 });
      b.wait(200);
      b.sense(false);
      b.wait(1200);
      b.go(99);
      b.use();
    });
    await solve('lockedRoom');
    await run((b) => {
      b.finish(108);
    });
  },

  async ch03(run) {
    await run((b) => {
      b.go(11);
      b.face(1);
      b.quill();
      b.wait(700);
      b.hop(21, { from: 18.4, dbl: true, y: 11 });
      b.sense(true);
      b.hop(21, { dbl: true, y: 11 });
      b.sense(false);
      b.go(25.5);
      b.face(1);
      b.quill();
      b.wait(700);
      b.go(34);
      b.ride({ at: [37.5, 13], from: 34.8, x: 38 });
      b.leave({ near: 41, to: 45.5, y: 13 });
      b.auto(true);
      b.go(46);
      b.wait(2500);
      b.hop(54, { from: 51, dbl: true, y: 9 });
      b.hop(61, { from: 57, dbl: true, y: 7 });
      b.sense(true);
      b.wait(250);
      b.hop(63, { from: 62, y: 7 });
      b.sense(false);
      b.go(65);
      b.wait(1500);
      b.go(79);
      b.auto(false);
      b.go(81.4);
      b.face(1);
      b.quill();
      b.wait(800);
      b.go(82);
      b.use();
      b.go(99);
      b.go(100.2);
      b.swing(112.6, { dbl: true, y: 13 });
      // Landing can end in a step back. Face the guard again, or his lantern
      // finds a turned back whenever his beat brings him this way.
      b.auto(true);
      b.face(1);
      b.wait(2500);
      b.go(121);
      b.auto(false);
      b.face(1);
      b.quill();
      b.wait(800);
      b.go(128.6);
      b.lunge(1);
      b.sense(true);
      b.go(132);
      b.go(132.6);
      b.sense(false);
      b.lunge(1);
      b.finish(138);
    });
  },

  async ch04(run, solve) {
    await run((b) => {
      for (const x of [13, 21, 30]) {
        b.go(x - 1.5);
        b.lunge(1);
      }
      b.auto(true);
      b.go(43);
      b.launch(46, 1);
      b.fly(41, { y: 6 });
      b.sense(true);
      b.go(30);
      b.sense(false);
      b.go(11);
      b.auto(false);
      b.use();
    });
    await solve('toneLock');
    await run((b) => {
      b.auto(true);
      b.hop(51.5, { from: 42.6, dbl: true, y: 6 });
      for (const x of [62, 69]) {
        b.go(x - 1.5);
        b.lunge(1);
      }
      b.patrolTo(86);
      b.auto(false);
      b.go(87);
      b.use();
      b.go(92.5);
      b.until(() => (b as any).ground(), 3000, 'dropping to the lower ward');
      b.auto(true);
      b.face(-1);
      b.go(82);
      b.wait(1500);
      b.sense(true);
      b.hop(70, { from: 71.5, y: 13 });
      b.sense(false);
      b.go(100);
      b.go(105.6);
      b.lunge(1);
      b.sense(true);
      b.patrolTo(109);
      b.hop(110, { y: 13 });
      b.sense(false);
      b.patrolTo(116);
      b.go(116.5);
      b.lunge(1);
      b.finish(125);
    });
  },

  async ch05(run) {
    await run((b) => {
      b.auto(true);
      b.hop(10, { from: 7, dbl: true, y: 56 });
      b.hop(21, { from: 17, dbl: true, y: 52 });
      b.hop(32, { from: 28, dbl: true, y: 48 });
      b.sense(true);
      b.go(36);
      b.sense(false);
      b.go(31.4);
      b.face(-1);
      b.swing(18, { at: [25, 43], y: 44 });
      b.go(11);
      b.hop(23, { from: 19, dbl: true, y: 40 });
      b.hop(32, { from: 28, dbl: true, y: 37 });
      b.hop(31, { from: 35, dbl: true, y: 34 });
      b.go(21.5);
      b.lunge(-1);
      b.sense(true);
      b.go(15);
      b.sense(false);
      b.go(7);
      b.launch(5, -1);
      b.fly(11, { y: 28 });
      b.go(19);
      b.swing(28.5, { at: [23, 22], y: 23 });
      b.go(32);
      b.swing(39, { at: [37, 17], y: 19 });
      b.hop(33.5, { from: 38, dbl: true, y: 16 });
      b.sense(true);
      b.hop(39.5, { from: 34, dbl: true, y: 13 });
      b.wait(150);
      b.sense(false);
      b.hop(33.5, { from: 38, y: 16 });
      b.hop(24.5, { from: 29, dbl: true, y: 13 });
      b.hop(16.5, { from: 20, dbl: true, y: 11 });
      b.finish(5);
    });
  },

  async ch06(run, solve) {
    await run((b) => {
      b.go(7);
      b.ride({ at: [10, 64.5], from: 7, x: 10 });
      b.leave({ top: 57, to: 15.2, y: 56 });
      for (const x of [20, 27]) {
        b.go(x - 1.5);
        b.lunge(1);
      }
      b.go(32);
      b.swing(30, { at: [34, 48], y: 50 });
      b.go(26);
      b.sense(true);
      b.auto(true);
      b.patrolTo(18);
      b.hop(18, { y: 50 });
      b.sense(false);
      b.patrolTo(7);
      b.auto(false);
      b.hop(4.5, { from: 7, dbl: true, y: 47 });
      b.hop(8.5, { from: 5, dbl: true, y: 43 });
      b.auto(true);
      b.wait(1500);
      b.go(21);
      b.use();
    });
    await solve('architect');
    await run((b) => {
      b.wait(600);
      b.go(32);
      b.ride({ at: [35, 42.5], from: 32.2, x: 35 });
      b.leave({ top: 38, to: 31, y: 37 });
      b.go(29);
      for (const x of [25, 19, 13]) {
        b.go(x + 1.5);
        b.lunge(-1);
      }
      b.sense(true);
      b.hop(9.8, { from: 10, y: 37 });
      b.sense(false);
      b.hop(5.5, { from: 9, dbl: true, y: 34 });
      b.hop(9.5, { from: 6, dbl: true, y: 31 });
      b.go(13);
      b.charge();
      b.swing(22, { at: [17, 25], y: 25, dbl: true });
      b.go(25);
      b.swing(34, { at: [30, 20], y: 21 });
      b.charge(98);
      b.sense(true);
      b.hop(35.8, { from: 35, dbl: true, y: 21 });
      b.hop(29.2, { from: 33, dbl: true, y: 18 });
      b.hop(22.2, { from: 26, dbl: true, y: 15 });
      b.hop(16.5, { from: 20, dbl: true, y: 12 });
      b.sense(false);
      b.finish(7);
    });
  },

  async ch07(run) {
    await run((b) => {
      b.auto(true);
      b.clear('a');
      b.go(12);
      b.hop(15, { from: 12, y: 10 });
      b.hop(21.5, { from: 18, dbl: true, y: 7 });
      b.sense(true);
      b.go(23);
      b.sense(false);
      b.go(35.6);
      b.lunge(1);
      b.sense(true);
      b.go(40);
      b.go(41.6);
      b.sense(false);
      b.lunge(1);
      b.hop(50.5, { from: 47, dbl: true, y: 12 });
      b.hop(55, { from: 51, y: 13 });
      b.clear('b');
      b.go(77);
      b.auto(false);
      b.charge();
      b.sense(true);
      b.hop(77.4, { from: 76, dbl: true, y: 9 });
      b.hop(81.5, { from: 78, dbl: true, y: 6 });
      b.go(85);
      b.hop(86, { y: 6 });
      b.sense(false);
      b.go(97);
      b.until(() => (b as any).ground(), 2000, 'dropping');
      b.go(98.2);
      b.go(104.5);
      b.warden();
      b.wait(1800);
      b.finish(139);
    });
  },

  async ch08(run, solve) {
    await run((b) => {
      b.train(213, [43.5, 98, 172]);
      b.wait(300);
      b.go(213);
      b.use();
    });
    await solve('timeline');
    await run((b) => {
      b.finish(225);
    });
  },

  async ch09(run) {
    await run((b) => {
      b.auto(true);
      b.hop(22, { from: 14, dbl: true, y: 13 });
      b.sense(true);
      b.wait(600);
      b.go(31);
      b.sense(false);
      b.go(43.8);
      b.charge();
      b.sense(true);
      b.hop(47.5, { from: 44, y: 12 });
      b.hop(53, { from: 49, y: 10 });
      b.hop(60, { from: 55, dbl: true, y: 13 });
      b.sense(false);
      b.clearNear(4000);
      b.hop(63, { from: 60, y: 10 });
      b.hop(69, { from: 65, y: 7 });
      b.sense(true);
      b.go(70);
      b.wait(100);
      b.sense(false);
      b.patrolTo(79.8);
      b.auto(false);
      b.swing(93.2, { dbl: true, y: 13 });
      b.go(95);
      b.charge();
      b.sense(true);
      b.hop(97, { dbl: true, y: 9 });
      b.hop(93.4, { from: 96, dbl: true, y: 6 });
      b.wait(150);
      b.sense(false);
      b.wait(800);
      b.charge();
      b.go(103);
      b.encore();
      b.wait(1800);
      b.finish(136);
    });
  },

  async ch10(run, solve) {
    await run((b) => {
      b.hop(19.5, { from: 16, dbl: true, y: 40 });
      b.go(21.8);
      b.ride({ at: [26, 41], from: 22, x: 26, dbl: true });
      b.leave({ top: 35.5, to: 30, y: 34 });
      for (const x of [35, 40]) {
        b.go(x - 1.5);
        b.lunge(1);
      }
      b.sense(true);
      b.hop(43, { from: 42.4, y: 34 });
      b.sense(false);
      b.auto(true);
      b.swing(52, { at: [48, 28], y: 29 });
      b.wait(1200);
      b.auto(false);
      b.charge();
      b.sense(true);
      b.hop(47, { from: 51, dbl: true, y: 25 });
      b.hop(41, { from: 45, dbl: true, y: 22 });
      b.hop(35, { from: 39, dbl: true, y: 20 });
      b.auto(true);
      b.go(28.4);
      b.sense(false);
      b.wait(800);
      b.go(35.8);
      b.swing(46.5, { at: [41, 14], y: 19 });
      b.go(49);
      b.sense(true);
      b.wait(300);
      b.hop(55, { from: 54, dbl: true, y: 19 });
      b.sense(false);
      b.auto(false);
      b.conductor();
      b.wait(1800);
      b.go(95);
      b.use();
    });
    await solve('broadcast');
    await run((b) => {
      b.finish(101);
    });
  },
};

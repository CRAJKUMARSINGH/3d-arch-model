import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const learn = readFileSync(new URL('../public/learn.html', import.meta.url), 'utf8');

// Every written unit — Module 0 orientation plus the 19 counted lessons — carries
// one figure. A learner with the audio muted still gets the diagram, so the figure
// lives inside the .unit block, not beside the player.
const units = [...learn.matchAll(/<div class="unit">([\s\S]*?)<\/div>/g)].map((m) => m[1]);
const lessons = [...learn.matchAll(/<article class="lesson"[^>]*data-lesson="([^"]+)"/g)].map((m) => m[1]);

test('the nineteen lessons still render with their written units', () => {
  assert.equal(lessons.length, 19, 'expected the 19 counted lessons');
  assert.equal(units.length, 20, 'expected Module 0 plus the 19 lessons');
});

test('every written unit carries exactly one figure', () => {
  units.forEach((unit, i) => {
    const figures = unit.match(/<figure class="fig">/g) ?? [];
    assert.equal(figures.length, 1, `unit ${i + 1} needs exactly one figure`);
  });
});

test('every figure is an accessible inline svg with a caption', () => {
  for (const unit of units) {
    const figure = /<figure class="fig">([\s\S]*?)<\/figure>/.exec(unit)?.[1] ?? '';
    assert.ok(figure, 'a figure has no body');
    assert.match(figure, /<svg\b/, 'a figure has no inline svg');
    assert.match(figure, /role="img"/, 'the svg must declare its role');
    assert.match(figure, /aria-label="[^"]+"/, 'the svg must carry a label');
    assert.match(figure, /<figcaption>[\s\S]*?<\/figcaption>/, 'the figure must caption itself');
    assert.ok(!/<img\b/.test(figure), 'figures are drawn, not loaded');
    assert.ok(!/<script\b/.test(figure), 'figures ship no script');
  }
});

test('the lesson figures number twenty in all', () => {
  assert.equal((learn.match(/<figure class="fig">/g) ?? []).length, 20);
});

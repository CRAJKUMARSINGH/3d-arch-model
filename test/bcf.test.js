import test from 'node:test';
import assert from 'node:assert/strict';
import { buildBcf, guidFor } from '../server/lib/bcf.js';
import { unzip } from '../server/lib/zip.js';

const EXCEPTIONS = [
  { id: 'C-1', service: 'MEP-00001', host: 'ARCH-00003', serviceType: 'duct', hostType: 'beam', at: { x: 1000, y: 2000, z: 2500 }, severity: 'hard', depth: 300, reason: 'ladder exhausted' },
  { id: 'C-2', service: 'MEP-00004', host: 'STR-00002', serviceType: 'pipe', hostType: 'column', at: { x: 5000, y: 6000, z: 2400 }, severity: 'hard', depth: 150, reason: 'no net progress' }
];

const textOf = (files, name) => files.find((f) => f.name === name)?.data.toString('utf8');

test('the report is a bcfzip carrying a version file', () => {
  const files = unzip(buildBcf(EXCEPTIONS));
  assert.ok(files.some((f) => f.name === 'bcf.version'), 'a BCF must carry bcf.version');
});

// Week 2 gate: every open exception appears exactly once.
test('every open exception becomes exactly one topic', () => {
  const files = unzip(buildBcf(EXCEPTIONS));
  const markups = files.filter((f) => f.name.endsWith('markup.bcf'));
  assert.equal(markups.length, EXCEPTIONS.length, 'one topic per open exception');

  const ids = markups.map((m) => m.data.toString('utf8').match(/<Title>([^<]+)<\/Title>/)[1]);
  assert.deepEqual([...ids].sort(), EXCEPTIONS.map((e) => e.id).sort());
  assert.equal(new Set(ids).size, ids.length, 'no exception appears twice');
});

test('every topic folder carries its markup and a viewpoint', () => {
  const files = unzip(buildBcf(EXCEPTIONS));
  for (const e of EXCEPTIONS) {
    const guid = guidFor(e.id);
    assert.ok(files.some((f) => f.name === `${guid}/markup.bcf`), `${e.id} needs a markup`);
    assert.ok(files.some((f) => f.name === `${guid}/viewpoint.bcfv`), `${e.id} needs a viewpoint`);
  }
});

test('the viewpoint marks the clash location', () => {
  const files = unzip(buildBcf(EXCEPTIONS));
  const bcfv = textOf(files, `${guidFor('C-1')}/viewpoint.bcfv`);
  assert.ok(bcfv.includes('<CameraViewPoint>'), 'the viewpoint needs a camera point');
  // 1000 mm east, 2000 mm north → 1.000 m, 2.000 m in the format's metre units.
  assert.ok(bcfv.includes('1.000') && bcfv.includes('2.000'), `the camera must sit on the clash: ${bcfv}`);
});

test('the export is deterministic', () => {
  assert.equal(buildBcf(EXCEPTIONS).equals(buildBcf(EXCEPTIONS)), true);
});

test('an empty report is still a valid bcfzip', () => {
  const files = unzip(buildBcf([]));
  assert.equal(files.filter((f) => f.name.endsWith('markup.bcf')).length, 0);
  assert.ok(files.some((f) => f.name === 'bcf.version'));
});

test('a guid is stable, unique and well-formed', () => {
  const g = guidFor('C-1');
  assert.match(g, /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
  assert.equal(guidFor('C-1'), g, 'the same id must seed the same guid');
  assert.notEqual(guidFor('C-2'), g);
});

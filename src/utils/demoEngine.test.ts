import assert from 'node:assert/strict';
import test from 'node:test';
import {
  HARP_NOTES,
  INSTRUMENTS,
  INSTRUMENT_LIST,
  MARIMBA_NOTES,
  SITAR_NOTES,
  THEREMIN_NOTES,
} from '../data/instruments';
import { SAMPLE_DEMOS, getInstructionPreviewStep } from '../data/sampleDemos';
import {
  DEFAULT_DEMO_SPEED,
  clampStepIndex,
  computeDemoVisualPose,
  computeScaledDelayMs,
  sampleHandAlongTrajectory,
} from './demoEngine';

test('all 9 instruments are registered with complete metadata and scale tables', () => {
  assert.equal(INSTRUMENT_LIST.length, 9);
  const expectedIds = [
    'guitar',
    'tabla',
    'drums',
    'piano',
    'handpan',
    'harp',
    'marimba',
    'theremin',
    'sitar',
  ] as const;

  for (const id of expectedIds) {
    assert.ok(INSTRUMENTS[id], `Missing metadata for ${id}`);
    assert.ok(INSTRUMENTS[id].gestures.length >= 2, `Expected >=2 gestures for ${id}`);
    assert.ok(SAMPLE_DEMOS[id] && SAMPLE_DEMOS[id].length === 2, `Expected 2 demos for ${id}`);
  }

  assert.equal(HARP_NOTES.length, 12);
  assert.equal(MARIMBA_NOTES.length, 8);
  assert.equal(THEREMIN_NOTES.length, 8);
  assert.equal(SITAR_NOTES.length, 8);
});

test('sample demos use unhurried learner-friendly spacing (>= 800ms base, >= 1000ms at default 0.75x)', () => {
  assert.equal(DEFAULT_DEMO_SPEED, 0.75);

  for (const inst of INSTRUMENT_LIST) {
    for (const demo of SAMPLE_DEMOS[inst.id]) {
      assert.ok(demo.steps.length >= 5, `Demo ${demo.id} should have at least 5 steps`);
      for (let i = 1; i < demo.steps.length; i++) {
        const baseGap = demo.steps[i].delayMs - demo.steps[i - 1].delayMs;
        assert.ok(
          baseGap >= 800,
          `Demo ${demo.id} step ${i} base gap ${baseGap}ms is too fast (expected >= 800ms)`
        );
        const scaledGap =
          computeScaledDelayMs(demo.steps[i].delayMs, DEFAULT_DEMO_SPEED) -
          computeScaledDelayMs(demo.steps[i - 1].delayMs, DEFAULT_DEMO_SPEED);
        assert.ok(
          scaledGap >= 1050,
          `Demo ${demo.id} step ${i} default 0.75x gap ${scaledGap}ms should be >= 1050ms`
        );
      }
    }
  }
});

test('speed scaling slows down timings accurately', () => {
  assert.equal(computeScaledDelayMs(0, 0.5), 0);
  assert.equal(computeScaledDelayMs(1000, 1), 1000);
  assert.equal(computeScaledDelayMs(1000, 0.75), 1333);
  assert.equal(computeScaledDelayMs(1000, 0.5), 2000);
});

test('computeDemoVisualPose produces valid normalized teacher hand trajectories for every step of all 9 instruments', () => {
  for (const inst of INSTRUMENT_LIST) {
    for (const demo of SAMPLE_DEMOS[inst.id]) {
      for (const step of demo.steps) {
        const pose = computeDemoVisualPose(inst.id, step.action);
        for (const hand of [pose.left, pose.right]) {
          assert.ok(hand.x >= 0 && hand.x <= 1, `${demo.id} hand.x out of range`);
          assert.ok(hand.y >= 0 && hand.y <= 1, `${demo.id} hand.y out of range`);
          assert.ok(hand.startX >= 0 && hand.startX <= 1, `${demo.id} startX out of range`);
          assert.ok(hand.startY >= 0 && hand.startY <= 1, `${demo.id} startY out of range`);

          const mid = sampleHandAlongTrajectory(hand, 0.5);
          assert.ok(mid.x >= 0 && mid.x <= 1);
          assert.ok(mid.y >= 0 && mid.y <= 1);
        }
        assert.ok(pose.left.active || pose.right.active, `${demo.id} step ${step.label} should activate at least one hand`);
      }
    }

    // Also verify instruction preview steps resolve cleanly
    for (let g = 0; g < inst.gestures.length; g++) {
      const preview = getInstructionPreviewStep(inst.id, g);
      assert.ok(preview.label.length > 0);
      assert.ok(preview.leftCue.length > 0 && preview.rightCue.length > 0);
    }
  }
});

test('clampStepIndex safely clamps step navigation', () => {
  assert.equal(clampStepIndex(-2, 6), 0);
  assert.equal(clampStepIndex(3, 6), 3);
  assert.equal(clampStepIndex(99, 6), 5);
  assert.equal(clampStepIndex(2, 0), 0);
});

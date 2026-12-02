import assert from 'node:assert/strict';
import test from 'node:test';
import { runEvaluationSuite } from './suite.js';

test('runs every case even when an individual case fails', async () => {
  const testCases = Array.from({ length: 10 }, (_, index) => ({
    id: `tc-${index + 1}`,
    name: `Test case ${index + 1}`,
  }));
  const attempted: string[] = [];

  const errors = await runEvaluationSuite(testCases, async (id) => {
    attempted.push(id);
    if (id === 'tc-7') throw new Error('Temporary model error');
    return { id };
  });

  assert.deepEqual(attempted, testCases.map(({ id }) => id));
  assert.deepEqual(errors, { 'tc-7': 'Temporary model error' });
});

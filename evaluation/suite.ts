export interface EvaluationSuiteCase {
  id: string;
  name: string;
}

export async function runEvaluationSuite(
  testCases: readonly EvaluationSuiteCase[],
  runCase: (testCaseId: string) => Promise<unknown>,
): Promise<Record<string, string>> {
  const errors: Record<string, string> = {};

  for (const testCase of testCases) {
    try {
      await runCase(testCase.id);
    } catch (error) {
      errors[testCase.id] = error instanceof Error ? error.message : String(error);
    }
  }

  return errors;
}

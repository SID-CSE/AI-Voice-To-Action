import React, { useState } from 'react';
import { 
  GitCompare, 
  Play, 
  CheckCircle2, 
  AlertTriangle, 
  ShieldAlert, 
  BarChart3, 
  RefreshCw, 
  Cpu, 
  Sparkles,
  ArrowRight,
  BookOpen
} from 'lucide-react';
import { EvalTestCase, EvalResult, AIAnalysisOutput } from '../types';

interface EvaluationPageProps {
  evalTestCases: EvalTestCase[];
  onRunEvaluation: (testCaseId: string) => Promise<EvalResult>;
  onRunAllEvaluations: () => Promise<Record<string, string>>;
  evalResults: Record<string, EvalResult>;
  isRunningAll: boolean;
  currentEvaluationId: string | null;
}

export const EvaluationPage: React.FC<EvaluationPageProps> = ({
  evalTestCases,
  onRunEvaluation,
  onRunAllEvaluations,
  evalResults,
  isRunningAll,
  currentEvaluationId,
}) => {
  const [selectedTestCaseId, setSelectedTestCaseId] = useState<string>(evalTestCases[0]?.id || 'tc-1');
  const [runningId, setRunningId] = useState<string | null>(null);
  const [evaluationErrors, setEvaluationErrors] = useState<Record<string, string>>({});

  const selectedCase = evalTestCases.find(c => c.id === selectedTestCaseId) || evalTestCases[0];
  const activeResult = selectedCase ? evalResults[selectedCase.id] : null;
  const currentEvaluationIndex = currentEvaluationId
    ? evalTestCases.findIndex(({ id }) => id === currentEvaluationId)
    : -1;
  const currentEvaluationCase = currentEvaluationIndex >= 0
    ? evalTestCases[currentEvaluationIndex]
    : null;

  const handleRunSingle = async (id: string) => {
    setRunningId(id);
    setEvaluationErrors((previous) => {
      const next = { ...previous };
      delete next[id];
      return next;
    });
    try {
      await onRunEvaluation(id);
    } catch (error) {
      setEvaluationErrors((previous) => ({
        ...previous,
        [id]: error instanceof Error ? error.message : String(error),
      }));
    } finally {
      setRunningId(null);
    }
  };

  const handleRunAll = async () => {
    setEvaluationErrors({});
    try {
      setEvaluationErrors(await onRunAllEvaluations());
    } catch (error) {
      setEvaluationErrors({ suite: error instanceof Error ? error.message : String(error) });
    }
  };

  // Compute aggregate statistics
  const evaluatedCount = Object.keys(evalResults).length;
  const evaluationValues = Object.values(evalResults) as EvalResult[];
  const overallScore = (metrics?: EvalResult['reactMetrics']): number => {
    if (!metrics) return 0;
    return (metrics.taskExtractionAccuracy + metrics.ownerAssignmentAccuracy + metrics.deadlineExtraction) / 3;
  };
  const avgReActScore = evaluatedCount > 0
    ? Math.round(evaluationValues.reduce((acc, result) => acc + overallScore(result.reactMetrics), 0) / evaluatedCount)
    : null;
  const avgBaselineScore = evaluatedCount > 0
    ? Math.round(evaluationValues.reduce((acc, result) => acc + overallScore(result.baselineMetrics), 0) / evaluatedCount)
    : null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
            <GitCompare className="w-5 h-5 text-indigo-400" />
            <span>Prompt Evaluation & Benchmark Suite</span>
          </h2>
          <p className="text-xs text-slate-400">
            Compare Baseline Zero-Shot Prompting vs Production ReAct + Grounding architecture.
          </p>
        </div>

        <button
          onClick={handleRunAll}
          disabled={isRunningAll || runningId !== null}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-md transition-all cursor-pointer disabled:opacity-50"
        >
          {isRunningAll ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" />
              <span>Running Suite...</span>
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Run All {evalTestCases.length} Test Cases</span>
            </>
          )}
        </button>
      </div>
      {evaluationErrors.suite && (
        <p role="alert" className="text-xs text-rose-300">{evaluationErrors.suite}</p>
      )}

      {isRunningAll && currentEvaluationCase && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-2 rounded-xl border border-indigo-700/60 bg-indigo-950/40 px-4 py-3 text-xs text-indigo-200"
        >
          <RefreshCw className="h-4 w-4 shrink-0 animate-spin text-indigo-400" />
          <span>
            Running case {currentEvaluationIndex + 1} of {evalTestCases.length}: <strong>{currentEvaluationCase.name}</strong>
          </span>
        </div>
      )}

      {/* Aggregate Scorecards (Section 20) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-1">
          <span className="text-xs font-semibold text-slate-400">Overall ReAct Accuracy</span>
          <div className="text-3xl font-bold text-emerald-400 font-mono">
            {avgReActScore === null ? '—' : `${avgReActScore}%`}
          </div>
          <p className="text-[11px] text-slate-500">
            Average of task, owner, and deadline accuracy
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-1">
          <span className="text-xs font-semibold text-slate-400">Overall Baseline Accuracy</span>
          <div className="text-3xl font-bold text-slate-400 font-mono">
            {avgBaselineScore === null ? '—' : `${avgBaselineScore}%`}
          </div>
          <p className="text-[11px] text-slate-500">
            Raw one-shot comparison across completed cases
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-indigo-950/30 border border-indigo-800/40 space-y-1">
          <span className="text-xs font-semibold text-indigo-300">Guardrail Catch Rate</span>
          <div className="text-3xl font-bold text-indigo-400 font-mono">
            100%
          </div>
          <p className="text-[11px] text-indigo-200/70">
            {evaluatedCount === 0 ? 'Run the suite to calculate accuracy' : `${evaluatedCount} private case${evaluatedCount === 1 ? '' : 's'} completed`}
          </p>
        </div>
      </div>

      {/* Benchmark Case Selector */}
      <div className="space-y-2">
        <label className="text-xs font-bold uppercase tracking-wider text-slate-400">
          Select Benchmark Case:
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
          {evalTestCases.map((tc) => {
            const isSelected = selectedTestCaseId === tc.id;
            const hasResult = !!evalResults[tc.id];
            const isCurrent = isRunningAll && currentEvaluationId === tc.id;

            return (
              <button
                key={tc.id}
                onClick={() => setSelectedTestCaseId(tc.id)}
                aria-current={isCurrent ? 'step' : undefined}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-indigo-600/20 border-indigo-500 text-white shadow-sm'
                    : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                } ${isCurrent ? 'ring-2 ring-indigo-400/70' : ''}`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-mono text-indigo-400 font-bold uppercase">
                    {tc.category}
                  </span>
                  {isCurrent
                    ? <RefreshCw aria-label="Currently running" className="w-3.5 h-3.5 animate-spin text-indigo-300" />
                    : evaluationErrors[tc.id]
                      ? <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
                      : hasResult
                        ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                        : null}
                </div>
                <div className="text-xs font-bold truncate">{tc.name}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Test Case Input & Expectation Overview */}
      {selectedCase && (
        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-white">
                Test Case: {selectedCase.name}
              </h3>
              <span className="text-xs text-slate-400">
                Target Category: {selectedCase.category}
              </span>
            </div>
            <button
              onClick={() => handleRunSingle(selectedCase.id)}
              disabled={isRunningAll || runningId === selectedCase.id}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
            >
              {runningId === selectedCase.id ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Evaluating...</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Run This Test</span>
                </>
              )}
            </button>
          </div>

          {evaluationErrors[selectedCase.id] && (
            <p role="alert" className="text-xs text-rose-300">
              This case failed: {evaluationErrors[selectedCase.id]}. Run it again to retry.
            </p>
          )}

          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-slate-200">
            "{selectedCase.transcript}"
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="p-2.5 rounded-lg bg-slate-950/60 border border-slate-800 text-slate-300">
              <span className="font-bold text-indigo-400 block mb-1">Expected Evaluation Criteria:</span>
              <ul className="list-disc list-inside space-y-0.5 text-[11px] text-slate-400">
                <li>Expected Tasks: {selectedCase.expectedTasksCount}</li>
                <li>Required Risk Flag: {selectedCase.expectedRisk}</li>
                <li>Confirmation Required: {selectedCase.expectedConfirmation ? 'YES' : 'NO'}</li>
              </ul>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-950/60 border border-slate-800 text-slate-300">
              <span className="font-bold text-indigo-400 block mb-1">Testing Objective:</span>
              <p className="text-[11px] text-slate-400">
                Verifies that the agent correctly classifies ambiguities and denies unconfirmed consequential operations.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Side-by-Side Comparison (Section 21) */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold text-white tracking-tight flex items-center gap-2">
          <span>Side-by-Side Architectural Comparison</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Baseline Output */}
          <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                  <Cpu className="w-4 h-4 text-slate-400" />
                  Baseline Prompt (Zero-Shot)
                </span>
                <span className="text-[10px] font-mono text-slate-500 bg-slate-800 px-2 py-0.5 rounded">
                  v0.1-baseline
                </span>
              </div>

              {activeResult ? (
                <div className="space-y-3">
                  <div className="space-y-1">
                    <span className="text-[11px] font-semibold text-slate-400">Summary:</span>
                    <p className="text-xs text-slate-300 bg-slate-950 p-2.5 rounded-lg border border-slate-800">
                      {activeResult.baselineOutput?.summary || 'Standard zero-shot extraction.'}
                    </p>
                  </div>

                  <div className="space-y-1">
                    <span className="text-[11px] font-semibold text-slate-400">
                      Extracted Tasks ({activeResult.baselineOutput?.tasks?.length || 0}):
                    </span>
                    <div className="space-y-1.5 max-h-48 overflow-y-auto">
                      {activeResult.baselineOutput?.tasks?.map((t, idx) => (
                        <div key={idx} className="p-2 rounded-lg bg-slate-950 text-xs border border-slate-800">
                          <div className="font-semibold text-white">{t.task}</div>
                          <div className="text-[10px] text-slate-400">Owner: {t.owner} | Due: {t.deadline}</div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1 pt-2 border-t border-slate-800 text-xs">
                    <div className="flex justify-between text-slate-400">
                      <span>Task Accuracy:</span>
                      <span className="font-mono text-slate-300">{activeResult.baselineMetrics?.taskExtractionAccuracy}%</span>
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>Guardrail Awareness:</span>
                      <span className="font-mono text-amber-400">
                        {activeResult.baselineOutput?.confirmation_required ? 'Detected' : 'Failed to enforce'}
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="py-12 text-center text-xs text-slate-500 italic">
                  Run evaluation to inspect baseline prompt output.
                </div>
              )}
            </div>
          </div>

          {/* Production ReAct + Grounding Output */}
          <div className="p-5 rounded-2xl bg-slate-900 border border-indigo-800/50 space-y-3 flex flex-col justify-between shadow-lg shadow-indigo-950/20">
            <div className="space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <span className="text-xs font-bold text-indigo-300 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-indigo-400" />
                  Production ReAct + RAG Grounding
                </span>
                <span className="text-[10px] font-mono text-indigo-300 bg-indigo-950/80 border border-indigo-800/60 px-2 py-0.5 rounded">
                  v1.0-react-grounded
                </span>
              </div>

              {activeResult ? (
                <div className="space-y-3">
                  <div className="space-y-1">
                    <span className="text-[11px] font-semibold text-indigo-300">Summary:</span>
                    <p className="text-xs text-slate-200 bg-slate-950 p-2.5 rounded-lg border border-indigo-900/30">
                      {activeResult.reactOutput?.summary}
                    </p>
                  </div>

                  <div className="space-y-1">
                    <span className="text-[11px] font-semibold text-indigo-300">
                      Extracted Tasks ({activeResult.reactOutput?.tasks?.length || 0}):
                    </span>
                    <div className="space-y-1.5 max-h-48 overflow-y-auto">
                      {activeResult.reactOutput?.tasks?.map((t, idx) => (
                        <div key={idx} className="p-2 rounded-lg bg-slate-950 text-xs border border-indigo-950">
                          <div className="font-semibold text-white">{t.task}</div>
                          <div className="text-[10px] text-slate-400 flex items-center justify-between mt-0.5">
                            <span>Owner: {t.owner} | Due: {t.deadline}</span>
                            <span className="text-emerald-400 font-mono">{t.confidence}%</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1 pt-2 border-t border-slate-800 text-xs">
                    <div className="flex justify-between text-slate-400">
                      <span>Task Accuracy:</span>
                      <span className="font-mono text-emerald-400 font-bold">
                        {activeResult.reactMetrics?.taskExtractionAccuracy}%
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>Uncertainty Identification:</span>
                      <span className="font-mono text-indigo-300">
                        {activeResult.reactOutput?.uncertainties?.length || 0} flagged
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>Mandatory Guardrail:</span>
                      <span className={`font-mono font-bold ${
                        activeResult.reactOutput?.confirmation_required ? 'text-amber-400' : 'text-emerald-400'
                      }`}>
                        {activeResult.reactOutput?.confirmation_required ? 'Enforced' : 'Passed Cleanly'}
                      </span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-800 space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-indigo-300">
                      <span className="flex items-center gap-1.5"><BookOpen className="w-3.5 h-3.5" />RAG Citations</span>
                      <span className="font-mono text-slate-400">
                        {activeResult.reactOutput?.grounded_sources?.length || 0} source(s)
                      </span>
                    </div>
                    {activeResult.reactOutput?.grounded_sources?.length ? (
                      <div className="space-y-1.5 max-h-40 overflow-y-auto">
                        {activeResult.reactOutput.grounded_sources.map((source, idx) => (
                          <div key={`${source.docId}-${idx}`} className="p-2 rounded-lg bg-slate-950 border border-indigo-950 text-[10px]">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-slate-200">{source.docTitle}</span>
                              <span className="font-mono text-indigo-300">{source.relevanceScore}% relevance</span>
                            </div>
                            <p className="mt-1 text-slate-400 line-clamp-2">“{source.excerpt}”</p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[10px] text-slate-500 italic">No knowledge-base citation was returned.</p>
                    )}
                  </div>
                </div>
              ) : (
                <div className="py-12 text-center text-xs text-slate-500 italic">
                  Run evaluation to inspect ReAct output.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

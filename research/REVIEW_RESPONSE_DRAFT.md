# Draft Point-by-Point Response to Reviewer

**Status:** This is a response draft grounded in the current repository. It distinguishes verified facts from manuscript changes and new experiments still required. Do not submit it as though the proposed manuscript edits or held-out rerun have already been completed.

## 1. Clarify the dataset partition

**Response.** The 500 records are labeled `train` (282 records), `validation` (91), and `test` (127) in `research/data/actionflow_annotated_pilot_500.json`. Those counts are record counts, not counts of meetings. The paper and the dataset labels describe the assignment as meeting-level, but a check of the records' `source.meetingId` values finds meeting IDs shared across the labeled partitions: 5 between train/validation, 9 between train/test, and 8 between validation/test. Therefore the current assignment is **not** a leakage-free meeting-level split.

The saved comparison conditions report scores over all 500 records (500/500 scored), rather than separately reporting train, validation, and test performance. The documented validation-threshold search uses the 91 validation-labeled records, but this does not make the aggregate 500-record results a held-out evaluation. Since the full dataset has been scored across multiple conditions and the split labels are not group-disjoint, we cannot claim that the current 127-record subset is a genuinely untouched test set.

The full-500 comparisons were used as paired, exploratory development/ablation measurements over the same examples. That explains the historical choice, but it is not a sound basis for a final generalization claim. We will label the existing full-500 results as development-set comparisons and avoid presenting them as held-out test results. Before making confirmatory claims, we will create a meeting-disjoint split (preferably with a new set of held-out meetings not used during prompt or threshold development), freeze prompts and scoring rules, and report test results separately. The split-generation procedure and meeting-level overlap check should be included in the paper or supplement.

**Suggested manuscript clarification:** “The 282/91/127 counts are record counts assigned to development, validation, and test labels. The existing experiment table pools all 500 records and is exploratory; it is not an independent test estimate. Because meeting IDs cross the current labels, we do not claim meeting-level holdout performance from these results.”

## 2. Clarify the ten evaluation cases

**Response.** We agree that the two evaluation sets must be distinguished explicitly. The ten handcrafted cases in `server/evaluation.ts` are **application-level regression tests** for the product's evaluation workflow and safety behaviors. They are not a research benchmark and are not the source of the reported AMI metrics. The separate 500-record annotated AMI corpus is used by the offline experimental runner and saved experiment outputs.

**Suggested manuscript clarification:** “The ten synthetic cases are application-level regression tests only. Offline experimental results use the separate 500-record AMI-derived dataset; the synthetic cases are not included in those research metrics.”

## Follow-up: pilot size and condition labels

The manuscript should describe **100 pilot records**, not a single 50-record pilot: the repository contains two distinct 50-record subsets, with separate manifests and annotation histories. Together they contain 27 action-positive records; the 400-record expansion contains 203, giving 500 records and 230 action-positive records overall. The first 50-record subset is single-annotator/lower-confidence; the second action-rich subset has 35 independently adjudicated disagreement rows and other records with a primary annotation. The current final-paper dataset table omits the second 50-record subset and should be corrected to show both pilots plus the 400-record expansion.

The 47% ReAct result is **not** “ReAct with no safety guardrails.” Its result metadata says `ablation: no-safety` and the workflow suffix is `guardrails`: the safety prompt instruction was ablated, while evidence-validation/guardrail post-processing remained enabled. The condition should be labeled **“ReAct + guardrails (safety-prompt ablation)”**. The launcher associated with this result configures evidence/task overlap thresholds `0.70`/`0.25`; however, the historical result JSON did not save those values, so the exact attribution is launcher-based, not independently recorded in that result. The runner has now been updated to persist thresholds and post-processing configuration for new runs.

The tracked final paper and the tracked earlier draft both show three authors, and the repository does not identify the additional author from the reviewer's four-author version. The user confirmed that a fourth author should be restored and will update the author block later; the name/order/affiliation were not supplied, so no name has been invented.

The authors confirmed that a fourth author should be restored, but the name/order/affiliation were not supplied; the user will update the author block later. Until then, the current manuscript still lists three authors.

The requested baseline-with-guardrails experiment was started with the full baseline prompt, evidence validation and deterministic guardrails, and 0.70/0.25 overlap thresholds. Its checkpoint contains 405 of 500 records, but there is no complete result artifact or score; it is excluded from the comparison table and figures. Do not describe this run as complete or use partial records as a benchmark result.

## 3. Report annotation reliability

**Response.** We calculated agreement on the 400 expansion records by pairing the two independent annotator CSVs on `recordId` and comparing the original annotations **before adjudication**. The calculation does not use the adjudicated labels. The verified results are:

| Field | Exact agreement | Cohen's kappa |
|---|---:|---:|
| Action / non-action | 79.50% | 0.591 |
| Owner | 74.00% | 0.045 |
| Deadline | 94.75% | 0.405 |
| Risk level | 93.25% | 0.304 |
| Confirmation required | 93.50% | 0.329 |

Categorical fields use unweighted Cohen's kappa with exact, trimmed label equality. Case-insensitive, trimmed exact task-text agreement was 40.25%. This is a descriptive string-agreement measure, not a semantic task-span agreement statistic; task wording can differ while expressing the same action. We will report that limitation and will not interpret high raw agreement alone as high reliability. The low owner kappa and the difference between raw agreement and kappa must remain visible in the paper.

The calculation is reproducible from `research/data/actionflow_action_pilot_expansion_400_annotator1.csv` and `research/data/actionflow_action_pilot_expansion_400_annotator2.csv`; the saved summary is `research/data/annotator_agreement_expansion_human_vs_human.json`. The 244 adjudicated rows are a disagreement count and are not the labels used to calculate these statistics. The two 50-record pilot subsets have separate annotation histories and should not be silently described as one 50-record subset or pooled into the 400-record agreement estimate.

**Suggested manuscript change:** Add the agreement table, identify the two independent annotators and the 400-record pre-adjudication subset, describe the adjudication procedure, and state that agreement was computed before adjudication. Explain how exact categorical matching was applied and treat task-text exact agreement as a limitation.

## 4. Improve reproducibility

**Response.** The repository contains the core artifacts needed to reconstruct the current conditions. We will cite these directly in the paper/supplement and record the following configuration:

- **Annotation schema:** `evaluation/benchmark.schema.json`, version 1.0; the validated 500-record annotations are in `research/data/actionflow_annotated_pilot_500.json`.
- **Prompts:** `server/prompts.ts` contains the baseline/ReAct system instructions and product prompt builders. The 500-record batch experiment additionally constructs its packed multi-record user prompt in `evaluation/run_ami_gemini_batch.ts`; reproducibility materials must include that exact runner prompt template as well as the system instruction, since the product's per-transcript prompt builder is not identical to the batched experiment prompt.
- **Task matching:** the 500-record runner scores with `scoreEvaluationSet` in `server/evaluation.ts`. Task similarity is normalized token Jaccard; a prediction matches a gold task at similarity `>= 0.45` (or normalized exact equality). This is separate from task/evidence overlap thresholds used by the optional post-processing validator.
- **Post-processing thresholds:** `evaluation/run_ami_gemini_batch.ts` defaults to evidence overlap `0.80` and task overlap `0.35`. The saved threshold-tuning artifact selected `0.70` and `0.25` on the 91 validation-labeled records. These thresholds must be identified by condition and not confused with the `0.45` evaluation matching threshold.
- **Model and generation:** the 500-record Gemini baseline metadata identifies `gemini-3.1-flash-lite`, batch size 5, 5,000 ms pacing, 100 API responses, and zero fallback responses. `evaluation/run_ami_gemini_batch.ts` sets temperature `0.2` and JSON response mode. The code does not set an inference seed, `topP`, or an explicit output-token limit; Gemini outputs should therefore not be described as deterministic.
- **Evaluation code:** `evaluation/run_ami_gemini_batch.ts`, `evaluation/runner.ts`, `evaluation/dataset.ts`, `server/evaluation.ts`, and the PowerShell launchers in `evaluation/` implement dataset loading, prompting, scoring, and experiment execution.
- **Bootstrap:** `evaluation/analyze_pilot_results.ts` uses 5,000 percentile-bootstrap iterations and seed `0x9e3779b9` (decimal `2654435769`). This seed applies to the bootstrap sampler, not to Gemini generation.
- **Dataset access:** the derived annotation JSON and manifests are in the repository. The source corpus is the AMI Meeting Corpus; follow the license/attribution terms documented in `research/MANUAL_INPUT_CHECKLIST.md` and the manifest. Do not imply that the repository redistributes the complete source corpus.

**Remaining reproducibility work:** Add a prompt/version hash and exact configuration record to each result manifest; publish the split-generation script and prove meeting-disjointness; document package/runtime versions and any provider/API version information available; and provide a stable dataset acquisition, attribution, and annotation reproduction procedure. A fresh held-out evaluation is required before claiming generalization.

## 5. Correct IEEE formatting

**Response.** The exact placeholder string `XXX-X-XXXX-XXXX-X/XX/$XX.00 ©2026 IEEE` was not present in the tracked `research/ActionFlow_AI_IEEE_Paper_Final.docx` when its document text was checked. We therefore cannot claim that it was removed in response to this review; it appears already absent from this DOCX. The exported final PDF should still be checked separately.

The formatting review is not complete. The current DOCX has a line break between the three listed authors and their affiliation. Both paper files in this checkout list the same three authors; the fourth-author version mentioned by the reviewer is not present here, so author inclusion/order must be confirmed by the authors. Some references also need completion/verification (for example, the OWASP, Web Speech API, and repository entries lack full publication/access details). Embedded figures are PNGs with source dimensions between 1,650 x 1,144 and 2,420 x 1,210 pixels, but their resolution at final print size and compliance with the target journal's figure rules have not been verified.

No specific target journal/template is identified in the repository. Before submission, select the required official template and verify author names and affiliations against the authors' approved details, reference style/completeness, first-page matter/copyright line, column layout, figure resolution/captions, and page limits against that template. Do not claim final IEEE compliance until that audit is complete.

## 6. Explain confidence values

**Response.** The confidence attached to an extracted task is a model-generated estimate, normalized by the application to a 0–100 display value. It is **not** a statistically calibrated probability that the task is correct. The 500-record results do not establish calibration, and the paper does not report a validated reliability diagram or expected calibration error. Any calibration-like diagnostic in the application scorer should not be represented as proof that the displayed values are calibrated.

**Suggested manuscript clarification:** “Confidence values are model-generated ordinal estimates displayed on a 0–100 scale; they are not calibrated probabilities. We have not established their calibration on the AMI dataset. Reliability analysis and calibration remain future work.”

## Before treating this response as final

1. Rebuild the dataset split by meeting and verify zero meeting-ID overlap.
2. Freeze the prompts, model configuration, and evaluator before running a genuinely held-out test set; keep the existing full-500 results labeled exploratory.
3. Add the pre-adjudication agreement table and method to the paper.
4. Add explicit wording distinguishing the 10 regression cases from the 500-record offline corpus.
5. Add exact batch prompts, matching and post-processing thresholds, generation settings, bootstrap seed, and data-acquisition instructions to the paper or supplement.
6. Select the target journal template, fix the author/affiliation and reference formatting, then check the exported PDF and figures.
7. Add the confidence disclaimer and avoid probability-calibration claims.
8. Confirm the final author list/order and the target venue/template before completing the author and figure-format review.

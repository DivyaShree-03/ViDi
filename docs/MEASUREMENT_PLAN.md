# How to tell whether the voice workflow works

**Decision key.** DECIDED means required by the project. DEFAULT means a proposed choice the team can use now. OPEN means evidence or an owner decision is still needed. A section label applies to its whole section unless a row says otherwise.

## DECIDED • Measure the decision a worker intended

A transcript can look readable while reversing whether a worker will attend. Score the speech output, the proposed action and the final roster outcome separately. Pre-label the intended meaning with the speaker before looking at the model output. Keep genuine uncertainty in the test set. Correctly asking a question can be the right result.

## DEFAULT • Collect clips in three stages

| Set | People and recordings | Purpose |
|---|---|---|
| Smoke test | 3 Tamil speakers × 2 opposite statements × 2 settings = 12 clips | Each says they can and cannot come tomorrow morning, once in a quiet setting and once in ordinary background noise. Score date, shift and polarity. The positive future statement must not check anyone in. |
| Development | 4 additional speakers per language × 2 languages × 6 clips = 48 | Tune questions and date handling, compare providers on identical audio and explore a usable score threshold. |
| Locked evaluation | 5 new speakers per language × 2 languages × 6 clips = 60 | Freeze the configuration first. Report Tamil and Hindi separately, 30 clips each. If only Tamil is collected, label Hindi untested. |

Full plan is 120 recordings including the smoke test. The 12-clip test is the first build gate. The other 108 are targets, subject to access and time. State the actual sample in the deck. Use different people across sets and fresh recordings. Per six-clip set use one current check-in, one absence, one overtime claim, one owner search, one owner summary and one ambiguous or unsupported request. Stage the correct role and shift time for each. Rotate negation, dates, durations, accent and English shop words. Balance quiet and noisy conditions three and three per speaker. Do not expose workers to unsafe noise to create a test.

## DEFAULT • What to record

Give each clip an anonymous ID. Record speaker group, language, noise condition, expected fields, expected permission/outcome, provider and version, transcript, proposed fields, clarification count, final confirmed result and elapsed time. Get permission for recording and evaluation use. A fluent reviewer checks disputed cases against the audio and speaker's intended meaning. Do not use evaluation recordings in a public repo or video without separate permission.

Report first-pass field accuracy as correct applicable fields divided by all applicable fields, and whole-action accuracy as clips with every required field and intent correct divided by all actionable clips. Report unclear inputs separately as correct clarifications divided by unclear inputs. Include failed requests in the corresponding denominator. Count polarity reversals and wrong committed writes individually. Also report completion after clarification, timeouts and median end-of-speech to read-back time. Keep shop coverage time as a separate operational measure. Word error rate, if reported, is substitutions plus deletions plus insertions divided by reference words; agree on Tamil/Hindi tokenization first.

## DEFAULT • A threshold with a real interpretation

Begin with mandatory read-back for every write and hard checks for negation, identity, shift, time and authorization. A missing field routes to a question. A model's self-rating has no calibrated probability meaning. If the chosen provider exposes a documented score, record exactly what it scores. On the development set try candidate cutoffs drawn from observed scores. For each, count wrong proposals passed, correct proposals passed and requests diverted to clarification. Choose the cutoff passing the most correct proposals with zero observed critical reversals passed; if none is useful, retain rules and read-back alone. Freeze before evaluating. A passing score never bypasses confirmation. OPEN: numerical cutoff until scores and outcomes exist.

## DEFAULT • Reading small samples honestly

Montgomery and Runger, *Applied Statistics and Probability for Engineers* (2018), §3.5 and chapter 8, provide the binomial and interval-estimation basis. For independent comparable trials with error probability p, the probability of zero errors in n trials is (1 − p)ⁿ. With zero observed errors the exact one-sided 95% upper bound is 1 − 0.05^(1/n). Even 0/12 is compatible with an error rate up to about 22.1%; 0/60 gives about 4.9%. Those are illustrations. Repeated recordings from one speaker are correlated, and scripted speakers do not represent all of India. Show per-speaker counts and report the two languages separately. Use more independent speakers for a population claim.

## DEFAULT • Release decision

Proposed demo targets are zero wrong committed writes, zero double fills, every tested ambiguous write held for clarification, and at least 90% whole-action accuracy on the locked actionable subset. Publish numerator and denominator beside each result. If a gate fails, show the failing case, limit the demonstrated scope and rerun on fresh held-out examples after changing the system. No test run has been performed by writing this blueprint. [Hamel Husain on evaluation and inspecting traces](https://hamel.dev/blog/posts/evals/index.html)

# The intelligence loop. The investment gap.

**[Read the live interactive report](https://az9713.github.io/situation-awareness-letter/)**

An independent critical assessment of **Situational Awareness LP, Letter 5 (Q3 2026), dated November 24, 2026**, signed by Leopold Aschenbrenner and team. The report examines the letter's assumptions about recursive self-improvement (RSI), AI timelines, economic value capture and investment returns.

The original 167-page investor letter is referenced by page number but is not redistributed in this repository. This project is independent commentary and is not affiliated with or endorsed by Situational Awareness LP or the other organizations discussed.

## What is in the report?

- A detailed summary and critical reading of the letter.
- A minimal four-axis rubric: technical feedback, realization and timing, economic capture, and security payoff, preceded by an evidence-quality gate.
- **34 claim-by-claim assessments**, each identifying decisive assumptions and evidence that could change the assessment.
- **23 source records**, including the letter's bibliographic record and **22 linked public sources**.
- Interactive RSI sensitivities for research automation, task speedup, feedback strength, compute growth, bottlenecks, pacing and deployment lag.
- Interactive valuation sensitivities for three hypothetical business types: a frontier lab, an existing compute fleet and a memory supplier.
- Four scenario presets, a demand–supply sensitivity grid, scenario JSON export, URL-state restoration and print support.

The research cutoff is **December 3, 2026**. The website preserves that assessment; publication does not constitute a fresh verification of every linked source. Company disclosures remain self-reports, and acquisition limitations are recorded in the source library and manifest.

## Read or run locally

Open [`index.html`](index.html) in a browser. The HTML embeds its content, styles and scripts, so no server, dependencies or network connection are needed to operate the report. Opening external sources requires internet access.

The same file is served by GitHub Pages at:

**https://az9713.github.io/situation-awareness-letter/**

## Interpreting the scenarios

The models are transparent educational sensitivity calculations. They are **not the fund's private model, calibrated probabilities, company forecasts, AGI/ASI predictions or personalized investment advice**.

- A progress-year is a normalized model unit, not an ECI point or a measured threshold for AGI or ASI.
- The capability milestone is freely chosen; the deployment date adds an assumed lag.
- Research parameters do not automatically determine paid demand or investment returns.
- The investment output is an **equity valuation gap**, not a simulated realized trading return.
- Enterprise cash payback differs from cash actually distributed to shareholders.
- Funding shortfalls and outstanding debt at obsolescence are flagged; bankruptcy, rescue funding and trading paths are not simulated.

Equations, fixed assumptions and exclusions appear beside each interactive model and in [`src/scenarios.js`](src/scenarios.js).

## Build

Requirements: Node.js 20 or later and Python 3. Standard-library tools are sufficient for building and the model/privacy checks. There are no npm dependencies.

```sh
npm run build
npm test
```

The canonical content is [`analysis-ir.json`](analysis-ir.json). The builder combines that content with the template, CSS and JavaScript, embeds the assets, computes Content Security Policy script hashes and refreshes [`artifact-manifest.json`](artifact-manifest.json).

For browser verification:

```sh
python -m pip install -r requirements-dev.txt
python -m playwright install chromium
npm run test:browser
```

Verification includes model invariants, accessible controls, filtering, presets, scenario export and restoration, print preparation, offline operation, and responsive layouts. Browser screenshots and machine-specific QA output are excluded from version control.

## Publication and privacy

The public export excludes local filesystem paths, personal account details, conversation identifiers, credentials, private PDF fingerprints and machine-specific QA files. Git author and committer metadata use a generic maintainer identity. Public researcher names appear only where relevant to authorship and source attribution.

Run `python src/privacy_audit.py` to scan publication files and any existing commit metadata before pushing. The original PDF, its extracted text and the private content-generation script are not included.

## Repository layout

| File | Purpose |
|---|---|
| [`index.html`](index.html) | Standalone report and GitHub Pages entry point |
| [`analysis-ir.json`](analysis-ir.json) | Attributed claims, analysis, rubric and monitoring criteria |
| [`source-manifest.json`](source-manifest.json) | Public source locations, coverage and research cutoff |
| [`artifact-manifest.json`](artifact-manifest.json) | Build dependencies and generated report hash |
| [`src/`](src/) | Renderer, scenarios, interface and verification scripts |

The original letter and linked publications remain the work of their respective authors and publishers. The report summarizes and critically analyzes them rather than providing copies.

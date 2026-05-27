# SDOH Extraction Review Applet

Simple local app for reviewing sentence-level LLM extractions in `batch1.json`.

## What it does

- Loads a JSON array like `batch1.json`.
- Shows each sentence and its `prediction` items.
- For each extraction, you can mark:
  - `right` or `wrong`
  - optional `comment`
- If `prediction` is empty, you can still review that case (`no extraction` right/wrong + optional comment).
- Exports a new JSON file (`batch1_reviewed.json`).

## Run

1. Open `index.html` in a browser.
2. Click `Load JSON` and choose a file (works even without a server).
3. Review entries and click `Export reviewed JSON`.

Optional local server (lets `Load local batch1.json` button work):

```powershell
python -m http.server 8000
```

Then open `http://localhost:8000`.

## Output format

- For non-empty predictions, each extraction in `prediction` is augmented with:
  - `verdict`
  - `comment`
- For empty predictions, the example gets:
  - `no_extraction_review: { "verdict": "...", "comment": "..." }`

This keeps `prediction` unchanged when it is empty.

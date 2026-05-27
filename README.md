# SDOH Extraction Review Applet

## Run

1. Open `index.html` in a browser.
2. Click `Load JSON` and choose a file (works even without a server).
3. Review entries and click `Export reviewed JSON`.

## Output format

- For non-empty predictions, each extraction in `prediction` is augmented with:
  - `verdict`
  - `comment`
- For empty predictions, the example gets:
  - `no_extraction_review: { "verdict": "...", "comment": "..." }`

## 4 Months Celebration Website

This is a small romantic website with:

- `index.html`: Welcome page with an interactive “Let’s start” button
- `builder.html`: Your private builder page (add photos/dates/captions, reorder, export/import)
- `preview.html`: The view-only experience for her (no editing controls)

### How to customize (recommended)

1. Open `builder.html`
2. Add your moments (date + caption + photo)
3. Click **Export `data.json`**
4. Replace the existing `data.json` file in this folder with the exported one
5. Share/host the folder — she should open `preview.html`

### Run locally (Windows)

Because `preview.html` loads `data.json`, it should be opened via a local web server (not double-clicked).

From PowerShell in this folder:

```powershell
python -m http.server 5173
```

Then open:

- `http://localhost:5173/index.html`
- `http://localhost:5173/builder.html`
- `http://localhost:5173/preview.html`

If you don’t have Python installed, tell me and I’ll give an alternative.


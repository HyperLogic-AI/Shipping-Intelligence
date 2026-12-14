# Quick Start - Shipping Intelligence

## Start the dashboard

1. Install Python and Flask:

   ```bash
   python -m pip install flask
   ```

2. On Windows, run `START.bat`. On macOS or Linux, run `./START.sh`, or run `python LAUNCHER.py` on any platform.
3. Keep the launcher window open while using the dashboard. It opens the browser once the server is ready and prints the address. If port 5000 is occupied, it selects the next available port.
4. Press Ctrl+C in the launcher window to stop the server.

## Dashboard

The Predict tab estimates delivery time from the route, transport mode, planned lead time, operations, congestion and weather inputs. The current backend uses a formula-based estimate; its accuracy has not been measured. The displayed time window and risk indicator are estimates, not validated confidence intervals or probabilities.

The Model Performance tab displays historical test metrics for the saved model. These metrics do not evaluate the current estimate. Its charts use illustrative data and require an internet connection to load Chart.js. See `PERFORMANCE_REPORT.md` for the test results and their limitations.

## Troubleshooting

- If Flask is missing, install it with `python -m pip install flask` using the same Python interpreter that runs the launcher.
- If the browser does not open, use the address printed in the launcher window.
- If styles or scripts do not load, refresh the page, check that `ui/static/` exists, and inspect the launcher output for errors.
- If charts do not appear, check the internet connection and refresh the page.

## API

The API is served at the address printed by the launcher. For example, when port 5000 is available:

```bash
curl http://127.0.0.1:5000/api/health
```

The dashboard sends prediction inputs to `POST /api/predict`. See `code/server_simple.py` for the current request and response formats. The older API documentation describes a different server.

## Project files

| File | Purpose |
|------|---------|
| `LAUNCHER.py` | Starts the server and opens the dashboard |
| `code/server_simple.py` | Flask server and estimate endpoint |
| `ui/index.html` | Dashboard markup |
| `ui/static/styles.css` | Dashboard styles |
| `ui/static/app.js` | Dashboard behavior |
| `PERFORMANCE_REPORT.md` | Historical model metrics and limitations |
| `models/model_metrics.json` | Saved historical metrics |

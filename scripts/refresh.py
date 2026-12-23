"""Refresh official daily BOI FX quotes and contributions before deploying Pages."""
import csv
import datetime
import json
import math
import pathlib
import urllib.request
from collections import defaultdict

ROOT = pathlib.Path(__file__).resolve().parents[1]
FILE = ROOT / "base.json"
OLD = json.loads(FILE.read_text())
URL = "https://edge.boi.gov.il/FusionEdgeServer/sdmx/v2/data/dataflow/BOI.STATISTICS/EXR/1.0/RER_USD_ILS,RER_USD_ILS_LCLIMP,RER_USD_ILS_GLBLIMP?format=csv"
CODE = {"RER_USD_ILS": 0, "RER_USD_ILS_LCLIMP": 1, "RER_USD_ILS_GLBLIMP": 2}
request = urllib.request.Request(URL, headers={"Accept": "text/csv", "User-Agent": "USD-ILS-Pages/1.0"})
with urllib.request.urlopen(request, timeout=60) as response:
    lines = response.read().decode("utf-8-sig").splitlines()
data = defaultdict(lambda: [None, None, None])
for row in csv.DictReader(lines):
    code, day = row.get("SERIES_CODE"), row.get("TIME_PERIOD", "")
    if code not in CODE or len(day) != 10 or day < OLD[0][0]:
        continue
    try:
        datetime.date.fromisoformat(day)
        value = float(row["OBS_VALUE"])
    except (ValueError, KeyError, TypeError):
        continue
    if not math.isfinite(value):
        continue
    data[day][CODE[code]] = value
rows = [[day, *vals] for day, vals in sorted(data.items()) if vals[0] and 1 <= vals[0] <= 10]
if len(rows) < len(OLD) or rows[0][0] != OLD[0][0] or rows[-1][0] < OLD[-1][0]:
    raise RuntimeError("Retrieved data are incomplete or older than the checked-in snapshot")
def valid(a, b):
    return b[2] is not None and b[3] is not None and abs(math.log(b[1]/a[1])-b[2]-b[3]) <= .0001000001
old_count = sum(valid(a,b) for a,b in zip(OLD, OLD[1:]))
new_count = sum(valid(a,b) for a,b in zip(rows, rows[1:]))
if new_count < old_count:
    raise RuntimeError("Retrieved attribution history failed consistency check")
tmp = FILE.with_suffix(".tmp")
tmp.write_text(json.dumps(rows, separators=(",", ":"))+"\n")
tmp.replace(FILE)
print(f"Latest official rate: {rows[-1][0]}; validated attribution days: {new_count}")

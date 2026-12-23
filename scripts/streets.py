"""
Makes assets/streets.json, the list of Auckland streets behind the address
suggestions, so suggestions do not depend on someone else's server being up.

The streets come from LINZ's New Zealand address list (CC BY 4.0), which Overture
Maps republishes every month. Run it from the top folder now and then to pick up
new streets, with the newest release from https://docs.overturemaps.org/release/

    pip install pyarrow
    python scripts/streets.py 2026-12-16.0
"""

import json
import sys
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor

import pyarrow.fs as fs
import pyarrow.parquet as parquet

# the same box around Auckland as report-location.html
WEST, NORTH, EAST, SOUTH = 174.15, -35.85, 175.6, -37.45

bucket = fs.S3FileSystem(anonymous=True, region="us-west-2")
folder = f"overturemaps-us-west-2/release/{sys.argv[1]}/theme=addresses/type=address/"


def auckland_part(path):
    """The files cover the world, so read only the chunks that touch Auckland."""
    file = parquet.ParquetFile(path, filesystem=bucket)
    about = file.metadata
    column = {about.row_group(0).column(i).path_in_schema: i for i in range(about.num_columns)}

    def touches(group):
        x = about.row_group(group).column(column["bbox.xmin"]).statistics
        y = about.row_group(group).column(column["bbox.ymin"]).statistics
        return x.max >= WEST and x.min <= EAST and y.max >= SOUTH and y.min <= NORTH

    groups = [g for g in range(about.num_row_groups) if touches(g)]
    return file.read_row_groups(groups, columns=["country", "street", "address_levels", "bbox"]).to_pylist() if groups else []


houses = defaultdict(list)
with ThreadPoolExecutor(12) as pool:
    for rows in pool.map(auckland_part, [f.path for f in bucket.get_file_info(fs.FileSelector(folder))]):
        for row in rows:
            x, y = row["bbox"]["xmin"], row["bbox"]["ymin"]
            if row["country"] == "NZ" and row["street"] and WEST <= x <= EAST and SOUTH <= y <= NORTH:
                houses[row["street"], row["address_levels"][-1]["value"] or ""].append((y, x))

suburbs = sorted({suburb for _, suburb in houses})
streets = []
for (street, suburb), spots in sorted(houses.items()):
    # the house nearest the middle, so the pin lands on the street and not inside a bend
    lat = sorted(y for y, _ in spots)[len(spots) // 2]
    lng = sorted(x for _, x in spots)[len(spots) // 2]
    middle = min(spots, key=lambda spot: (spot[0] - lat) ** 2 + (spot[1] - lng) ** 2)
    streets.append([street, suburbs.index(suburb), round(middle[0], 5), round(middle[1], 5)])

with open("assets/streets.json", "w", encoding="utf-8", newline="\n") as out:
    out.write('{"from":"LINZ NZ Addresses, CC BY 4.0, via Overture Maps ' + sys.argv[1] + '",\n')
    out.write('"suburbs":' + json.dumps(suburbs, ensure_ascii=False) + ',\n"streets":[\n')
    out.write(",\n".join(json.dumps(s, ensure_ascii=False, separators=(",", ":")) for s in streets))
    out.write("\n]}\n")
print(len(streets), "streets in", len(suburbs), "suburbs")

import json
from pathlib import Path
from collections import Counter

import osmium
from shapely.geometry import Point, shape
from shapely.ops import unary_union
from shapely.prepared import prep


# File locations
ROOT = Path(__file__).resolve().parents[1]
OSM_FILE = ROOT / "data/raw/ireland-and-northern-ireland-latest.osm.pbf"
BOUNDARY_FILE = ROOT / "data/raw/ireland_boundary.geojson"
OUTPUT_FILE = ROOT / "data/processed/ireland_amenities.json"


# Map OpenStreetMap tags to Django amenity categories
CATEGORY_MAP = {
    "amenity": {
        "school": "school",
        "university": "university",
        "college": "college",
        "childcare": "childcare",
        "kindergarten": "childcare",
        "hospital": "hospital",
        "doctors": "doctors",
        "pharmacy": "pharmacy",
        "dentist": "dentist",
        "cafe": "cafe",
        "restaurant": "restaurant",
        "pub": "pub",
        "cinema": "cinema",
        "library": "library",
        "post_office": "post_office",
        "police": "police",
        "bus_station": "transport",
    },
    "shop": {
        "supermarket": "supermarket",
        "convenience": "convenience",
        "mall": "shopping_centre",
    },
    "leisure": {
        "park": "park",
        "fitness_centre": "gym",
        "sports_centre": "sports_centre",
        "playground": "playground",
    },
    "highway": {
        "bus_stop": "bus_stop",
    },
    "railway": {
        "station": "train_station",
        "halt": "train_station",
        "tram_stop": "transport",
    },
}


# Identify the category of an OSM object
def get_category(tags):
    for key, values in CATEGORY_MAP.items():
        value = tags.get(key)

        if value in values:
            return values[value]

    return None


# Construct an address using available OSM tags
def get_address(tags):
    street = " ".join(
        value for value in [
            tags.get("addr:housenumber"),
            tags.get("addr:street"),
        ] if value
    )

    parts = [
        street,
        tags.get("addr:city"),
        tags.get("addr:county"),
        tags.get("addr:postcode"),
    ]

    return ", ".join(part for part in parts if part)


# Load the Republic of Ireland boundary
with BOUNDARY_FILE.open(encoding="utf-8") as file:
    boundary_data = json.load(file)

boundary = unary_union([
    shape(feature["geometry"])
    for feature in boundary_data["features"]
])

ireland = prep(boundary)


# Store extracted amenities
amenities = []
seen = set()
geometry_factory = osmium.geom.GeoJSONFactory()


# Process and validate an amenity
def add_amenity(tags, longitude, latitude):
    category = get_category(tags)

    if category is None:
        return

    # Exclude amenities outside the Republic
    if not ireland.covers(Point(longitude, latitude)):
        return

    # Use category as fallback for unnamed amenities
    name = tags.get("name") or category.replace("_", " ").title()

    # Prevent exact or near-identical coordinate duplicates
    key = (
        name.lower(),
        category,
        round(latitude, 5),
        round(longitude, 5),
    )

    if key in seen:
        return

    seen.add(key)

    amenities.append({
        "name": name[:100],
        "category": category,
        "description": tags.get("description", ""),
        "address": get_address(tags)[:255],
        "rating": None,
        "latitude": latitude,
        "longitude": longitude,
    })


print("Extracting Irish amenities...")


# Process OSM points and polygon areas
for obj in osmium.FileProcessor(str(OSM_FILE)).with_areas():

    if get_category(obj.tags) is None:
        continue

    if obj.is_node():
        if obj.location.valid():
            add_amenity(
                obj.tags,
                obj.location.lon,
                obj.location.lat,
            )

    elif obj.is_area():
        try:
            geometry = shape(json.loads(
                geometry_factory.create_multipolygon(obj)
            ))

            point = geometry.representative_point()

            add_amenity(
                obj.tags,
                point.x,
                point.y,
            )

        except (RuntimeError, ValueError):
            continue


# Export processed amenities
OUTPUT_FILE.parent.mkdir(parents=True, exist_ok=True)

with OUTPUT_FILE.open("w", encoding="utf-8") as file:
    json.dump(
        amenities,
        file,
        indent=2,
        ensure_ascii=False
    )


# Display extraction statistics
counts = Counter(item["category"] for item in amenities)

print("\n--- Extraction complete ---")
print(f"Total amenities: {len(amenities):,}")
print(f"Output file: {OUTPUT_FILE}")

print("\nAmenities by category:")

for category, count in counts.most_common():
    print(f"{category:20} {count:,}")
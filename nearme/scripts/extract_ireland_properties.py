import json
import random

from pathlib import Path
from collections import defaultdict, Counter

import osmium

from shapely.geometry import shape
from shapely.strtree import STRtree
from shapely.ops import transform
from pyproj import Transformer


# File locations
ROOT = Path(__file__).resolve().parents[1]

OSM_FILE = ROOT / "data/raw/ireland-and-northern-ireland-latest.osm.pbf"
COUNTY_FILE = ROOT / "data/raw/ireland_counties.geojson"
OUTPUT_FILE = ROOT / "data/processed/ireland_properties.json"


# Dataset configuration
PROPERTIES_PER_COUNTY = 40

# Ensure reproducible results
random.seed(42)


# Republic of Ireland counties
COUNTIES = {
    "Carlow", "Cavan", "Clare", "Cork",
    "Donegal", "Dublin", "Galway", "Kerry",
    "Kildare", "Kilkenny", "Laois", "Leitrim",
    "Limerick", "Longford", "Louth", "Mayo",
    "Meath", "Monaghan", "Offaly", "Roscommon",
    "Sligo", "Tipperary", "Waterford",
    "Westmeath", "Wexford", "Wicklow"
}


# Convert OSM building tags to property types
BUILDING_TYPES = {
    "detached": "detached",
    "semidetached_house": "semi_detached",
    "terrace": "terraced",
    "apartments": "apartment",
    "bungalow": "bungalow",
    "house": "house",
}


# Simulated property characteristics
PROPERTY_CONFIG = {
    "detached": {
        "bedrooms": (3, 6),
        "area": (120, 280),
        "price": (280000, 750000),
    },
    "semi_detached": {
        "bedrooms": (3, 4),
        "area": (90, 160),
        "price": (220000, 500000),
    },
    "terraced": {
        "bedrooms": (2, 4),
        "area": (65, 130),
        "price": (180000, 400000),
    },
    "apartment": {
        "bedrooms": (1, 3),
        "area": (45, 110),
        "price": (150000, 450000),
    },
    "bungalow": {
        "bedrooms": (2, 4),
        "area": (80, 180),
        "price": (200000, 450000),
    },
}


BER_RATINGS = [
    "A1", "A2", "A3",
    "B1", "B2", "B3",
    "C1", "C2", "C3",
    "D1", "D2",
    "E1", "E2", "F", "G"
]

# Convert Irish Transverse Mercator to WGS84
transformer = Transformer.from_crs(
    "EPSG:2157",
    "EPSG:4326",
    always_xy=True
)


# Load county boundaries
print("Loading county boundaries...")

with COUNTY_FILE.open(encoding="utf-8") as file:
    county_data = json.load(file)

county_geometries = []
county_names = []

for feature in county_data["features"]:

    county = feature["properties"]["ENG_NAME_VALUE"].strip().title()

    if county not in COUNTIES:
        continue

    if not feature["geometry"]:
        continue

    # Load county geometry
    geometry = shape(feature["geometry"])

    # Convert geometry from EPSG:2157 to EPSG:4326
    geometry = transform(transformer.transform, geometry)

    if geometry.is_empty:
        continue

    county_geometries.append(geometry)
    county_names.append(county)


# Create a spatial index for county lookup
county_tree = STRtree(county_geometries)

print(f"Loaded {len(county_geometries):,} county geometries")
print(f"Counties found: {len(set(county_names))}")


# Identify which county contains a point
def find_county(point):

    candidates = county_tree.query(point)

    for index in candidates:

        if county_geometries[index].covers(point):
            return county_names[index]

    return None


# Storage for sampled residential buildings
samples = defaultdict(list)
building_counts = Counter()

geometry_factory = osmium.geom.GeoJSONFactory()

processed = 0


print("\nExtracting residential buildings...")


# Process residential building polygons
for obj in osmium.FileProcessor(str(OSM_FILE)).with_areas():

    if not obj.is_area():
        continue

    building = obj.tags.get("building")

    if building not in BUILDING_TYPES:
        continue

    try:

        geometry = shape(json.loads(
            geometry_factory.create_multipolygon(obj)
        ))

        point = geometry.representative_point()

    except (RuntimeError, ValueError):
        continue

    county = find_county(point)

    # Ignore buildings outside the Republic
    if county is None:
        continue

    property_type = BUILDING_TYPES[building]

    # Assign a simulated subtype to generic houses
    if property_type == "house":

        property_type = random.choice([
            "detached",
            "semi_detached",
            "terraced",
            "bungalow",
        ])

    # Use available town information
    town = (
        obj.tags.get("addr:town")
        or obj.tags.get("addr:city")
        or obj.tags.get("addr:village")
        or ""
    )

    record = {
        "county": county,
        "town": town,
        "property_type": property_type,
        "latitude": point.y,
        "longitude": point.x,
    }

    building_counts[county] += 1

    # Reservoir sampling:
    # Select a representative random sample without
    # storing every residential building in memory.
    county_samples = samples[county]

    if len(county_samples) < PROPERTIES_PER_COUNTY:

        county_samples.append(record)

    else:

        index = random.randint(
            0,
            building_counts[county] - 1
        )

        if index < PROPERTIES_PER_COUNTY:
            county_samples[index] = record

    processed += 1

    if processed % 50000 == 0:
        print(f"Processed {processed:,} residential buildings...")


# Generate simulated property listings
print("\nGenerating demonstration listings...")

properties = []

for county in sorted(samples):

    for number, building in enumerate(samples[county], start=1):

        property_type = building["property_type"]

        config = PROPERTY_CONFIG[property_type]

        bedrooms = random.randint(*config["bedrooms"])
        bathrooms = random.randint(1, max(1, bedrooms - 1))
        floor_area = random.randint(*config["area"])

        price = random.randint(*config["price"])

        # Round asking price to the nearest €5,000
        price = round(price / 5000) * 5000

        ber_rating = random.choice(BER_RATINGS)

        type_label = property_type.replace("_", " ")

        title = f"{bedrooms}-Bedroom {type_label.title()}"

        # Avoid suggesting that a real address is for sale
        address = f"Demo Property {number}, Co. {county}"

        properties.append({
            "title": title,
            "address": address,
            "town": building["town"],
            "county": county,

            "description": (
                f"Demonstration {bedrooms}-bedroom "
                f"{type_label} in County {county}. "
                "Property characteristics and asking price "
                "are simulated for educational purposes. "
                "This is not an actual property for sale."
            ),

            "price": price,
            "bedrooms": bedrooms,
            "bathrooms": bathrooms,
            "floor_area": floor_area,
            "property_type": property_type,
            "ber_rating": ber_rating,

            "image_url": "",
            "listing_url": "",
            "is_demo": True,

            "latitude": building["latitude"],
            "longitude": building["longitude"],
        })


# Export the property dataset
OUTPUT_FILE.parent.mkdir(parents=True, exist_ok=True)

with OUTPUT_FILE.open("w", encoding="utf-8") as file:

    json.dump(
        properties,
        file,
        indent=2,
        ensure_ascii=False
    )


# Display extraction statistics
print("\n--- Extraction complete ---")

print(f"Residential buildings processed: {processed:,}")
print(f"Demonstration properties: {len(properties):,}")
print(f"Counties covered: {len(samples)}")
print(f"Output file: {OUTPUT_FILE}")

print("\nProperties by county:")

for county in sorted(samples):

    print(
        f"{county:15} "
        f"{len(samples[county]):3} properties"
    )


print("\nProperties by type:")

type_counts = Counter(
    item["property_type"] for item in properties
)

for property_type, count in type_counts.most_common():

    print(f"{property_type:20} {count}")


missing_counties = COUNTIES - set(samples)

if missing_counties:
    print("\nMissing counties:", sorted(missing_counties))
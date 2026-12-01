import json
from pathlib import Path

from django.core.management.base import BaseCommand, CommandError
from django.contrib.gis.geos import Point
from django.db import transaction

from cities_api.models import Amenity


class Command(BaseCommand):
    help = "Import amenities from a JSON dataset"

    def add_arguments(self, parser):
        parser.add_argument(
            "--file",
            default="data/processed/ireland_amenities.json"
        )

        parser.add_argument(
            "--replace",
            action="store_true",
            help="Replace all existing amenities"
        )

    def handle(self, *args, **options):

        json_path = Path(options["file"])

        # Check that the dataset exists
        if not json_path.exists():
            raise CommandError(f"File not found: {json_path}")

        # Read the JSON dataset
        with json_path.open("r", encoding="utf-8") as file:
            data = json.load(file)

        if not data:
            raise CommandError("The dataset is empty")

        valid_categories = {
            category[0]
            for category in Amenity.CATEGORY_CHOICES
        }

        amenities = []

        self.stdout.write("Preparing amenity records...")

        # Prepare records before modifying the database
        for item in data:

            if item["category"] not in valid_categories:
                raise CommandError(
                    f"Invalid category: {item['category']}"
                )

            latitude = float(item["latitude"])
            longitude = float(item["longitude"])

            if not (-90 <= latitude <= 90 and
                    -180 <= longitude <= 180):
                raise CommandError("Invalid coordinates")

            amenities.append(
                Amenity(
                    name=item["name"],
                    category=item["category"],
                    description=item.get("description", ""),
                    address=item.get("address", ""),
                    rating=item.get("rating"),
                    location=Point(
                        longitude,
                        latitude,
                        srid=4326
                    )
                )
            )

        # Perform database changes in a single transaction
        with transaction.atomic():

            if options["replace"]:
                existing = Amenity.objects.count()

                self.stdout.write(
                    f"Replacing {existing} existing amenities..."
                )

                Amenity.objects.all().delete()

            elif Amenity.objects.exists():
                raise CommandError(
                    "Amenities already exist. Use --replace "
                    "to replace the existing dataset."
                )

            # Insert records in batches
            Amenity.objects.bulk_create(
                amenities,
                batch_size=1000
            )

        self.stdout.write(
            self.style.SUCCESS(
                f"Successfully imported {len(amenities):,} amenities."
            )
        )
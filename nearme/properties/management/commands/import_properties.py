import json
from pathlib import Path

from django.core.management.base import BaseCommand, CommandError
from django.contrib.gis.geos import Point
from django.db import transaction

from properties.models import Property


class Command(BaseCommand):

    help = "Import demonstration properties from JSON"

    def add_arguments(self, parser):

        parser.add_argument(
            "--file",
            default="data/processed/ireland_properties.json"
        )

        parser.add_argument(
            "--replace",
            action="store_true",
            help="Replace existing demonstration properties"
        )

    def handle(self, *args, **options):

        json_path = Path(options["file"])

        if not json_path.exists():
            raise CommandError(f"File not found: {json_path}")

        with json_path.open("r", encoding="utf-8") as file:
            data = json.load(file)

        if not data:
            raise CommandError("The property dataset is empty")

        properties = []

        self.stdout.write("Preparing property records...")

        for item in data:

            property_record = Property(
                title=item["title"],
                address=item["address"],
                town=item["town"],
                county=item["county"],
                description=item["description"],
                price=item["price"],
                bedrooms=item["bedrooms"],
                bathrooms=item["bathrooms"],
                floor_area=item["floor_area"],
                property_type=item["property_type"],
                ber_rating=item["ber_rating"],
                image_url=item.get("image_url", ""),
                listing_url=item.get("listing_url", ""),
                is_demo=True,
                location=Point(
                    item["longitude"],
                    item["latitude"],
                    srid=4326
                )
            )

            # Validate the property before importing
            property_record.full_clean()

            properties.append(property_record)

        with transaction.atomic():

            existing = Property.objects.filter(is_demo=True)

            if options["replace"]:

                self.stdout.write(
                    f"Replacing {existing.count()} demo properties..."
                )

                existing.delete()

            elif existing.exists():

                raise CommandError(
                    "Demo properties already exist. Use --replace."
                )

            Property.objects.bulk_create(
                properties,
                batch_size=1000
            )

        self.stdout.write(
            self.style.SUCCESS(
                f"Successfully imported {len(properties):,} properties."
            )
        )
import django_filters

from django.db.models import Exists, OuterRef
from rest_framework.exceptions import ValidationError

from cities_api.models import Amenity
from .models import Property
from .scoring import apply_lifestyle_scoring


class PropertyFilter(django_filters.FilterSet):

    class Meta:
        model = Property

        fields = {
            'county': ['exact'],
            'town': ['exact'],
            'property_type': ['exact'],
            'price': ['gte', 'lte'],
            'bedrooms': ['exact', 'gte'],
            'bathrooms': ['exact', 'gte'],
            'floor_area': ['gte', 'lte'],
            'ber_rating': ['exact'],
        }

    def filter_queryset(self, queryset):

        # Apply existing standard property filters
        queryset = super().filter_queryset(queryset)

        valid_categories = {
            category[0]
            for category in Amenity.CATEGORY_CHOICES
        }

        # Process spatial amenity requirements
        for parameter, value in self.data.items():

            if not parameter.startswith('near_'):
                continue

            category = parameter.removeprefix('near_')

            # Validate the amenity category
            if category not in valid_categories:
                raise ValidationError({
                    parameter: 'Invalid amenity category.'
                })

            # Validate the distance in metres
            try:
                distance = float(value)

            except (TypeError, ValueError):
                raise ValidationError({
                    parameter: 'Distance must be numeric.'
                })

            if not 0 < distance <= 20000:
                raise ValidationError({
                    parameter:
                        'Distance must be between 0 and 20000 metres.'
                })

            # Find amenities near each individual property
            nearby_amenities = Amenity.objects.filter(
                category=category,
                location__dwithin=(
                    OuterRef('location'),
                    distance
                )
            )

            # Only retain properties with a matching amenity
            queryset = queryset.filter(
                Exists(nearby_amenities)
            )

        return apply_lifestyle_scoring(
            queryset,
            self.data
        )
from django.db.models import (
    Case, When, Value, FloatField,
    Exists, OuterRef
)

from rest_framework.exceptions import ValidationError

from cities_api.models import Amenity


# Lifestyle categories and associated amenities
LIFESTYLE_GROUPS = {
    'education': [
        'school', 'university', 'college', 'childcare'
    ],

    'transport': [
        'transport', 'bus_stop', 'train_station'
    ],

    'shopping': [
        'supermarket', 'convenience', 'shopping_centre'
    ],

    'healthcare': [
        'hospital', 'doctors', 'pharmacy', 'dentist'
    ],

    'recreation': [
        'park', 'gym', 'sports_centre', 'playground'
    ],
}


# Accessibility distance thresholds in metres
DISTANCE_SCORES = [
    (500, 100),
    (1000, 80),
    (2000, 60),
    (5000, 30),
]


# Calculate accessibility for one lifestyle group
def accessibility_score(categories):

    conditions = []

    for distance, score in DISTANCE_SCORES:

        nearby = Amenity.objects.filter(
            category__in=categories,
            location__dwithin=(
                OuterRef('location'),
                distance
            )
        )

        conditions.append(
            When(
                Exists(nearby),
                then=Value(float(score))
            )
        )

    return Case(
        *conditions,
        default=Value(0.0),
        output_field=FloatField()
    )


# Calculate personalised property suitability
def apply_lifestyle_scoring(queryset, params):

    weights = {}

    for group in LIFESTYLE_GROUPS:

        try:
            weight = int(
                params.get(f'weight_{group}', 0)
            )

        except (TypeError, ValueError):
            raise ValidationError(
                f'Invalid weight for {group}'
            )

        if not 0 <= weight <= 5:
            raise ValidationError(
                f'Weight for {group} must be between 0 and 5'
            )

        weights[group] = weight

    total_weight = sum(weights.values())

    # No lifestyle preferences selected
    if total_weight == 0:
        return queryset

    weighted_score = Value(
        0.0,
        output_field=FloatField()
    )

    for group, weight in weights.items():

        if weight == 0:
            continue

        score = accessibility_score(
            LIFESTYLE_GROUPS[group]
        )

        weighted_score = (
            weighted_score + score * weight
        )

    return queryset.annotate(
        lifestyle_score=weighted_score / total_weight
    )
from django.contrib.gis.db import models
from django.core.validators import MinValueValidator
from django.conf import settings


class Property(models.Model):

    PROPERTY_TYPES = [
        ('detached', 'Detached'),
        ('semi_detached', 'Semi-Detached'),
        ('terraced', 'Terraced'),
        ('apartment', 'Apartment'),
        ('bungalow', 'Bungalow'),
        ('duplex', 'Duplex'),
    ]

    BER_RATINGS = [
        (rating, rating)
        for rating in [
            'A1', 'A2', 'A3',
            'B1', 'B2', 'B3',
            'C1', 'C2', 'C3',
            'D1', 'D2',
            'E1', 'E2',
            'F', 'G',
            'Unknown'
        ]
    ]

    # Basic property information
    title = models.CharField(max_length=150)
    address = models.CharField(max_length=255)
    town = models.CharField(
        max_length=100,
        db_index=True,
        blank=True
    )
    county = models.CharField(max_length=50, db_index=True)
    description = models.TextField(blank=True)

    # Property characteristics
    price = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        validators=[MinValueValidator(0)],
        db_index=True
    )

    bedrooms = models.PositiveIntegerField()
    bathrooms = models.PositiveIntegerField()

    floor_area = models.PositiveIntegerField(
        help_text="Floor area in square metres"
    )

    property_type = models.CharField(
        max_length=20,
        choices=PROPERTY_TYPES,
        db_index=True
    )

    ber_rating = models.CharField(
        max_length=10,
        choices=BER_RATINGS,
        default='Unknown'
    )

    # Property images and listing source
    image_url = models.URLField(blank=True)
    listing_url = models.URLField(blank=True)
    is_demo = models.BooleanField(default=True)

    # Geographical location
    location = models.PointField(
        geography=True,
        srid=4326,
        spatial_index=True
    )

    # Record timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['price']

    def __str__(self):
        return f"{self.title} - {self.county}"

    @property
    def latitude(self):
        return self.location.y if self.location else None

    @property
    def longitude(self):
        return self.location.x if self.location else None

class Favourite(models.Model):

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='favourites'
    )

    property = models.ForeignKey(
        Property,
        on_delete=models.CASCADE,
        related_name='favourited_by'
    )

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

        constraints = [
            models.UniqueConstraint(
                fields=['user', 'property'],
                name='unique_user_favourite'
            )
        ]

    def __str__(self):
        return f'{self.user.username} - {self.property.title}'
from django.contrib.gis import admin
from .models import Property


@admin.register(Property)
class PropertyAdmin(admin.GISModelAdmin):

    list_display = (
        'title',
        'county',
        'price',
        'bedrooms',
        'bathrooms',
        'property_type',
        'ber_rating',
    )

    list_filter = (
        'county',
        'property_type',
        'bedrooms',
        'ber_rating',
        'is_demo',
    )

    search_fields = (
        'title',
        'address',
        'town',
        'county',
    )

    ordering = ('price',)
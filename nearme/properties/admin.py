from django.contrib.gis import admin
from .models import Property
from .models import Favourite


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

@admin.register(Favourite)
class FavouriteAdmin(admin.ModelAdmin):

    list_display = (
        'id',
        'user',
        'property',
        'created_at'
    )

    search_fields = (
        'user__username',
        'property__title'
    )

    list_filter = (
        'created_at',
    )

    readonly_fields = (
        'created_at',
    )
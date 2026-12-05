from rest_framework import serializers
from .models import Property
from .models import Favourite


class PropertySerializer(serializers.ModelSerializer):

    latitude = serializers.FloatField(read_only=True)
    longitude = serializers.FloatField(read_only=True)
    lifestyle_score = serializers.FloatField(
        read_only=True
    )

    property_type_display = serializers.CharField(
        source='get_property_type_display',
        read_only=True
    )

    class Meta:
        model = Property

        fields = [
            'id',
            'title',
            'address',
            'town',
            'county',
            'description',
            'price',
            'bedrooms',
            'bathrooms',
            'floor_area',
            'property_type',
            'property_type_display',
            'ber_rating',
            'image_url',
            'listing_url',
            'is_demo',
            'latitude',
            'longitude',
            'created_at',
            'updated_at',
            'lifestyle_score',
        ]

class FavouriteSerializer(serializers.ModelSerializer):

    property = PropertySerializer(read_only=True)

    class Meta:
        model = Favourite

        fields = [
            'id',
            'property',
            'created_at'
        ]
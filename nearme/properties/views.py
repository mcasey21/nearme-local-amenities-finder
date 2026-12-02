from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import generics, filters

from .models import Property
from .serializers import PropertySerializer


# Retrieve and filter property listings
class PropertyListView(generics.ListAPIView):

    queryset = Property.objects.all()
    serializer_class = PropertySerializer

    filter_backends = [
        DjangoFilterBackend,
        filters.SearchFilter,
        filters.OrderingFilter,
    ]

    filterset_fields = {
        'county': ['exact'],
        'town': ['exact'],
        'property_type': ['exact'],
        'price': ['gte', 'lte'],
        'bedrooms': ['exact', 'gte'],
        'bathrooms': ['exact', 'gte'],
        'floor_area': ['gte', 'lte'],
        'ber_rating': ['exact'],
    }

    search_fields = [
        'title',
        'address',
        'town',
        'county',
    ]

    ordering_fields = [
        'price',
        'bedrooms',
        'floor_area',
        'created_at',
    ]

    ordering = ['price', 'id']


# Retrieve an individual property
class PropertyDetailView(generics.RetrieveAPIView):

    queryset = Property.objects.all()
    serializer_class = PropertySerializer
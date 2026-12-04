from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import generics, filters

from .models import Property
from .serializers import PropertySerializer
from .filters import PropertyFilter

# Prioritise lifestyle suitability when enabled
class PropertyOrderingFilter(filters.OrderingFilter):

    def get_ordering(self, request, queryset, view):

        if 'lifestyle_score' in queryset.query.annotations:

            return [
                '-lifestyle_score',
                'price',
                'id'
            ]

        return super().get_ordering(
            request,
            queryset,
            view
        )
    
# Retrieve and filter property listings
class PropertyListView(generics.ListAPIView):

    queryset = Property.objects.all()
    serializer_class = PropertySerializer

    filter_backends = [
        DjangoFilterBackend,
        filters.SearchFilter,
        PropertyOrderingFilter,
    ]

    filterset_class = PropertyFilter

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
import json

from django.contrib.gis.geos import GEOSGeometry
from django.contrib.gis.geos.error import GEOSException
from django.db.models import Count, Avg, Min, Max

from rest_framework.views import APIView
from rest_framework.response import Response

from .models import Amenity
from .serializers import AmenitySerializer

from properties.models import Property
from properties.serializers import PropertySerializer


class NeighbourhoodPolygonView(APIView):

    def post(self, request):

        geometry = request.data.get('geometry')

        if not isinstance(geometry, dict):
            return Response(
                {'error': 'A GeoJSON polygon is required.'},
                status=400
            )

        if geometry.get('type') != 'Polygon':
            return Response(
                {'error': 'Geometry must be a Polygon.'},
                status=400
            )

        try:
            polygon = GEOSGeometry(
                json.dumps(geometry),
                srid=4326
            )

        except (ValueError, TypeError, GEOSException):
            return Response(
                {'error': 'Invalid polygon geometry.'},
                status=400
            )

        if polygon.empty or not polygon.valid:
            return Response(
                {'error': 'The polygon is empty or invalid.'},
                status=400
            )

        if polygon.num_coords > 500:
            return Response(
                {'error': 'The polygon contains too many points.'},
                status=400
            )

        # Restrict analysis to the geographical region of Ireland
        west, south, east, north = polygon.extent

        if not (
            -11 <= west < east <= -5
            and 51 <= south < north <= 56
        ):
            return Response(
                {'error': 'Select an area within Ireland.'},
                status=400
            )

        # Convert to Irish Transverse Mercator
        # to calculate the area in square metres
        projected_polygon = polygon.transform(
            2157,
            clone=True
        )

        area_km2 = projected_polygon.area / 1_000_000

        # Prevent excessively large searches
        if area_km2 > 500:
            return Response(
                {'error': 'Select an area smaller than 500 km².'},
                status=400
            )

        # Find amenities within the polygon
        amenities = Amenity.objects.filter(
            location__intersects=polygon
        )

        # Find demonstration properties within the polygon
        properties = Property.objects.filter(
            location__intersects=polygon,
            is_demo=True
        )

        # Calculate amenity category totals
        category_breakdown = list(
            amenities.order_by()
            .values('category')
            .annotate(total=Count('id'))
            .order_by('-total')
        )

        # Calculate demonstration property statistics
        property_statistics = properties.aggregate(
            average_price=Avg('price'),
            minimum_price=Min('price'),
            maximum_price=Max('price')
        )

        amenity_count = amenities.count()

        # Limit the number of returned amenity markers
        amenity_results = amenities.order_by('id')[:2000]

        return Response({

            'area_km2': round(area_km2, 2),

            'amenity_count': amenity_count,

            'property_count': properties.count(),

            'amenity_density': round(
                amenity_count / area_km2, 2
            ) if area_km2 > 0 else 0,

            'category_breakdown': category_breakdown,

            'property_statistics': property_statistics,

            'amenities_truncated': amenity_count > 2000,

            'amenities': AmenitySerializer(
                amenity_results,
                many=True
            ).data,

            'properties': PropertySerializer(
                properties,
                many=True
            ).data

        })
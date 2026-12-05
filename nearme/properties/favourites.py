from django.shortcuts import get_object_or_404

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework import status

from .models import Property, Favourite
from .serializers import FavouriteSerializer


# Retrieve the current user's favourite properties
class FavouriteListView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        favourites = Favourite.objects.filter(
            user=request.user
        ).select_related('property')

        serializer = FavouriteSerializer(
            favourites,
            many=True
        )

        return Response(serializer.data)


# Add or remove a favourite property
class FavouriteDetailView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request, property_id):

        property_obj = get_object_or_404(
            Property,
            pk=property_id
        )

        favourite, created = Favourite.objects.get_or_create(
            user=request.user,
            property=property_obj
        )

        return Response(
            {
                'property_id': property_obj.id,
                'is_favourite': True,
                'message': 'Property saved to favourites.'
            },
            status=(
                status.HTTP_201_CREATED
                if created
                else status.HTTP_200_OK
            )
        )


    def delete(self, request, property_id):

        Favourite.objects.filter(
            user=request.user,
            property_id=property_id
        ).delete()

        return Response({
            'property_id': property_id,
            'is_favourite': False,
            'message': 'Property removed from favourites.'
        })
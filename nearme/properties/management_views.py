from django import forms
from django.contrib.gis.geos import Point
from django.http import JsonResponse
from django.middleware.csrf import get_token
from django.views.decorators.http import require_http_methods

from .models import Property


class PropertyCreationForm(forms.ModelForm):

    latitude = forms.FloatField(
        min_value=51,
        max_value=56,
        widget=forms.HiddenInput()
    )

    longitude = forms.FloatField(
        min_value=-11,
        max_value=-5,
        widget=forms.HiddenInput()
    )

    class Meta:
        model = Property

        fields = [
            'title',
            'address',
            'town',
            'county',
            'price',
            'bedrooms',
            'bathrooms',
            'floor_area',
            'property_type',
            'ber_rating',
            'description',
            'latitude',
            'longitude'
        ]

        widgets = {
            'description': forms.Textarea(
                attrs={'rows': 3}
            )
        }

    def clean_price(self):

        price = self.cleaned_data['price']

        if price <= 0:
            raise forms.ValidationError(
                'Price must be greater than zero.'
            )

        return price


@require_http_methods(['GET', 'POST'])
def create_property(request):

    # Only authorised administrators can create properties
    if not (
        request.user.is_authenticated
        and request.user.is_staff
        and request.user.has_perm('properties.add_property')
    ):
        return JsonResponse(
            {'error': 'Administrator permission required.'},
            status=403
        )

    if request.method == 'GET':

        form = PropertyCreationForm()

        return JsonResponse({
            'form_html': form.as_p(),
            'csrf_token': get_token(request)
        })

    form = PropertyCreationForm(request.POST)

    if not form.is_valid():

        return JsonResponse(
            {
                'error': 'Invalid property information.',
                'fields': form.errors.get_json_data()
            },
            status=400
        )

    property_obj = form.save(commit=False)

    property_obj.location = Point(
        form.cleaned_data['longitude'],
        form.cleaned_data['latitude'],
        srid=4326
    )

    property_obj.is_demo = True

    property_obj.save()

    return JsonResponse(
        {
            'message': 'Property created successfully.',
            'property_id': property_obj.id
        },
        status=201
    )
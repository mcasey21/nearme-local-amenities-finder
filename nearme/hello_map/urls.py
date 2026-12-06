from django.contrib import admin
from django.urls import include, path
from django.views.generic import TemplateView
from django.conf import settings
from django.conf.urls.static import static
from django.contrib.auth import views as auth_views
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView
from django.http import FileResponse
from django.contrib.staticfiles import finders
from properties.favourites import (
    FavouriteListView,
    FavouriteDetailView
)
from properties.management_views import create_property
from accounts.views import register

def service_worker(request):

    file_path = finders.find(
        'pwa/service-worker.js'
    )

    response = FileResponse(
        open(file_path, 'rb'),
        content_type='application/javascript'
    )

    response['Cache-Control'] = 'no-cache'

    return response

urlpatterns = [
    path('admin/', admin.site.urls),

    path('api/', include('cities_api.urls')),
    path('api/', include('properties.urls')),

    path('api/schema/', SpectacularAPIView.as_view(), name='schema'),
    path(
        'api/docs/',
        SpectacularSwaggerView.as_view(url_name='schema'),
        name='swagger-ui',
    ),

    path(
        'map/',
        TemplateView.as_view(template_name='map.html'),
        name='map',
    ),

    path(
        '',
        TemplateView.as_view(template_name='map.html'),
        name='map_home',
    ),

    path(
        'accounts/login/',
        auth_views.LoginView.as_view(
            template_name='registration/login.html',
            redirect_authenticated_user=True
        ),
        name='login'
    ),

    path(
        'accounts/logout/',
        auth_views.LogoutView.as_view(),
        name='logout'
    ),

    path(
        'accounts/register/',
        register,
        name='register'
    ),

    path(
        'service-worker.js',
        service_worker,
        name='service-worker'
    ),

    path(
        'offline/',
        TemplateView.as_view(
            template_name='offline.html'
        ),
        name='offline'
    ),

    path(
        'api/favourites/',
        FavouriteListView.as_view(),
        name='favourite-list'
    ),

    path(
        'api/favourites/<int:property_id>/',
        FavouriteDetailView.as_view(),
        name='favourite-detail'
    ),

    path(
        'api/manage/properties/create/',
        create_property,
        name='create-property'
    ),
]


if settings.DEBUG:
    urlpatterns += static(
        settings.STATIC_URL,
        document_root=settings.STATIC_ROOT,
    )

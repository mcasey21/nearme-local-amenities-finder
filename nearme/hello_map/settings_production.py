from .settings import *

# Production settings
DEBUG = False

# Public hostname
PUBLIC_HOSTNAME = os.environ["PUBLIC_HOSTNAME"]

ALLOWED_HOSTS = [
    PUBLIC_HOSTNAME,
    "localhost",
    "127.0.0.1",
]

# Trusted HTTPS origins
CSRF_TRUSTED_ORIGINS = [
    f"https://{PUBLIC_HOSTNAME}",
]

# Static files
STATIC_URL = "/static/"

MIDDLEWARE.insert(
    1,
    "whitenoise.middleware.WhiteNoiseMiddleware"
)

STORAGES = {
    "default": {
        "BACKEND": "django.core.files.storage.FileSystemStorage",
    },
    "staticfiles": {
        "BACKEND": "whitenoise.storage.CompressedStaticFilesStorage",
    },
}

# Restrict cross-origin requests
CORS_ALLOW_ALL_ORIGINS = False
CORS_ALLOW_CREDENTIALS = False

# HTTPS configuration
SECURE_PROXY_SSL_HEADER = (
    "HTTP_X_FORWARDED_PROTO",
    "https"
)

SECURE_SSL_REDIRECT = True

SESSION_COOKIE_SECURE = True
CSRF_COOKIE_SECURE = True

# Browser security
SECURE_CONTENT_TYPE_NOSNIFF = True
SECURE_REFERRER_POLICY = "same-origin"

X_FRAME_OPTIONS = "DENY"

# HTTP Strict Transport Security
SECURE_HSTS_SECONDS = 3600
SECURE_HSTS_INCLUDE_SUBDOMAINS = False
SECURE_HSTS_PRELOAD = False

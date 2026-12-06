# NearMe Property

### Location-Based Property Discovery and Spatial Analysis Platform

**Advanced Web Mapping | Continuous Assessment 2 | TU Dublin | 2026/2027**

## Live Application

**[Launch NearMe Property](https://nearme-property.swedencentral.cloudapp.azure.com)**

NearMe Property is deployed on Microsoft Azure and is accessible through desktop and mobile browsers. The application can also be installed on supported devices as a Progressive Web Application (PWA).

<!--
![NearMe Property Main Interface](docs/screenshots/main-interface.png)
-->

---

## Project Overview

NearMe Property is a web-based Geographic Information System (GIS) designed to improve property discovery by allowing users to search for properties based on their surrounding amenities, neighbourhood characteristics and personal lifestyle preferences.

Traditional property platforms primarily focus on property attributes such as price, location and number of bedrooms. NearMe extends this approach by incorporating spatial analysis, geographical datasets and personalised lifestyle scoring into the property search process.

The application builds upon the original NearMe Local Amenities Finder developed for Continuous Assessment 1, expanding it into a nationwide property discovery platform covering all 26 counties of the Republic of Ireland.

---

## Dataset Statistics

| Dataset | Coverage |
|---|---:|
| Amenities | 44,074 |
| Original demonstration properties | 1,040 |
| Counties | 26 |
| Amenity categories | 25 |

The application combines real geographical data with demonstration property listings to provide a realistic environment for spatial analysis.

---

## Key Features

### Property Discovery

- Interactive property map covering the Republic of Ireland.
- Property listings displayed alongside the map.
- Filtering by county, town and property type.
- Minimum and maximum price filtering.
- Bedroom and bathroom filtering.
- Floor area and BER rating filtering.
- Property sorting and paginated search results.
- Interactive property markers and information popups.

### Advanced Spatial Filtering

Users can search for properties located within specified distances of selected amenities.

Examples include:

- Properties within 1 km of a school.
- Properties within 500 metres of public transport.
- Properties within 2 km of a supermarket.
- Properties satisfying multiple proximity requirements simultaneously.

Spatial filtering is performed within the PostGIS database rather than relying solely on client-side distance calculations.

### Personalised Lifestyle Scoring

The lifestyle scoring system allows users to rank properties according to their individual preferences.

Users can adjust the importance of different amenity groups. Properties are assigned a weighted score based on their proximity to relevant amenities.

This allows users to prioritise characteristics of a neighbourhood that are important to their lifestyle.

### Nearest Amenity Analysis

Users can select a geographical location or property and identify nearby amenities.

The application provides:

- Distance-based amenity searches.
- Configurable search distances.
- Amenity category selection.
- Nearest amenity results.
- Interactive geographical visualisation.

### Polygon-Based Neighbourhood Analysis

Users can draw custom geographical areas directly on the interactive map using Leaflet.Draw.

The selected area is processed by the backend to identify properties and amenities contained within its boundaries.

Neighbourhood analysis includes:

- Total properties within the selected area.
- Total amenities within the selected area.
- Amenity category breakdown.
- Average property price.
- Minimum and maximum property prices.
- Amenity density.
- Interactive visualisation of matching results.

### User Authentication and Favourites

- User registration.
- Secure password hashing through Django.
- User login and logout.
- Session-based authentication.
- Personal property favourites.
- Persistent saved properties across sessions.
- User-specific access to saved property listings.

### Administration

Administrators can manage geographical data and property listings through the application and Django administration interface.

Administrative functionality includes:

- Creating property listings.
- Selecting property coordinates directly on the map.
- Creating and managing amenities.
- Editing and deleting existing records.
- Role-based permissions.
- Restricted access to administrative functionality.

### Progressive Web Application

NearMe Property supports installation as a Progressive Web Application.

PWA functionality includes:

- Web application manifest.
- Custom application icons.
- Service worker registration.
- Standalone application display.
- Static asset caching.
- Offline fallback page.
- Responsive desktop and mobile interfaces.

Live geographical searches require an internet connection.

---

## Technology Stack

### Frontend

| Technology | Purpose |
|---|---|
| HTML5 | Application structure |
| CSS3 | Styling and responsive layouts |
| JavaScript | Client-side application logic |
| Leaflet.js | Interactive geographical mapping |
| Leaflet.Draw | Polygon drawing and spatial selection |
| OpenStreetMap | Geographical basemap |

### Backend

| Technology | Purpose |
|---|---|
| Python 3.12 | Backend programming language |
| Django | Web application framework |
| GeoDjango | Geographical data management |
| Django REST Framework | REST API development |
| Django Filter | API filtering |
| Gunicorn | Production WSGI server |
| WhiteNoise | Production static file serving |

### Database and GIS

| Technology | Purpose |
|---|---|
| PostgreSQL 16 | Relational database |
| PostGIS | Spatial database extension |
| GDAL | Geospatial data processing |
| GEOS | Geographical geometry operations |
| PROJ | Coordinate reference system transformations |
| Shapely | Geographical data processing |

### Infrastructure and Deployment

| Technology | Purpose |
|---|---|
| Microsoft Azure | Cloud hosting |
| Ubuntu Server 24.04 LTS | Server operating system |
| Docker | Application containerisation |
| Docker Compose | Multi-container orchestration |
| Caddy | Reverse proxy and automatic HTTPS |
| Git | Version control |
| GitHub | Source code hosting |

---

## System Architecture

NearMe Property uses a containerised architecture consisting of a reverse proxy,
a Django application server and a spatial database.

```mermaid
flowchart TD
    A["User Browser / Mobile PWA"]

    subgraph Azure["Microsoft Azure VM - Sweden Central"]
        B["Caddy Reverse Proxy"]
        C["Gunicorn Application Server"]
        D["Django / GeoDjango"]
        E["WhiteNoise Static Files"]
        F["REST API and Spatial Analysis"]
        G["PostgreSQL / PostGIS"]
        H[("Persistent Database Volume")]

        B -->|HTTP - Port 8000| C
        C --> D
        D --> E
        D --> F
        F -->|Port 5432| G
        G --> H
    end

    A -->|HTTPS - Port 443| B
    A -->|Map Tiles| I["OpenStreetMap"]
```

Caddy handles incoming HTTP and HTTPS connections and forwards requests to
the Gunicorn application server.

Django processes application requests, authentication and geographical queries.
PostgreSQL and PostGIS provide persistent data storage and spatial query
functionality.

The application server and database are accessible through the internal Docker
network rather than being directly exposed to the internet.

---

## Spatial Database

PostgreSQL with the PostGIS extension is used to store and query geographical
information.

Property and amenity locations are stored using GeoDjango geographical point
fields with the WGS 84 coordinate reference system (EPSG:4326).

Spatial database functionality includes:

- Geographical point storage.
- Spatial indexing.
- Distance-based filtering.
- Nearest neighbour queries.
- Polygon intersection queries.
- Geographical aggregation.
- Spatial relationships between properties and amenities.

Performing spatial operations within the database reduces the requirement for
large geographical calculations within the user's browser.

---

## Data Sources

### OpenStreetMap

OpenStreetMap provides geographical information used to construct the nationwide
amenity dataset.

The original geographical data was obtained through Geofabrik and processed
into a structured dataset suitable for importing into PostgreSQL and PostGIS.

- [OpenStreetMap](https://www.openstreetmap.org/)
- [OpenStreetMap Copyright and Attribution](https://www.openstreetmap.org/copyright)
- [Geofabrik Downloads](https://download.geofabrik.de/)

OpenStreetMap data is made available under the Open Database License (ODbL).

### County Boundaries

Irish county boundary data was used to associate geographical locations with
their respective counties.

Geographical boundary datasets were obtained from geoBoundaries and
Tailte Éireann.

- [geoBoundaries](https://www.geoboundaries.org/)
- [Tailte Éireann](https://www.tailte.ie/)

### Demonstration Property Dataset

The demonstration property dataset contains 1,040 properties, with an original
sample of 40 properties from each of the 26 counties.

Property locations are based on real geographical building coordinates.
Property attributes such as asking prices, bedroom counts, floor areas and
listing descriptions are generated for demonstration purposes.

**These properties are not genuine property advertisements and should not be
interpreted as properties currently available for sale.**

### Processed Datasets

The processed datasets are included in the repository:

```text
nearme/data/processed/
├── ireland_amenities.json
└── ireland_properties.json
```

This allows the application database to be populated without downloading and
processing the original nationwide geographical datasets again.

---

## Repository Structure

```text
nearme-local-amenities-finder/
├── nearme/
│   ├── accounts/
│   ├── cities_api/
│   ├── properties/
│   ├── mapping/
│   ├── spatial_analysis/
│   ├── hello_map/
│   │   ├── settings.py
│   │   └── settings_production.py
│   ├── data/
│   │   └── processed/
│   │       ├── ireland_amenities.json
│   │       └── ireland_properties.json
│   ├── static/
│   │   ├── css/
│   │   ├── js/
│   │   └── pwa/
│   ├── templates/
│   ├── Dockerfile
│   ├── compose.yaml
│   ├── compose.production.yaml
│   ├── Caddyfile
│   ├── requirements.txt
│   └── manage.py
├── .gitignore
└── README.md
```

---

## Local Installation

### Prerequisites

- Git
- Docker
- Docker Compose

### 1. Clone the Repository

```bash
git clone --branch ca2-property https://github.com/mcasey21/nearme-local-amenities-finder.git

cd nearme-local-amenities-finder/nearme
```

### 2. Configure Environment Variables

Create a `.env` file within the `nearme/` directory.

```env
POSTGRES_DB=nearme
POSTGRES_USER=nearme
POSTGRES_PASSWORD=replace_with_database_password

DATABASE_HOST=db
DATABASE_PORT=5432

DJANGO_SECRET_KEY=replace_with_django_secret_key
DJANGO_DEBUG=True

PGADMIN_DEFAULT_EMAIL=admin@example.com
PGADMIN_DEFAULT_PASSWORD=replace_with_pgadmin_password
```

Replace the placeholder credentials with appropriate values.

Environment files containing credentials must not be committed to version
control.

### 3. Build and Start the Application

```bash
docker compose up --build -d
```

### 4. Apply Database Migrations

```bash
docker compose exec web python manage.py migrate
```

### 5. Import Geographical Datasets

Import the amenity dataset:

```bash
docker compose exec web python manage.py import_amenities --file data/processed/ireland_amenities.json
```

Import the property dataset:

```bash
docker compose exec web python manage.py import_properties --file data/processed/ireland_properties.json
```

### 6. Create an Administrator

```bash
docker compose exec web python manage.py createsuperuser
```

### 7. Access the Application

| Service | URL |
|---|---|
| NearMe Property | http://localhost:8000 |
| Django Administration | http://localhost:8000/admin/ |
| pgAdmin | http://localhost:5050 |

### Stop the Application

```bash
docker compose down
```

The PostgreSQL database is stored in a persistent Docker volume, allowing
application data to remain available between container restarts.

---

## REST API

The application uses Django REST Framework to provide geographical and
property-related API endpoints.

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/properties/` | Retrieve and filter property listings |
| GET | `/api/properties/<id>/` | Retrieve an individual property |
| GET | `/api/amenities/bbox/` | Retrieve amenities within map boundaries |
| POST | `/api/neighbourhood/polygon/` | Analyse a geographical polygon |
| GET | `/api/favourites/` | Retrieve the authenticated user's favourites |
| POST | `/api/favourites/` | Save a property to favourites |
| DELETE | `/api/favourites/<property_id>/` | Remove a saved property |
| GET / POST | `/api/manage/properties/create/` | Administrator property creation |

### Example Property Query

Retrieve properties located in County Louth with a maximum price of €350,000:

```text
/api/properties/?county=Louth&price__lte=350000
```

The API supports property filtering, spatial filtering, ordering and
pagination.

Authentication and permission checks are applied to restricted endpoints.

---

## Cloud Deployment

The production application is hosted on a Microsoft Azure virtual machine.

### Azure Infrastructure

| Configuration | Value |
|---|---|
| Cloud provider | Microsoft Azure |
| Resource group | nearme-rg |
| Virtual machine | nearme-vm |
| Region | Sweden Central |
| Operating system | Ubuntu Server 24.04 LTS |
| Deployment method | Docker Compose |
| Reverse proxy | Caddy |
| Application server | Gunicorn |
| Database | PostgreSQL with PostGIS |
| Encryption | HTTPS/TLS |

### Production Containers

| Container | Responsibility |
|---|---|
| web | Django, Gunicorn and WhiteNoise |
| db | PostgreSQL and PostGIS |
| caddy | Reverse proxy and HTTPS certificate management |

### Production Configuration

Production deployment uses a separate Docker Compose configuration and
Django settings module.

```text
compose.production.yaml
hello_map/settings_production.py
Caddyfile
```

Production credentials are stored in a separate `.env.production` file,
which is excluded from version control and Docker image builds.

The production application is started using:

```bash
docker compose --env-file .env.production \
    -f compose.production.yaml up --build -d
```

The production configuration provides:

- Automatic database migrations.
- Static file collection.
- Gunicorn application serving.
- Automatic HTTPS certificate management.
- Persistent database storage.
- Automatic container restarts.
- Separate development and production environments.

---

## Security

The production deployment incorporates several application and infrastructure
security measures:

- HTTPS encryption using Caddy.
- Restricted SSH access through Azure network security rules.
- SSH key-based server authentication.
- Django password hashing.
- Cross-Site Request Forgery (CSRF) protection.
- Session-based authentication.
- Role-based administrative permissions.
- Secure session and CSRF cookies.
- Disabled Django debug mode in production.
- Restricted allowed hostnames.
- Restricted cross-origin requests.
- Environment-based credential management.
- Private application and database container ports.

Only the required public web ports are exposed for application access.

---

## Progressive Web Application Installation

NearMe Property can be installed directly from a supported web browser without
requiring an application store.

### iOS

1. Open NearMe Property in Safari.
2. Select the Share button.
3. Select Add to Home Screen.
4. Enable Open as Web App if available.
5. Select Add.
6. Launch NearMe from the home screen.

### Android

1. Open NearMe Property in a supported browser.
2. Open the browser menu.
3. Select Install App or Add to Home Screen.
4. Confirm the installation.
5. Launch NearMe from the application launcher.

---

## Application Screenshots

### Main Interface
The main property discovery interface featuring interactive mapping, property listings and search filters.

![Main Interface](nearme/docs/screenshots/main-interface.png)

### Property Filtering
Filtering properties based on location, price, property type and other property characteristics.

![Property Filtering](nearme/docs/screenshots/property-filtering.png)

### Amenity Filtering
Advanced spatial filtering based on property proximity to selected amenity categories.

![Amenity Filtering](nearme/docs/screenshots/amenity-filtering.png)

### Personalised Lifestyle Scoring
Property ranking based on user-defined lifestyle preferences and proximity to relevant amenities.

![Lifestyle Scoring](nearme/docs/screenshots/lifestyle-score.png)

### Nearby Amenities
Spatial proximity analysis displaying nearby amenities and their geographical distances.

![Nearby Amenities](nearme/docs/screenshots/nearby-amenities.png)

### Polygon-Based Neighbourhood Analysis
Custom geographical area selection with property statistics, amenity breakdowns and neighbourhood analysis.

![Polygon Analysis](nearme/docs/screenshots/polygon-analysis.png)

### Saved Properties
Persistent property favourites associated with individual user accounts.

![Saved Properties](nearme/docs/screenshots/saved-properties.png)

### User Authentication
The NearMe login interface providing access to personalised application functionality.

![Login Page](nearme/docs/screenshots/login-page.png)

### Administrator Property Creation
Administrator functionality for creating property listings and selecting geographical coordinates directly on the map.

![Property Creation](nearme/docs/screenshots/property-add.png)


---

## Current Limitations

- Property listings contain demonstration data rather than live property
  advertisements.
- Amenity accuracy depends on the completeness of OpenStreetMap data.
- The geographical datasets represent a snapshot of the original data sources.
- Proximity calculations are based on geographical distance rather than road
  network travel distance.
- Nationwide lifestyle scoring queries can require additional processing time.
- Live property searches and map tiles require an internet connection.
- The current deployment operates on a single Azure virtual machine.

---

## Future Improvements

Potential extensions to the platform include:

- Integration with genuine property listing datasets.
- Road network routing and travel-time analysis.
- Public transport journey analysis.
- School catchment area integration.
- Property price heatmaps.
- Historical property price analysis.
- Neighbourhood comparison tools.
- Saved search preferences.
- Property alerts and notifications.
- Optimised and precomputed lifestyle scoring.
- Additional geographical datasets.
- Automated CI/CD deployment using GitHub Actions.
- Horizontal application scaling.

---

## Project Evolution

NearMe Property was developed as an extension of the original NearMe Local
Amenities Finder created for Continuous Assessment 1.

The second phase of development expanded the original application through:

- Nationwide geographical coverage.
- Introduction of a property database.
- Advanced spatial property filtering.
- Personalised lifestyle scoring.
- Polygon-based neighbourhood analysis.
- Persistent user accounts and property favourites.
- Enhanced administrative functionality.
- A redesigned responsive user interface.
- Progressive Web Application support.
- Production cloud deployment.

The original CA1 application is retained on the `main` branch.

The completed CA2 application is available on the `ca2-property` branch.

---

## References

- [Django Documentation](https://docs.djangoproject.com/)
- [GeoDjango Documentation](https://docs.djangoproject.com/en/5.2/ref/contrib/gis/)
- [Django REST Framework](https://www.django-rest-framework.org/)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)
- [PostGIS Documentation](https://postgis.net/documentation/)
- [Leaflet.js Documentation](https://leafletjs.com/)
- [Leaflet.Draw](https://github.com/Leaflet/Leaflet.draw)
- [OpenStreetMap](https://www.openstreetmap.org/)
- [Geofabrik](https://download.geofabrik.de/)
- [geoBoundaries](https://www.geoboundaries.org/)
- [Tailte Éireann](https://www.tailte.ie/)
- [Docker Documentation](https://docs.docker.com/)
- [Microsoft Azure Documentation](https://learn.microsoft.com/en-us/azure/)
- [Caddy Documentation](https://caddyserver.com/docs/)
- [Gunicorn Documentation](https://docs.gunicorn.org/)
- [WhiteNoise Documentation](https://whitenoise.readthedocs.io/)
- [MDN Progressive Web Apps](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps)

---

Developed as part of the Advanced Web Mapping module at Technological
University Dublin.

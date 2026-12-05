// Polygon neighbourhood analysis

const POLYGON_API_URL = '/api/neighbourhood/polygon/';

const polygonLayer = L.featureGroup().addTo(map);

const polygonAmenityLayer = L.layerGroup().addTo(map);

const polygonPropertyLayer = L.layerGroup().addTo(map);

let polygonDrawer = null;
let polygonDrawing = false;
let polygonRequest = null;


// Start drawing a neighbourhood
function startPolygonDrawing() {

    clearPolygonAnalysis();

    polygonDrawing = true;

    document.getElementById('polygonStatus').textContent =
        'Click the map to draw your area. Click the first point to finish.';

    polygonDrawer = new L.Draw.Polygon(map, {

        allowIntersection: false,

        shapeOptions: {
            color: '#07583c',
            weight: 3,
            fillColor: '#07583c',
            fillOpacity: 0.08
        }

    });

    polygonDrawer.enable();
}


// Handle the completed polygon
map.on(L.Draw.Event.CREATED, event => {

    if (event.layerType !== 'polygon') {
        return;
    }

    polygonLayer.clearLayers();

    polygonLayer.addLayer(event.layer);

    polygonDrawing = false;

    const geometry = event.layer.toGeoJSON().geometry;

    analyseNeighbourhood(geometry);

});


// Handle cancellation of drawing
map.on('draw:drawstop', () => {

    polygonDrawing = false;

});


// Send polygon to the Django API
async function analyseNeighbourhood(geometry) {

    const status = document.getElementById('polygonStatus');

    if (polygonRequest) {
        polygonRequest.abort();
    }

    const controller = new AbortController();

    polygonRequest = controller;

    status.textContent = 'Analysing neighbourhood...';

    try {

        const csrfToken = document.querySelector(
            '[name=csrfmiddlewaretoken]'
        ).value;

        const response = await fetch(POLYGON_API_URL, {

            method: 'POST',

            signal: controller.signal,

            headers: {
                'Content-Type': 'application/json',
                'X-CSRFToken': csrfToken
            },

            body: JSON.stringify({
                geometry: geometry
            })

        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.error || 'Neighbourhood analysis failed.'
            );
        }

        if (controller.signal.aborted) {
            return;
        }

        displayPolygonResults(data);

        displayPolygonAmenities(data.amenities);

        displayPolygonProperties(data.properties);

        status.textContent = 'Neighbourhood analysis complete.';

    } catch (error) {

        if (error.name !== 'AbortError') {

            status.textContent = error.message;

            console.error(error);

        }

    } finally {

        if (polygonRequest === controller) {
            polygonRequest = null;
        }

    }
}


// Display neighbourhood statistics
function displayPolygonResults(data) {

    const container = document.getElementById(
        'polygonResults'
    );

    const averagePrice =
        data.property_statistics.average_price;

    const maximumCount = Math.max(
        1,
        ...data.category_breakdown.map(item => item.total)
    );

    container.innerHTML = `

        <div class="neighbourhood-statistics">

            <h4>Neighbourhood Summary</h4>

            <div class="neighbourhood-stat-grid">

                <div class="neighbourhood-stat">
                    <span>Area</span>
                    <strong>${Number(data.area_km2)} km²</strong>
                </div>

                <div class="neighbourhood-stat">
                    <span>Amenities</span>
                    <strong>
                        ${Number(data.amenity_count).toLocaleString()}
                    </strong>
                </div>

                <div class="neighbourhood-stat">
                    <span>Demo Properties</span>
                    <strong>${Number(data.property_count)}</strong>
                </div>

                <div class="neighbourhood-stat">
                    <span>Average Demo Price</span>
                    <strong>
                        ${averagePrice != null
                            ? formatPropertyPrice(averagePrice)
                            : 'N/A'}
                    </strong>
                </div>

            </div>

            <p class="amenity-density">
                ${Number(data.amenity_density)}
                amenities per km²
            </p>

            <h4>Amenity Breakdown</h4>

            ${data.category_breakdown.map(item => {

                const config =
                    AMENITY_CATEGORIES[item.category];

                const label = config?.label || 'Other';

                const colour = config?.colour || '#07583c';

                const width =
                    Number(item.total) / maximumCount * 100;

                return `

                    <div class="neighbourhood-category">

                        <div class="neighbourhood-category-label">
                            <span>${label}</span>
                            <strong>${Number(item.total)}</strong>
                        </div>

                        <div class="neighbourhood-bar">

                            <div
                                class="neighbourhood-bar-fill"
                                style="
                                    width: ${width}%;
                                    background: ${colour};
                                "
                            ></div>

                        </div>

                    </div>

                `;

            }).join('')}

            ${data.amenities_truncated
                ? '<p>Only the first 2,000 amenity markers are displayed.</p>'
                : ''}

        </div>

    `;
}


// Display amenities inside the polygon
function displayPolygonAmenities(amenities) {

    polygonAmenityLayer.clearLayers();

    amenities.forEach(amenity => {

        const colour =
            AMENITY_CATEGORIES[amenity.category]?.colour
            || '#07583c';

        const marker = L.circleMarker(

            [
                Number(amenity.latitude),
                Number(amenity.longitude)
            ],

            {
                radius: 7,
                color: colour,
                fillColor: colour,
                fillOpacity: 0.8,
                weight: 2
            }

        );

        const popup = document.createElement('div');

        popup.textContent = amenity.name;

        marker.bindPopup(popup);

        marker.addTo(polygonAmenityLayer);

    });
}


// Display properties inside the polygon
function displayPolygonProperties(properties) {

    polygonPropertyLayer.clearLayers();

    properties.forEach(property => {

        const icon = L.divIcon({

            className: 'property-marker',

            html: `
                <div class="property-price">
                    ${formatMarkerPrice(property.price)}
                </div>
            `,

            iconSize: [70, 30],
            iconAnchor: [35, 15]

        });

        L.marker(

            [
                Number(property.latitude),
                Number(property.longitude)
            ],

            { icon: icon }

        )
        .bindPopup(createPropertyPopup(property))
        .addTo(polygonPropertyLayer);

    });
}


// Clear neighbourhood analysis
function clearPolygonAnalysis() {

    if (polygonDrawer && polygonDrawer.enabled()) {
        polygonDrawer.disable();
    }

    polygonDrawing = false;

    if (polygonRequest) {
        polygonRequest.abort();
        polygonRequest = null;
    }

    polygonLayer.clearLayers();
    polygonAmenityLayer.clearLayers();
    polygonPropertyLayer.clearLayers();

    document.getElementById('polygonResults').innerHTML = '';

    document.getElementById('polygonStatus').textContent = '';

}


// Connect the interface buttons
document.addEventListener('DOMContentLoaded', () => {

    document.getElementById('drawPolygonBtn')
        .addEventListener('click', startPolygonDrawing);

    document.getElementById('clearPolygonBtn')
        .addEventListener('click', clearPolygonAnalysis);

});
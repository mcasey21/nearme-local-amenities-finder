// Property API endpoint
const PROPERTY_API_URL = '/api/properties/';

// Store property data
let propertiesData = [];

// Create a separate clustered property layer
const propertyLayer = L.markerClusterGroup({
    chunkedLoading: true,
    maxClusterRadius: 50,
    disableClusteringAtZoom: 16
}).addTo(map);


// Load properties from the API
async function loadProperties() {

    try {

        let allProperties = [];
        let nextUrl = PROPERTY_API_URL;

        // Retrieve all pages of property listings
        while (nextUrl) {

            const response = await fetch(nextUrl);

            if (!response.ok) {
                throw new Error(`HTTP error: ${response.status}`);
            }

            const data = await response.json();

            allProperties = allProperties.concat(
                data.results || data
            );

            nextUrl = data.next || null;
        }

        propertiesData = allProperties;

        displayPropertyMarkers(propertiesData);

        console.log(
            `Loaded ${propertiesData.length} properties`
        );

    } catch (error) {

        console.error('Error loading properties:', error);
    }
}


// Format property prices
function formatPropertyPrice(price) {

    return new Intl.NumberFormat('en-IE', {
        style: 'currency',
        currency: 'EUR',
        maximumFractionDigits: 0
    }).format(Number(price));
}


// Format shorter prices for map markers
function formatMarkerPrice(price) {

    return `€${Math.round(Number(price) / 1000)}k`;
}


// Escape external text before inserting it into HTML
function escapePropertyText(value) {

    const element = document.createElement('div');

    element.textContent = value ?? '';

    return element.innerHTML;
}


// Display property markers
function displayPropertyMarkers(properties) {

    propertyLayer.clearLayers();

    const propertyMarkers = [];

    properties.forEach(property => {

        const latitude = Number(property.latitude);
        const longitude = Number(property.longitude);

        if (
            !Number.isFinite(latitude) ||
            !Number.isFinite(longitude)
        ) {
            return;
        }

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

        const marker = L.marker(
            [latitude, longitude],
            { icon: icon }
        );

        marker.bindPopup(
            createPropertyPopup(property)
        );

        propertyMarkers.push(marker);

    });

    propertyLayer.addLayers(propertyMarkers);
}


// Create a property information popup
function createPropertyPopup(property) {

    return `
        <div class="property-popup">

            ${property.is_demo
                ? '<span class="demo-label">Demonstration listing</span>'
                : ''}

            <h2>${formatPropertyPrice(property.price)}</h2>

            <h3>${escapePropertyText(property.title)}</h3>

            <p>${escapePropertyText(property.address)}</p>

            <hr>

            <p>
                <strong>Bedrooms:</strong>
                ${Number(property.bedrooms)}
            </p>

            <p>
                <strong>Bathrooms:</strong>
                ${Number(property.bathrooms)}
            </p>

            <p>
                <strong>Floor area:</strong>
                ${Number(property.floor_area)} m²
            </p>

            <p>
                <strong>Property type:</strong>
                ${escapePropertyText(property.property_type_display)}
            </p>

            <p>
                <strong>BER rating:</strong>
                ${escapePropertyText(property.ber_rating)}
            </p>

            <button
                class="property-amenities-button"
                onclick="analysePropertyLocation(${Number(property.id)})"
            >
                Explore Nearby Amenities
            </button>

        </div>
    `;
}


// Reuse existing NearMe proximity functionality
function analysePropertyLocation(propertyId) {

    const property = propertiesData.find(
        item => item.id === propertyId
    );

    if (!property) {
        return;
    }

    map.closePopup();

    map.setView([
        Number(property.latitude),
        Number(property.longitude)
    ], 15);

    selectOrigin({
        name: property.title,
        category: 'Property',
        latitude: property.latitude,
        longitude: property.longitude
    });

    document.getElementById('nearestBtn').click();
}


// Load properties when the application starts
document.addEventListener(
    'DOMContentLoaded',
    loadProperties
);
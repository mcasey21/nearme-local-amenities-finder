// Property API endpoint
const PROPERTY_API_URL = '/api/properties/';

const IRISH_COUNTIES = [
    'Carlow', 'Cavan', 'Clare', 'Cork',
    'Donegal', 'Dublin', 'Galway', 'Kerry',
    'Kildare', 'Kilkenny', 'Laois', 'Leitrim',
    'Limerick', 'Longford', 'Louth', 'Mayo',
    'Meath', 'Monaghan', 'Offaly', 'Roscommon',
    'Sligo', 'Tipperary', 'Waterford',
    'Westmeath', 'Wexford', 'Wicklow'
];

const PROPERTY_BER_RATINGS = [
    'A1', 'A2', 'A3',
    'B1', 'B2', 'B3',
    'C1', 'C2', 'C3',
    'D1', 'D2',
    'E1', 'E2', 'F', 'G', 'Unknown'
];

// Store property data
let propertiesData = [];

// Create a separate clustered property layer
const propertyLayer = L.markerClusterGroup({
    chunkedLoading: true,
    maxClusterRadius: 50,
    disableClusteringAtZoom: 16
}).addTo(map);


// Track active property requests
let activePropertyRequest = null;

// Load properties using optional search filters
async function loadProperties(params = new URLSearchParams()) {

    if (activePropertyRequest) {
        activePropertyRequest.abort();
    }

    const controller = new AbortController();
    activePropertyRequest = controller;

    const countElement = document.getElementById('propertyCount');

    countElement.textContent = 'Searching properties...';

    try {

        let allProperties = [];

        let nextUrl = `${PROPERTY_API_URL}?${params.toString()}`;

        // Retrieve all matching pages
        while (nextUrl) {

            const response = await fetch(nextUrl, {
                signal: controller.signal
            });

            if (!response.ok) {
                throw new Error(`HTTP error: ${response.status}`);
            }

            const data = await response.json();

            allProperties = allProperties.concat(
                data.results || data
            );

            nextUrl = data.next || null;
        }

        if (controller.signal.aborted) {
            return;
        }

        propertiesData = allProperties;

        displayPropertyMarkers(propertiesData);

        countElement.textContent =
            `${propertiesData.length.toLocaleString()} properties found`;

        console.log(
            `Loaded ${propertiesData.length} properties`
        );

    } catch (error) {

        if (error.name !== 'AbortError') {

            console.error('Error loading properties:', error);

            countElement.textContent =
                'Failed to load properties.';
        }

    } finally {

        if (activePropertyRequest === controller) {
            activePropertyRequest = null;
        }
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

// Populate property filter dropdowns
function populatePropertyFilters() {

    const countySelect =
        document.getElementById('propertyCounty');

    const berSelect =
        document.getElementById('berRating');

    IRISH_COUNTIES.forEach(county => {

        countySelect.add(
            new Option(county, county)
        );

    });

    PROPERTY_BER_RATINGS.forEach(rating => {

        berSelect.add(
            new Option(rating, rating)
        );

    });
}

// Collect property search parameters
function getPropertySearchParams() {

    const params = new URLSearchParams();

    const fields = {
        propertyCounty: 'county',
        propertySearch: 'search',
        minPrice: 'price__gte',
        maxPrice: 'price__lte',
        minBedrooms: 'bedrooms__gte',
        minBathrooms: 'bathrooms__gte',
        propertyType: 'property_type',
        berRating: 'ber_rating',
        minFloorArea: 'floor_area__gte'
    };

    Object.entries(fields).forEach(([elementId, apiField]) => {

        const value = document.getElementById(elementId)
            .value.trim();

        if (value !== '') {
            params.set(apiField, value);
        }

    });

    return params;
}


// Apply property filters
function applyPropertyFilters(event) {

    event.preventDefault();

    const minPrice = document.getElementById('minPrice').value;
    const maxPrice = document.getElementById('maxPrice').value;

    if (
        minPrice !== '' &&
        maxPrice !== '' &&
        Number(minPrice) > Number(maxPrice)
    ) {
        document.getElementById('propertyCount').textContent =
            'Minimum price cannot exceed maximum price.';

        return;
    }

    loadProperties(getPropertySearchParams());
}


// Reset property filters
function resetPropertyFilters() {

    document.getElementById('propertyFilterForm').reset();

    loadProperties();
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


document.addEventListener('DOMContentLoaded', () => {

    populatePropertyFilters();

    document.getElementById('propertyFilterForm')
        .addEventListener('submit', applyPropertyFilters);

    document.getElementById('resetPropertyFilters')
        .addEventListener('click', resetPropertyFilters);

    loadProperties();

});
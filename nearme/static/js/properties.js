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

const LIFESTYLE_CATEGORIES = {
    education: 'Education',
    transport: 'Public Transport',
    shopping: 'Shopping',
    healthcare: 'Healthcare',
    recreation: 'Recreation'
};

const LIFESTYLE_PROFILES = {
    none: [0, 0, 0, 0, 0],
    family: [5, 2, 3, 4, 4],
    commuter: [2, 5, 3, 1, 2],
    active: [1, 2, 2, 2, 5]
};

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

        renderPropertyList(true);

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
            {
                icon: icon,
                propertyId: property.id
            }
        );

        marker.bindPopup(
            createPropertyPopup(property)
        );

        marker.on('click', () => {
            selectPropertyCard(property.id);
        });

        propertyMarkers.push(marker);

    });

    propertyLayer.addLayers(propertyMarkers);
}


// Create a property information popup
function createPropertyPopup(property) {

    return `
        <div class="property-popup">

        <div class="popup-favourite">

            ${createFavouriteButton(property.id)}

        </div>

            ${property.is_demo
                ? '<span class="demo-label">Demonstration listing</span>'
                : ''}

            <h2>${formatPropertyPrice(property.price)}</h2>
            ${property.lifestyle_score != null ? `
                <div class="lifestyle-score">
                    <strong>
                        ${Math.round(property.lifestyle_score)}%
                        Lifestyle Match
                    </strong>

                    <div class="lifestyle-score-track">
                        <div
                            class="lifestyle-score-fill"
                            style="width: ${Math.max(
                                0,
                                Math.min(
                                    100,
                                    Number(property.lifestyle_score)
                                )
                            )}%"
                        ></div>
                    </div>
                </div>
            ` : ''}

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

// Generate spatial amenity filters
function buildSpatialPropertyFilters() {

    const container = document.getElementById(
        'spatialPropertyFilters'
    );

    container.innerHTML = Object.entries(AMENITY_CATEGORIES)
        .map(([category, config]) => `

            <div class="spatial-filter-row">

                <label>
                    <input
                        type="checkbox"
                        class="spatial-property-filter"
                        value="${category}"
                    >
                    ${config.label}
                </label>

                <select
                    class="spatial-distance"
                    id="distance_${category}"
                    disabled
                >
                    <option value="250">250 m</option>
                    <option value="500">500 m</option>
                    <option value="1000" selected>1 km</option>
                    <option value="2000">2 km</option>
                    <option value="3000">3 km</option>
                    <option value="5000">5 km</option>
                    <option value="10000">10 km</option>
                    <option value="20000">20 km</option>
                </select>

            </div>

        `).join('');

    // Enable distance selection when an amenity is selected
    container.querySelectorAll(
        '.spatial-property-filter'
    ).forEach(checkbox => {

        checkbox.addEventListener('change', () => {

            const distanceSelect = document.getElementById(
                `distance_${checkbox.value}`
            );

            distanceSelect.disabled = !checkbox.checked;

        });

    });
}

// Generate lifestyle preference sliders
function buildLifestyleFilters() {

    const container = document.getElementById(
        'lifestyleWeights'
    );

    const profileSelect = document.getElementById(
        'lifestyleProfile'
    );

    container.innerHTML = Object.entries(
        LIFESTYLE_CATEGORIES
    ).map(([category, label]) => `

        <div class="lifestyle-weight-row">

            <label for="weight_${category}">
                ${label}
            </label>

            <span id="weightValue_${category}">
                0
            </span>

            <input
                type="range"
                id="weight_${category}"
                class="lifestyle-slider"
                min="0"
                max="5"
                value="0"
                data-category="${category}"
            >

        </div>

    `).join('');


    // Apply preset lifestyle profiles
    profileSelect.addEventListener('change', () => {

        const weights = LIFESTYLE_PROFILES[
            profileSelect.value
        ];

        if (!weights) {
            return;
        }

        Object.keys(LIFESTYLE_CATEGORIES)
            .forEach((category, index) => {

                document.getElementById(
                    `weight_${category}`
                ).value = weights[index];

                document.getElementById(
                    `weightValue_${category}`
                ).textContent = weights[index];

            });
    });


    // Switch to custom profile when sliders change
    container.querySelectorAll('.lifestyle-slider')
        .forEach(slider => {

            slider.addEventListener('input', () => {

                profileSelect.value = 'custom';

                document.getElementById(
                    `weightValue_${slider.dataset.category}`
                ).textContent = slider.value;

            });

        });
}

/// Collect standard and spatial property filters
function getPropertySearchParams() {

    const params = new URLSearchParams();

    // Standard property filters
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

    // Spatial amenity requirements
    const selectedAmenities = document.querySelectorAll(
        '.spatial-property-filter:checked'
    );

    selectedAmenities.forEach(checkbox => {

        const category = checkbox.value;

        const distance = document.getElementById(
            `distance_${category}`
        ).value;

        params.set(`near_${category}`, distance);

    });

    // Include lifestyle preferences
    document.querySelectorAll('.lifestyle-slider')
        .forEach(slider => {

            const weight = Number(slider.value);

            if (weight > 0) {

                params.set(
                    `weight_${slider.dataset.category}`,
                    weight
                );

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


function resetPropertyFilters() {

    document.getElementById(
        'propertyFilterForm'
    ).reset();

    document.querySelectorAll('.spatial-distance')
        .forEach(select => {
            select.disabled = true;
        });

    document.querySelectorAll('.lifestyle-slider')
        .forEach(slider => {

            slider.value = 0;

            document.getElementById(
                `weightValue_${slider.dataset.category}`
            ).textContent = '0';

        });

    loadProperties();
}

// Reuse existing NearMe proximity functionality
function analysePropertyLocation(propertyId) {

    const property = propertiesData.find(

        p => Number(p.id) === Number(propertyId)

    ) || (

        typeof favouriteProperties !== 'undefined'

            ? favouriteProperties.find(
                p => Number(p.id) === Number(propertyId)
            )

            : undefined

    );

    if (!property) {
        return;
    }

    showExplorer();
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

    buildSpatialPropertyFilters();

    buildLifestyleFilters();

    document.getElementById('propertyFilterForm')
        .addEventListener('submit', applyPropertyFilters);

    document.getElementById('resetPropertyFilters')
        .addEventListener('click', resetPropertyFilters);

    loadProperties();

});
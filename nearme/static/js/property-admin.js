let propertyCreationActive = false;
let propertyCreationMarker = null;
let propertyCreationCSRF = '';

const CREATE_PROPERTY_URL =
    '/api/manage/properties/create/';


// Open the property creation form
async function openPropertyCreation() {

    const panel = document.getElementById(
        'propertyFormPanel'
    );

    const status = document.getElementById(
        'propertyCreationStatus'
    );

    if (propertyCreationActive) {
        return;
    }

    // Avoid conflicting map selection modes
    const amenityPanel = document.getElementById(
        'amenityFormPanel'
    );

    if (
        amenityPanel &&
        amenityPanel.getClientRects().length > 0
    ) {
        alert('Close the amenity form first.');
        return;
    }

    if (
        typeof polygonDrawing !== 'undefined' &&
        polygonDrawing
    ) {
        alert('Finish drawing your area first.');
        return;
    }

    propertyCreationActive = true;

    panel.hidden = false;

    status.textContent = 'Loading form...';

    try {

        const response = await fetch(
            CREATE_PROPERTY_URL
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error);
        }

        if (!propertyCreationActive) {
            return;
        }

        document.getElementById(
            'propertyFormFields'
        ).innerHTML = data.form_html;

        propertyCreationCSRF = data.csrf_token;

        status.textContent = '';

    } catch (error) {

        status.textContent = error.message;

    }
}


// Choose property location by clicking the map
function selectNewPropertyLocation(latlng) {

    const latitudeInput = document.querySelector(
        '#createPropertyForm [name=latitude]'
    );

    const longitudeInput = document.querySelector(
        '#createPropertyForm [name=longitude]'
    );

    if (!latitudeInput || !longitudeInput) {
        return;
    }

    latitudeInput.value = latlng.lat;

    longitudeInput.value = latlng.lng;

    if (propertyCreationMarker) {

        propertyCreationMarker.setLatLng(latlng);

    } else {

        propertyCreationMarker = L.marker(latlng)
            .addTo(map);

    }

    document.getElementById(
        'propertyLocationStatus'
    ).textContent =
        `Location: ${latlng.lat.toFixed(5)}, ` +
        `${latlng.lng.toFixed(5)}`;
}


// Save the new property
async function saveNewProperty(event) {

    event.preventDefault();

    const form = event.target;

    const status = document.getElementById(
        'propertyCreationStatus'
    );

    const saveButton = document.getElementById(
        'savePropertyBtn'
    );

    const formData = new FormData(form);

    if (
        !formData.get('latitude') ||
        !formData.get('longitude')
    ) {
        status.textContent =
            'Please select a location on the map.';

        return;
    }

    saveButton.disabled = true;

    status.textContent = 'Saving property...';

    try {

        const response = await fetch(
            CREATE_PROPERTY_URL,
            {
                method: 'POST',

                headers: {
                    'X-CSRFToken': propertyCreationCSRF
                },

                body: formData
            }
        );

        const data = await response.json();

        if (!response.ok) {

            const fieldErrors = Object.entries(
                data.fields || {}
            ).map(([field, errors]) =>

                `${field}: ${
                    errors.map(e => e.message).join(', ')
                }`

            ).join('\n');

            throw new Error(
                fieldErrors || data.error
            );

        }

        closePropertyCreation();

        // Reload properties using current search filters
        await loadProperties(
            getPropertySearchParams()
        );

        alert('Property created successfully.');

    } catch (error) {

        status.textContent = error.message;

    } finally {

        saveButton.disabled = false;

    }
}


// Close the property creation form
function closePropertyCreation() {

    propertyCreationActive = false;

    document.getElementById(
        'propertyFormPanel'
    ).hidden = true;

    document.getElementById(
        'createPropertyForm'
    ).reset();

    document.getElementById(
        'propertyCreationStatus'
    ).textContent = '';

    document.getElementById(
        'propertyLocationStatus'
    ).textContent =
        'Click on the map to choose the property location.';

    if (propertyCreationMarker) {

        map.removeLayer(propertyCreationMarker);

        propertyCreationMarker = null;

    }
}


// Register event listeners
document.addEventListener('DOMContentLoaded', () => {

    document.getElementById('addPropertyBtn')
        ?.addEventListener(
            'click',
            openPropertyCreation
        );

    document.getElementById('cancelPropertyBtn')
        ?.addEventListener(
            'click',
            closePropertyCreation
        );

    document.getElementById('createPropertyForm')
        ?.addEventListener(
            'submit',
            saveNewProperty
        );

});
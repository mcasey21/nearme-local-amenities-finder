// Presentation layer for NearMe Property. Existing API logic remains in properties.js.
const RESULTS_PER_PAGE = 10;
let listingPage = 1;
let selectedPropertyId = null;

function renderPropertyList(resetPage = false) {

    if (resetPage) {
        listingPage = 1;
        selectedPropertyId = null;
    }

    const list = document.getElementById('propertyList');
    const pagination = document.getElementById('listingPagination');
    const sort = document.getElementById('listingSort').value;

    // Choose between normal properties and saved properties
    const records = [
        ...(favouritesMode ? favouriteProperties : propertiesData)
    ];

    if (sort === 'match') {
        records.sort((a, b) =>
            (b.lifestyle_score ?? -1) - (a.lifestyle_score ?? -1)
            || Number(a.price) - Number(b.price)
        );
    } else if (sort === 'price-asc') {
        records.sort((a, b) => Number(a.price) - Number(b.price));
    } else if (sort === 'price-desc') {
        records.sort((a, b) => Number(b.price) - Number(a.price));
    }

    const pages = Math.max(1, Math.ceil(records.length / RESULTS_PER_PAGE));

    listingPage = Math.min(listingPage, pages);

    const start = (listingPage - 1) * RESULTS_PER_PAGE;
    const visible = records.slice(start, start + RESULTS_PER_PAGE);

    // Update the results heading
    document.getElementById('listingTitle').textContent =
        favouritesMode
            ? `Saved Properties (${records.length})`
            : `${records.length.toLocaleString()} properties found`;

    list.replaceChildren();

    // Handle empty results
    if (!records.length) {

        if (favouritesMode) {

            list.innerHTML = `
                <div class="favourites-empty">
                    <span>♡</span>
                    <h3>No saved properties</h3>
                    <p>Tap the heart on any property to save it here.</p>
                </div>
            `;

        } else {

            list.textContent =
                'No properties match your filters. Try changing your requirements.';

        }

        pagination.innerHTML = '';
        return;
    }

    // Generate property cards
    for (const property of visible) {

        const card = document.createElement('div');

        card.className = 'property-card';
        card.setAttribute('role', 'group');
        card.classList.toggle('selected', selectedPropertyId === property.id);
        card.dataset.propertyId = property.id;

        const score = property.lifestyle_score == null
            ? ''
            : `<span class="match-pill">${Math.round(Number(property.lifestyle_score))}% match</span>`;

        card.innerHTML = `

            ${createFavouriteButton(property.id)}

            <span class="property-art" aria-hidden="true">

                <svg viewBox="0 0 32 32"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.7"
                    stroke-linecap="round"
                    stroke-linejoin="round">

                    <path d="M3 15 16 4 29 15M7 13v15h18V13M13 28v-9h6v9"/>

                </svg>

                <small>${property.is_demo ? 'Demo' : 'Property'}</small>

            </span>

            <span class="property-card-content">

                ${score}

                <button type="button" class="card-price property-focus-btn">
                    ${formatPropertyPrice(property.price)}
                </button>

                <span class="card-title">
                    ${escapePropertyText(property.title)}
                </span>

                <span class="card-address">
                    ${escapePropertyText(property.address)}
                </span>

                <span class="card-specs">

                    <span>${Number(property.bedrooms)} beds</span>

                    <span>${Number(property.bathrooms)} baths</span>

                    <span>${Number(property.floor_area)} m²</span>

                    <span class="ber-pill">
                        BER ${escapePropertyText(property.ber_rating)}
                    </span>

                </span>

            </span>
        `;

        card.addEventListener('click', event => {

            // Do not open the property when clicking the heart
            if (event.target.closest('.favourite-btn')) {
                return;
            }

            focusProperty(property);

        });

        list.append(card);
    }

    list.scrollTop = 0;

    // Pagination
    pagination.innerHTML = `

        <button type="button" id="previousListingPage"
            ${listingPage === 1 ? 'disabled' : ''}>
            Previous
        </button>

        <span>
            ${start + 1}–${Math.min(start + RESULTS_PER_PAGE, records.length)}
            of ${records.length}
        </span>

        <button type="button" id="nextListingPage"
            ${listingPage >= pages ? 'disabled' : ''}>
            Next
        </button>

    `;

    document.getElementById('previousListingPage').onclick = () => {
        listingPage--;
        renderPropertyList();
    };

    document.getElementById('nextListingPage').onclick = () => {
        listingPage++;
        renderPropertyList();
    };

    updateFavouriteButtons();
}

function setMobileView(view) {
    document.querySelector('.workspace').dataset.mobileView = view;
    document.querySelectorAll('.mobile-tabs button').forEach(button => button.classList.toggle('active', button.dataset.view === view));
    if (view === 'map') map.invalidateSize();
}

function selectPropertyCard(id) {
    selectedPropertyId = id;
    document.querySelectorAll('.property-card').forEach(card => card.classList.toggle('selected', Number(card.dataset.propertyId) === Number(id)));
}

function focusProperty(property) {

    selectPropertyCard(property.id);
    setMobileView('map');

    if (!map.hasLayer(propertyLayer)) {
        map.addLayer(propertyLayer);
    }

    document.getElementById('toggleProperties')
        .setAttribute('aria-pressed', 'true');

    const marker = propertyLayer.getLayers().find(
        layer => Number(layer.options.propertyId) === Number(property.id)
    );

    if (marker) {

        map.setView(marker.getLatLng(), 16, {animate: false});

        propertyLayer.zoomToShowLayer(
            marker,
            () => marker.openPopup()
        );

    } else {

        const coordinates = [
            Number(property.latitude),
            Number(property.longitude)
        ];

        map.setView(coordinates, 16);

        L.popup()
            .setLatLng(coordinates)
            .setContent(createPropertyPopup(property))
            .openOn(map);

    }
}

function showExplorer(switchMobile = true) {

    // Exit favourites mode
    if (favouritesMode) {

        favouritesMode = false;

        renderPropertyList(true);

    }

    document.getElementById('favouritesNav')
        ?.classList.remove('nav-active');

    document.querySelector('.property-filters').hidden = true;

    document.getElementById('explorerSection').hidden = false;

    document.getElementById('searchNav')
        .classList.remove('nav-active');

    document.getElementById('explorerNav')
        .classList.add('nav-active');

    if (switchMobile) {
        setMobileView('filters');
    }
}

function showPropertySearch() {

    // Exit favourites mode
    if (favouritesMode) {

        favouritesMode = false;

        renderPropertyList(true);

    }

    document.getElementById('favouritesNav')
        ?.classList.remove('nav-active');

    document.querySelector('.property-filters').hidden = false;

    document.getElementById('explorerSection').hidden = true;

    document.getElementById('searchNav')
        .classList.add('nav-active');

    document.getElementById('explorerNav')
        .classList.remove('nav-active');

    setMobileView('filters');
}

function updateAmenityButtons() {
    const selected = getSelectedCategories();
    document.getElementById('toggleAmenities')
        .setAttribute(
            'aria-pressed',
            String(selected.length > 0)
        );
}

function setAmenityCategories(categories) {
    document.querySelectorAll('.category-filter').forEach(checkbox => { checkbox.checked = categories.includes(checkbox.value); });
    filterAmenities();
    updateAmenityButtons();
}

document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('listingSort').addEventListener('change', () => { listingPage = 1; renderPropertyList(); });
    document.getElementById('searchNav').addEventListener('click', showPropertySearch);
    document.getElementById('explorerNav').addEventListener('click', () => showExplorer());
    document.querySelectorAll('.mobile-tabs button').forEach(button => button.addEventListener('click', () => setMobileView(button.dataset.view)));
    document.getElementById('toggleProperties').addEventListener('click', event => {
        const visible = map.hasLayer(propertyLayer);
        if (visible) map.removeLayer(propertyLayer); else map.addLayer(propertyLayer);
        event.currentTarget.setAttribute('aria-pressed', String(!visible));
    });
    document.getElementById('toggleAmenities').addEventListener('click', () => setAmenityCategories(getSelectedCategories().length ? [] : Object.keys(AMENITY_CATEGORIES)));
    document.getElementById('categoryFilters').addEventListener('change', updateAmenityButtons);
    document.getElementById('legendToggle').addEventListener('click', event => {
        const legend = document.getElementById('mapLegend');
        legend.hidden = !legend.hidden;
        // Preserve the existing map.js legend listener without conflicting with it.
        document.getElementById('legendContent').classList.remove('collapsed');
        document.getElementById('legendArrow').textContent = legend.hidden ? '▼' : '▲';
        event.currentTarget.setAttribute('aria-expanded', String(!legend.hidden));
    });
    // Start with a clear property map.
    setAmenityCategories([]);
    map.zoomControl.setPosition('bottomright');
    map.invalidateSize();
    window.addEventListener('resize', () => map.invalidateSize());
});

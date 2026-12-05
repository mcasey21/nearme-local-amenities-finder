const FAVOURITES_API_URL = '/api/favourites/';

let favouriteIds = new Set();

let favouriteProperties = [];

let favouritesMode = false;

const pendingFavourites = new Set();


// Check if the user is logged in
function isUserAuthenticated() {

    return document.getElementById('accountContext')
        ?.dataset.authenticated === 'true';

}


// Retrieve the user's saved properties
async function loadFavourites() {

    if (!isUserAuthenticated()) {
        return;
    }

    const response = await fetch(FAVOURITES_API_URL);

    if (!response.ok) {
        throw new Error('Unable to load favourites.');
    }

    const data = await response.json();

    favouriteProperties = data.map(
        item => item.property
    );

    favouriteIds = new Set(

        favouriteProperties.map(
            property => Number(property.id)
        )

    );

    updateFavouriteButtons();

}


// Create a favourite heart button
function createFavouriteButton(propertyId) {

    const id = Number(propertyId);

    const saved = favouriteIds.has(id);

    return `

        <button
            type="button"
            class="favourite-btn ${saved ? 'is-favourite' : ''}"
            data-favourite-id="${id}"
            aria-pressed="${saved}"
            aria-label="${saved
                ? 'Remove from favourites'
                : 'Add to favourites'}"
            title="${saved
                ? 'Remove from favourites'
                : 'Add to favourites'}"
        >
            ${saved ? '♥' : '♡'}
        </button>

    `;
}


// Update all visible favourite buttons
function updateFavouriteButtons() {

    document.querySelectorAll('.favourite-btn')
        .forEach(button => {

            const id = Number(
                button.dataset.favouriteId
            );

            const saved = favouriteIds.has(id);

            button.classList.toggle(
                'is-favourite',
                saved
            );

            button.textContent = saved ? '♥' : '♡';

            button.setAttribute(
                'aria-pressed',
                String(saved)
            );

            const label = saved
                ? 'Remove from favourites'
                : 'Add to favourites';

            button.setAttribute('aria-label', label);

            button.title = label;

            button.disabled =
                pendingFavourites.has(id);

        });

    const nav = document.getElementById(
        'favouritesNav'
    );

    if (nav) {

        nav.textContent =
            `♡ Favourites (${favouriteIds.size})`;

    }
}


// Add or remove a favourite
async function toggleFavourite(propertyId) {

    const id = Number(propertyId);

    if (!isUserAuthenticated()) {

        const loginURL = document.getElementById(
            'accountContext'
        ).dataset.loginUrl;

        window.location.href =
            loginURL + '?next=' +
            encodeURIComponent('/');

        return;

    }

    if (pendingFavourites.has(id)) {
        return;
    }

    pendingFavourites.add(id);

    updateFavouriteButtons();

    const saved = favouriteIds.has(id);

    const csrfToken = document.querySelector(
        '#accountContext [name=csrfmiddlewaretoken]'
    ).value;

    try {

        const response = await fetch(

            `${FAVOURITES_API_URL}${id}/`,

            {

                method: saved ? 'DELETE' : 'POST',

                headers: {
                    'X-CSRFToken': csrfToken
                }

            }

        );

        const data = await response.json();

        if (!response.ok) {

            throw new Error(
                data.detail || 'Unable to save property.'
            );

        }

        if (data.is_favourite) {

            favouriteIds.add(id);

        } else {

            favouriteIds.delete(id);

        }

        await loadFavourites();

        if (favouritesMode) {

            renderPropertyList(true);

        }

    } catch (error) {

        console.error(error);

        alert(error.message);

    } finally {

        pendingFavourites.delete(id);

        updateFavouriteButtons();

    }
}


async function showFavourites() {

    try {

        await loadFavourites();

        showPropertySearch();

        favouritesMode = true;

        document.getElementById('searchNav')
            ?.classList.remove('nav-active');

        document.getElementById('explorerNav')
            ?.classList.remove('nav-active');

        document.getElementById('favouritesNav')
            ?.classList.add('nav-active');

        renderPropertyList(true);

        setMobileView('results');

    } catch (error) {

        console.error(error);

        alert(error.message);

    }
}


// Handle heart button clicks
document.addEventListener('click', event => {

    const button = event.target.closest(
        '.favourite-btn'
    );

    if (!button) {
        return;
    }

    event.preventDefault();

    event.stopPropagation();

    toggleFavourite(
        button.dataset.favouriteId
    );

}, true);


// Update hearts whenever a popup opens
map.on('popupopen', updateFavouriteButtons);


// Load favourites when the application starts
document.addEventListener('DOMContentLoaded', () => {

    document.getElementById('favouritesNav')
        ?.addEventListener(
            'click',
            showFavourites
        );

    loadFavourites().catch(console.error);

});
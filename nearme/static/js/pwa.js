// Register the NearMe service worker
if ('serviceWorker' in navigator) {

    window.addEventListener('load', async () => {

        try {

            const registration =
                await navigator.serviceWorker.register(
                    '/service-worker.js'
                );

            console.log(
                'NearMe service worker registered:',
                registration.scope
            );

        } catch (error) {

            console.error(
                'Service worker registration failed:',
                error
            );

        }

    });

}
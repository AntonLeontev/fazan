import './builder';
import Splide from '@splidejs/splide';

const siteHeader = document.querySelector('.site-header');

if (siteHeader) {
    function updateHeader() {
        siteHeader.classList.toggle('is-compact', window.scrollY > 32);
    }

    updateHeader();
    window.addEventListener('scroll', updateHeader, { passive: true });
}

const trailerGallery = document.querySelector('.trailer .splide');

function mountGallery(element) {
    return new Splide(element, {
        rewind: true,
        i18n: {
            prev: 'Предыдущее фото',
            next: 'Следующее фото',
            first: 'Первое фото',
            last: 'Последнее фото',
            carousel: 'Галерея',
            slide: 'Фото',
            select: 'Выбрать фото',
            slideX: 'Показать фото %s',
            slideLabel: '%s из %s',
        },
    }).mount();
}

if (trailerGallery) {
    mountGallery(trailerGallery);
}

document.querySelectorAll('a[aria-controls^="story-"]').forEach((trigger) => {
    const dialog = document.getElementById(trigger.getAttribute('aria-controls'));
    const slides = dialog.querySelector('.splide');
    let gallery;

    trigger.addEventListener('click', (event) => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || !dialog?.showModal) {
            return;
        }

        event.preventDefault();
        dialog.showModal();
        dialog.scrollTop = 0;
        if (slides) {
            gallery ??= mountGallery(slides);
            gallery.go(0);
        }
    });

    dialog.addEventListener('click', (event) => {
        if (event.target === dialog) {
            dialog.close();
        }
    });
});

const device = document.querySelector('#device');

if (device) {
    const markers = device.querySelectorAll('.device-marker');
    const counter = device.querySelector('.device-count');
    const gallery = new Splide(device.querySelector('.splide'), {
        start: 2,
        rewind: true,
        pagination: false,
        arrows: false,
        keyboard: 'focused',
        live: false,
        i18n: { carousel: 'Галерея', slide: 'Деталь', slideLabel: '%s из %s' },
    });

    function selectPart(index) {
        markers.forEach((marker, position) => {
            marker.setAttribute('aria-pressed', String(position === index));
        });
        counter.textContent = String(index + 1).padStart(2, '0');
        device.querySelector('[role="status"]').textContent = markers[index].getAttribute('aria-label');
    }

    markers.forEach((marker, index) => {
        marker.addEventListener('click', () => gallery.go(index));
    });
    device.querySelector('.device-prev').addEventListener('click', () => gallery.go('<'));
    device.querySelector('.device-next').addEventListener('click', () => gallery.go('>'));
    gallery.on('move', selectPart);
    gallery.mount();
    selectPart(gallery.index);
}

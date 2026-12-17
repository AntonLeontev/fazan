import './builder';
import Splide from '@splidejs/splide';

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

const detailPhoto = document.querySelector('#detail-photo');

document.querySelectorAll('[data-photo]').forEach((detail) => {
    detail.addEventListener('toggle', () => {
        if (detail.open) {
            detailPhoto.src = detail.dataset.photo;
            detailPhoto.alt = detail.querySelector('summary').textContent;
        }
    });
});

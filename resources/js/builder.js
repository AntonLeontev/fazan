import { configurations } from '../../content/3d/model-manifest.json';

const builder = document.querySelector('#builder');
const options = builder.querySelector('#options');
const discuss = builder.querySelector('#discuss');
const groups = [
    ['girder', 'Вилка', 'Телескопическая', 'Рычажная'],
    ['motorized', 'Привод', 'Задний', 'Полный'],
    ['upper_battery', 'Батареи', 'Одна', 'Две'],
    ['platform', 'Для ног', 'Педали', 'Площадка'],
    ['rack_case', 'Багажник', 'Без кейса', 'С кейсом'],
];

const selected = new Set();
let version = '';
let viewer;
let focus;

function assembly() {
    const girder = selected.has('girder');
    const hub = girder ? 'girder_standard' : 'standard';
    const parts = [
        'base',
        girder ? 'girder' : 'telescopic',
        selected.has('motorized') ? 'motorized' : hub,
        selected.has('platform') ? 'platform' : 'pedal_drive',
    ];
    if (selected.has('upper_battery')) parts.push('upper_battery');
    if (selected.has('rack_case')) parts.push('rack_case');
    return parts;
}

function applyPreset(preset) {
    selected.clear();
    for (const [id] of groups) {
        if (preset.components.includes(id)) selected.add(id);
    }
    update();
}

function update(target) {
    focus = target;
    viewer?.show(assembly(), focus);
    options.querySelectorAll('button').forEach(button => {
        button.setAttribute('aria-pressed', selected.has(button.name) === (button.value === 'on'));
    });
    const summary = groups.map(([id, label, off, on]) =>
        label + ' — ' + (selected.has(id) ? on : off).toLowerCase()
    );
    const url = new URL(discuss.href);
    const basis = version ? ' на основе варианта «' + version + '»' : '';
    url.searchParams.set('text', 'Никита, привет! Хочу обсудить сборку' + basis + '.\n' + summary.join('\n'));
    discuss.href = url.href;
}

for (const [id, label, off, on] of groups) {
    const field = document.createElement('fieldset');
    const legend = document.createElement('legend');
    legend.textContent = label;
    field.append(legend);
    for (const active of [false, true]) {
        const button = document.createElement('button');
        button.type = 'button';
        button.name = id;
        button.value = active ? 'on' : 'off';
        button.textContent = active ? on : off;
        button.addEventListener('click', () => {
            if (active) selected.add(id);
            else selected.delete(id);
            update(id);
        });
        field.append(button);
    }
    options.append(field);
}
applyPreset(configurations.default);

document.querySelectorAll('[data-version]').forEach(link => {
    link.addEventListener('click', () => {
        version = link.dataset.version.replaceAll('«', '„').replaceAll('»', '“');
        builder.querySelector('#choice').textContent = 'За основу берём «' + version + '»';
        const awd = ['Максимум', 'Чёрный № 22'].includes(version);
        applyPreset(configurations[awd ? 'girder-awd' : 'default']);
    });
});

const drawing = builder.querySelector('.drawing');
const observer = new IntersectionObserver(async ([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    const status = drawing.querySelector('p');
    try {
        const { createViewer } = await import('./viewer');
        viewer = await createViewer(drawing);
        viewer.show(assembly(), focus);
        status.hidden = true;
        drawing.querySelector('.camera').hidden = false;
    } catch (error) {
        console.error(error);
        drawing.querySelector('canvas').hidden = true;
        status.textContent = 'Не удалось открыть 3D-модель. Обнови страницу или выбери детали по списку.';
    }
}, { rootMargin: '600px' });
observer.observe(builder);

import { configurations } from '../../content/3d/model-manifest.json';

const builder = document.querySelector('#builder');
const options = builder.querySelector('#options');
const discuss = builder.querySelector('#discuss');
const presets = builder.querySelectorAll('[data-preset]');
const total = builder.querySelector('output');
const basePrice = Number(builder.dataset.basePrice);
const rubles = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 });

// Временные доплаты в рублях до подтверждения прайса мастерской.
const surcharges = {
    girder: 15000,
    motorized: 40000,
    upper_battery: 35000,
    platform: 5000,
    rack_case: 10000,
};
const groups = [
    ['girder', 'Вилка', 'Телескопическая', 'Рычажная'],
    ['motorized', 'Привод', 'Задний', 'Полный'],
    ['upper_battery', 'Батареи', 'Одна', 'Две'],
    ['platform', 'Для ног', 'Педали', 'Площадка'],
    ['rack_case', 'Багажник', 'Без кейса', 'С кейсом'],
];

const selected = new Set();
let galleryModel = '';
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

function price(parts) {
    return groups.reduce((sum, [id]) => sum + (parts.includes(id) ? surcharges[id] : 0), basePrice);
}

function applyPreset(preset, model = '') {
    galleryModel = model;
    selected.clear();
    for (const [id] of groups) {
        if (preset.components.includes(id)) selected.add(id);
    }
    update();
}

function update(target) {
    focus = target;
    const parts = assembly();
    viewer?.show(parts, focus);
    total.textContent = rubles.format(price(parts));
    let version = galleryModel;
    presets.forEach(button => {
        const preset = configurations[button.dataset.preset];
        const matches = groups.every(([id]) => selected.has(id) === preset.components.includes(id));
        button.setAttribute('aria-pressed', matches);
        if (matches && !galleryModel) version = button.dataset.version;
    });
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
presets.forEach(button => {
    const preset = configurations[button.dataset.preset];
    button.dataset.version = button.textContent;
    const amount = document.createElement('span');
    amount.textContent = '≈ ' + rubles.format(price(preset.components));
    button.append(amount);
    button.addEventListener('click', () => applyPreset(preset));
});
applyPreset(configurations.default);

document.querySelectorAll('a[data-version]').forEach(link => {
    link.addEventListener('click', () => {
        const version = link.dataset.version.replaceAll('«', '„').replaceAll('»', '“');
        applyPreset(configurations[version === 'Чёрный № 22' ? 'girder-awd' : 'default'], version);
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

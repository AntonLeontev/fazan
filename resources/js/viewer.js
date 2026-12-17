import base from '../../content/3d/fazan-base.glb?url';
import girder from '../../content/3d/fazan-girder.glb?url';
import girderStandard from '../../content/3d/fazan-girder_standard.glb?url';
import motorized from '../../content/3d/fazan-motorized.glb?url';
import pedalDrive from '../../content/3d/fazan-pedal_drive.glb?url';
import platform from '../../content/3d/fazan-platform.glb?url';
import rackCase from '../../content/3d/fazan-rack_case.glb?url';
import standard from '../../content/3d/fazan-standard.glb?url';
import telescopic from '../../content/3d/fazan-telescopic.glb?url';
import upperBattery from '../../content/3d/fazan-upper_battery.glb?url';
import { components } from '../../content/3d/model-manifest.json';
import { lineArt } from './line-art';

const partUrls = {
    'fazan-base.glb': base,
    'fazan-girder.glb': girder,
    'fazan-girder_standard.glb': girderStandard,
    'fazan-motorized.glb': motorized,
    'fazan-pedal_drive.glb': pedalDrive,
    'fazan-platform.glb': platform,
    'fazan-rack_case.glb': rackCase,
    'fazan-standard.glb': standard,
    'fazan-telescopic.glb': telescopic,
    'fazan-upper_battery.glb': upperBattery,
};

// These GLBs use indexed triangles in one binary chunk. Keep quantized
// platform vertices in their original format and let WebGL normalize them.
async function loadPart(gl, part) {
    const url = partUrls[part.glb];
    if (!url) throw new Error(`Missing model URL for ${part.glb}`);
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Failed to load ${part.glb}: HTTP ${response.status}`);
    const data = await response.arrayBuffer();
    const length = new DataView(data).getUint32(12, true);
    const scene = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 20, length)));
    const binary = new Uint8Array(data, 28 + length);

    function upload(target) {
        const buffer = gl.createBuffer();
        gl.bindBuffer(target, buffer);
        gl.bufferData(target, binary, gl.STATIC_DRAW);
        return buffer;
    }

    const vertices = upload(gl.ARRAY_BUFFER);
    const indices = upload(gl.ELEMENT_ARRAY_BUFFER);
    function accessor(index) {
        const attr = scene.accessors[index];
        const view = scene.bufferViews[attr.bufferView];
        return {
            type: attr.componentType, count: attr.count, normalized: !!attr.normalized,
            stride: view.byteStride ?? 0, offset: (view.byteOffset ?? 0) + (attr.byteOffset ?? 0),
        };
    }

    const meshes = scene.meshes.map(mesh => mesh.primitives.map(primitive => {
        const pos = accessor(primitive.attributes.POSITION);
        const vao = gl.createVertexArray();
        gl.bindVertexArray(vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 3, pos.type, pos.normalized, pos.stride, pos.offset);
        gl.bindVertexArray(null);
        return { vao, ...accessor(primitive.indices) };
    }));

    return (mounts, result) => {
        function visit(index, parent) {
            const node = scene.nodes[index];
            const transform = new DOMMatrix(parent);
            if (node.translation) transform.translateSelf(...node.translation);
            if (node.rotation) {
                const [x, y, z, w] = node.rotation;
                transform.rotateAxisAngleSelf(x, y, z, 2 * Math.acos(w) * 180 / Math.PI);
            }
            if (node.scale) transform.scaleSelf(...node.scale);
            const matrix = transform.toFloat32Array();
            if (node.name.startsWith('mount_')) mounts.set(node.name, matrix);
            if (node.mesh !== undefined) {
                for (const primitive of meshes[node.mesh]) {
                    result.push({ ...primitive, matrix, part: part.id, name: node.name });
                }
            }
            node.children?.forEach(child => visit(child, matrix));
        }
        // Both forks expose the axle in wheel-local coordinates.
        const mount = part.id === 'motorized' ? mounts.get('mount_wheel') ?? mounts.get(part.mount) : mounts.get(part.mount);
        scene.scenes[scene.scene ?? 0].nodes.forEach(root => visit(root, mount));
    };
}

// Centre in model metres, view height, yaw and pitch in degrees.
const views = {
    overview: [0, .56, 1.42, -24, 11],
    girder: [.53, .62, .92, -36, 10],
    motorized: [.65, .35, .86, -29, 13],
    upper_battery: [0, .68, .87, 22, 21],
    platform: [-.06, .27, .73, -25, 24],
    rack_case: [-.64, .79, .84, 34, 24],
};

const highlights = {
    girder: mesh => mesh.name === 'front_fork_mesh' || (mesh.part === 'girder'
        && !/rim|tire|brake|fender|grips|headlight|handlebar|controls|lever|stem|bar_clamp/.test(mesh.name)),
    motorized: mesh => ['standard', 'girder_standard', 'motorized'].includes(mesh.part),
    upper_battery: mesh => mesh.part === 'upper_battery' || mesh.name === 'battery_mesh',
    platform: mesh => ['platform', 'pedal_drive'].includes(mesh.part),
    rack_case: mesh => mesh.part === 'rack_case' || mesh.name === 'rear_rack_mesh',
};

export async function createViewer(container) {
    const canvas = container.querySelector('canvas');
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false });
    if (!gl) throw new Error('WebGL 2 unavailable');
    const renderer = lineArt(gl);
    const parts = new Map(await Promise.all(components.map(async part => [part.id, await loadPart(gl, part)])));
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let meshes = [];
    let pose = [...views.overview];
    let highlight = () => false;
    let animation;
    let drag;

    function draw() {
        const [x, y, height, yaw, pitch] = pose;
        const aspect = canvas.width / canvas.height;
        const scale = 2 / Math.max(height, height * 1.47 / aspect);
        const camera = new DOMMatrix().scaleSelf(scale / aspect, scale, -.4)
            .rotateSelf(pitch, 0, 0)
            .rotateSelf(0, yaw, 0)
            .translateSelf(-x, -y, 0);
        renderer.draw(camera, meshes, highlight);
    }

    function resize() {
        const width = Math.min(1800, canvas.clientWidth * 2);
        if (!width) return;
        renderer.resize(width, Math.round(width * canvas.clientHeight / canvas.clientWidth));
        draw();
    }
    new ResizeObserver(resize).observe(canvas);
    resize();

    function move(target) {
        cancelAnimationFrame(animation);
        drag = null;
        const start = [...pose];
        start[3] -= 360 * Math.round((start[3] - target[3]) / 360);
        if (start.every((value, i) => value === target[i])) {
            pose = [...target];
            draw();
            return;
        }
        const time = performance.now();
        function step(now) {
            const t = reduced.matches ? 1 : Math.min(1, Math.max(0, now - time) / 650);
            pose = target.map((value, i) => value + (start[i] - value) * (1 - t) ** 3);
            draw();
            if (t < 1) animation = requestAnimationFrame(step);
        }
        step(time);
    }

    function overview() {
        highlight = () => false;
        move(views.overview);
    }
    function turn(angle) {
        const next = [...pose];
        next[3] += angle;
        move(next);
    }
    container.querySelector('[data-overview]').onclick = overview;
    container.querySelectorAll('[data-turn]').forEach(button => {
        button.onclick = () => turn(Number(button.dataset.turn) * 30);
    });
    canvas.onkeydown = event => {
        if (event.key === 'ArrowLeft') turn(-30);
        if (event.key === 'ArrowRight') turn(30);
        if (event.key === 'Home') overview();
    };
    canvas.onpointerdown = event => {
        cancelAnimationFrame(animation);
        canvas.setPointerCapture(event.pointerId);
        drag = { x: event.clientX, yaw: pose[3] };
    };
    canvas.onpointermove = event => {
        if (!drag || !canvas.hasPointerCapture(event.pointerId)) return;
        pose[3] = drag.yaw + (event.clientX - drag.x) * 180 / canvas.clientWidth;
        draw();
    };
    canvas.onlostpointercapture = () => { drag = null; };

    return {
        show(ids, focus) {
            const mounts = new Map();
            meshes = [];
            for (const id of ids) parts.get(id)(mounts, meshes);
            highlight = highlights[focus] ?? (() => false);
            move(views[focus] ?? views.overview);
        },
    };
}

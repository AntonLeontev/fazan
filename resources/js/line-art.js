// Orthographic geometry pass. Store face normals and the selected part mask.
const geometry = `
uniform mat4 model;
uniform mat4 camera;
layout(location = 0) in vec3 position;
out vec3 world;
void main() {
    world = (model * vec4(position, 1.)).xyz;
    gl_Position = camera * vec4(world, 1.);
}`;

const normals = `
in vec3 world;
uniform float selected;
out vec4 color;
void main() {
    vec3 n = normalize(cross(dFdx(world), dFdy(world)));
    color = vec4(n * .5 + .5, selected);
}`;

const screen = `
out vec2 uv;
void main() {
    uv = vec2(gl_VertexID == 1 ? 2. : 0., gl_VertexID == 2 ? 2. : 0.);
    gl_Position = vec4(uv * 2. - 1., 0., 1.);
}`;

// Depth discontinuities reveal silhouettes, normal changes reveal creases.
// Compare opposite samples so a sloping plane doesn't produce a line.
const outlines = `
uniform sampler2D faces;
uniform sampler2D depths;
in vec2 uv;
out vec4 color;
float depth(vec2 p) { return texture(depths, p).r; }
float edge(vec2 stepUV, float z) {
    vec2 a = uv - stepUV, b = uv + stepUV;
    float jump = abs(depth(a) + depth(b) - 2. * z);
    float bend = distance(texture(faces, a).rgb, texture(faces, b).rgb);
    return max(smoothstep(.00045, .002, jump), smoothstep(.22, .45, bend));
}
void main() {
    vec2 px = 1. / vec2(textureSize(faces, 0));
    float z = depth(uv);
    float ink = max(edge(vec2(px.x, 0.), z), edge(vec2(0., px.y), z));
    float accent = texture(faces, uv).a;
    vec3 line = mix(vec3(.99, .97, .94), vec3(1., .75, 0.), accent);
    vec3 paper = vec3(.114, .11, .098) + line * (z < 1. ? .045 + .12 * accent : 0.);
    color = vec4(mix(paper, line, ink), 1.);
}`;

function program(gl, vertex, fragment) {
    const result = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, '#version 300 es\nprecision highp float;\n' + source);
        gl.compileShader(shader);
        gl.attachShader(result, shader);
        gl.deleteShader(shader);
    }
    gl.linkProgram(result);
    if (!gl.getProgramParameter(result, gl.LINK_STATUS)) {
        throw new Error(gl.getProgramInfoLog(result));
    }
    return result;
}

export function lineArt(gl) {
    const surface = program(gl, geometry, normals);
    const lines = program(gl, screen, outlines);
    const camera = gl.getUniformLocation(surface, 'camera');
    const model = gl.getUniformLocation(surface, 'model');
    const selected = gl.getUniformLocation(surface, 'selected');
    const frame = gl.createFramebuffer();
    gl.useProgram(lines);

    function attachment(unit, name, slot, internal, format, type) {
        const texture = gl.createTexture();
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.uniform1i(gl.getUniformLocation(lines, name), unit);
        for (const key of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) {
            gl.texParameteri(gl.TEXTURE_2D, key, gl.NEAREST);
        }
        for (const key of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) {
            gl.texParameteri(gl.TEXTURE_2D, key, gl.CLAMP_TO_EDGE);
        }
        gl.framebufferTexture2D(gl.FRAMEBUFFER, slot, gl.TEXTURE_2D, texture, 0);
        return (width, height) => {
            gl.activeTexture(gl.TEXTURE0 + unit);
            gl.texImage2D(gl.TEXTURE_2D, 0, internal, width, height, 0, format, type, null);
        };
    }

    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    const faces = attachment(0, 'faces', gl.COLOR_ATTACHMENT0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE);
    const depths = attachment(1, 'depths', gl.DEPTH_ATTACHMENT, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT);

    return {
        resize(width, height) {
            gl.canvas.width = width;
            gl.canvas.height = height;
            gl.viewport(0, 0, width, height);
            faces(width, height);
            depths(width, height);
        },
        draw(matrix, meshes, highlight) {
            gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
            gl.enable(gl.DEPTH_TEST);
            gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
            gl.useProgram(surface);
            gl.uniformMatrix4fv(camera, false, matrix.toFloat32Array());
            for (const mesh of meshes) {
                gl.bindVertexArray(mesh.vao);
                gl.uniformMatrix4fv(model, false, mesh.matrix);
                gl.uniform1f(selected, highlight(mesh) ? 1 : 0);
                gl.drawElements(gl.TRIANGLES, mesh.count, mesh.type, mesh.offset);
            }
            gl.bindVertexArray(null);
            gl.bindFramebuffer(gl.FRAMEBUFFER, null);
            gl.disable(gl.DEPTH_TEST);
            gl.useProgram(lines);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
        },
    };
}

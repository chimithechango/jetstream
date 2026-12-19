/*
 * A 2D square tunnel.
 * Ported from: https://www.shadertoy.com/view/Ms2SWW.
 * Copyright © 2013 Inigo Quilez.
 * YouTube: https://www.youtube.com/c/InigoQuilez
 * Website: https://iquilezles.org/
 * License: The MIT License.
 * SkSL version by Dani John (Rocksdanister): https://github.com/rocksdanister/weather
 * Changed for [jetstream]: turned into WebGL GLSL; mirrors the picture itself; darker, and fades out in the middle, where it would flicker.
 */

precision highp float;
// Defaults
uniform vec3      u_Resolution;
uniform float     u_Time;
uniform vec2      u_Mouse;
// Custom
uniform float u_Speed;
uniform int u_IsSquare;
// Textures
uniform sampler2D u_Texture;

vec2 mirrored(vec2 v) {
    vec2 m = mod(v, 2.);
    return mix(m, 2. - m, step(1., m));
}

void main() {
    vec2 fragCoord = gl_FragCoord.xy;
    // normalized coordinates
    vec2 p = (2. * fragCoord.xy - u_Resolution.xy) / u_Resolution.y - u_Mouse * 0.35;

    // angle of each pixel to the center of the screen
    float a = atan(p.y, p.x);

    float r = 0.;
    if(u_IsSquare > 0) {
        vec2 p2 = p * p, p4 = p2 * p2, p8 = p4 * p4;
        r = pow(p8.x + p8.y, 1.0 / 8.0);
    } else {
        // cylindrical tunne
        r = length(p);
    }

    // index texture by radious and angle 
    vec2 uv = vec2(0.3 / r + 0.2 * u_Time * u_Speed, 0.5 + a / 3.1415927);
    vec3 col = texture2D(u_Texture, mirrored(uv)).rgb;

    gl_FragColor = vec4(col * 0.62 * smoothstep(0.04, 0.8, r), 1.0);
}

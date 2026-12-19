/*
 * Wind of Change
 * Ported from: https://www.shadertoy.com/view/ldBSDd.
 * Copyright 2014 Roman Bobniev (FatumR).
 * Licensed under the Apache License, Version 2.0 (the "License").
 * SkSL version by Dani John (Rocksdanister): https://github.com/rocksdanister/weather
 * Changed for [jetstream]: turned into WebGL GLSL; it draws only the fog, see-through, so the page's own picture shows behind it
 * (laid over it and darkened a little, so text stays readable); depth parallax left out.
 */

precision highp float;
// Defaults
uniform vec3 u_Resolution;
uniform float u_Time;
// Custom
uniform vec3 u_Color1;
uniform vec3 u_Color2;
uniform float u_Speed;
uniform float u_Amplitude;

float rand(vec2 co) {
    return fract(sin(dot(co.xy, vec2(12.9898, 78.233))) * 43758.5453);
}

float rand2(vec2 co) {
    return fract(cos(dot(co.xy, vec2(12.9898, 78.233))) * 43758.5453);
}

    // Rough Value noise implementation
float valueNoiseSimple(vec2 vl) {
    float minStep = 1.;

    vec2 grid = floor(vl);
    vec2 gridPnt1 = grid;
    vec2 gridPnt2 = vec2(grid.x, grid.y + minStep);
    vec2 gridPnt3 = vec2(grid.x + minStep, grid.y);
    vec2 gridPnt4 = vec2(gridPnt3.x, gridPnt2.y);

    float s = rand2(grid);
    float t = rand2(gridPnt3);
    float u = rand2(gridPnt2);
    float v = rand2(gridPnt4);

    float x1 = smoothstep(0., 1., fract(vl.x));
    float interpX1 = mix(s, t, x1);
    float interpX2 = mix(u, v, x1);

    float y = smoothstep(0., 1., fract(vl.y));
    float interpY = mix(interpX1, interpX2, y);

    return interpY;
}

float fractalNoise(vec2 vl) {
    float persistance = 2.;
    float a = u_Amplitude;
    float rez = 0.;
    vec2 p = vl;

    for(int i = 0; i < 8; i++) {
        rez += a * valueNoiseSimple(p);
        a /= persistance;
        p *= persistance;
    }
    return rez;
}

float complexFBM(vec2 p) {
    float sound = 0.;
    float slow = u_Time / u_Speed;
    float fast = u_Time / (u_Speed / 5.);
    vec2 offset1 = vec2(slow, 0.); // Main front
    vec2 offset2 = vec2(sin(fast) * 0.1, 0.); // sub fronts

    return (1. + sound) * fractalNoise(p + offset1 + fractalNoise(p + fractalNoise(p + 2. * fractalNoise(p - offset2))));
}

void main() {
    vec2 uv = gl_FragCoord.xy / u_Resolution.y * vec2(0.6, 1.0);
    float fog = clamp(complexFBM(uv) * 1.6 - 0.25, 0., 1.);
    // Premultiplied: the fog covers the picture where it's thick and only dims it where it's thin.
    gl_FragColor = vec4(mix(u_Color2, u_Color1, fog) * 0.85 * fog, 0.28 + 0.55 * fog);
}

// الخلفية: أمواج ضوئية تتحرك ببطء كسديم في الفضاء. ترسم بنصف الدقة و30 إطارا، وتتوقف إذا الصفحة مخفية
(() => {
  const root = document.documentElement, c = document.createElement('canvas'); c.className = 'space'; c.setAttribute('aria-hidden', 'true');
  const gl = c.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' }); if (!gl) return; // بلا WebGL تبقى خلفية CSS
  const frag = `precision highp float; uniform vec2 r; uniform float t, d, s;
  float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  vec3 tone(int i){ if(i==0) return vec3(.12,.42,.96); if(i==1) return vec3(.36,.80,.16); if(i==2) return vec3(.08,.68,.95); if(i==3) return vec3(.90,.18,.25); return vec3(.14,.36,.92); }
  void main(){
    vec2 uv = gl_FragCoord.xy / r; float a = max(r.x / r.y, .9); vec2 p = vec2(uv.x * a, uv.y);
    vec3 night = mix(vec3(.008,.040,.130), vec3(.016,.085,.215), smoothstep(0., 1., uv.y + .25 * sin(p.x * 1.4 + t * .06)));
    vec3 day = mix(vec3(.875,.940,1.), vec3(.955,.980,1.), smoothstep(0., 1., uv.y + .3 * sin(p.x * 1.2 + t * .06)));
    for(int i = 0; i < 5; i++){
      float f = float(i), y = 1.02 - f * .215 + s * (.05 + f * .02) + .085 * sin(p.x * (1.5 + f * .22) + t * (.16 + f * .035) + f * 1.9) + .04 * sin(p.x * (3.1 - f * .2) - t * .21 + f * 2.6);
      float q = uv.y - y, veil = q < 0. ? exp(q * 5.5) : exp(-q * 60.), line = .0032 / (abs(q) + .0032), halo = exp(-abs(q) * 26.);
      vec3 k = tone(i);
      night += k * (veil * .20 + halo * .16) + mix(k, vec3(1.), .45) * line * .34;
      day = mix(day, mix(k, vec3(1.), .34), veil * .24); day = mix(day, vec3(1.), clamp(line * .4 + halo * .16, 0., .6));
    }
    vec2 g = gl_FragCoord.xy / r.y * 26.; vec2 id = floor(g); float n = h(id); vec2 o = fract(g) - .5 - (vec2(h(id + 3.1), h(id + 7.7)) - .5) * .7;
    float star = step(.80, n) * smoothstep(.13, .0, length(o)) * (.58 + .42 * sin(t * (.6 + n) + n * 40.));
    night += star * vec3(.82,.88,1.) * .9; 
    gl_FragColor = vec4(mix(day, night, d), 1.);
  }`;
  const make = (type, src) => { const x = gl.createShader(type); gl.shaderSource(x, src); gl.compileShader(x); return x; };
  const prog = gl.createProgram(); gl.attachShader(prog, make(gl.VERTEX_SHADER, 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }')); gl.attachShader(prog, make(gl.FRAGMENT_SHADER, frag)); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, 'p'); const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const u = Object.fromEntries(['r', 't', 'd', 's'].map(k => [k, gl.getUniformLocation(prog, k)]));
  let last = 0, clock = 40 + Math.random() * 60, timer = 0, lost = false;
  const draw = () => { if (lost) return; gl.uniform2f(u.r, c.width, c.height); gl.uniform1f(u.t, clock); gl.uniform1f(u.d, root.dataset.theme === 'dark' ? 1 : 0); gl.uniform1f(u.s, Math.min(scrollY / innerHeight, 3)); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  const size = () => { const k = Math.min(.7, 860 / Math.max(innerWidth, innerHeight)); c.width = Math.max(2, innerWidth * k | 0); c.height = Math.max(2, innerHeight * k | 0); gl.viewport(0, 0, c.width, c.height); draw(); };
  const tick = now => { timer = requestAnimationFrame(tick); if (now - last < 32) return; clock += Math.min((now - last) / 1000, .1) * 1.5; last = now; draw(); };
  const run = () => { cancelAnimationFrame(timer); if (root.dataset.motion === 'full' && !document.hidden) { last = performance.now(); timer = requestAnimationFrame(tick); } else draw(); };
  c.addEventListener('webglcontextlost', () => { lost = true; cancelAnimationFrame(timer); c.remove(); });
  root.insertBefore(c, document.body); size(); run(); // خارج body لأن اللوحة تعيد رسمه
  addEventListener('resize', size); document.addEventListener('visibilitychange', run); new MutationObserver(() => { draw(); run(); }).observe(root, { attributes: true, attributeFilter: ['data-theme', 'data-motion'] });
})();

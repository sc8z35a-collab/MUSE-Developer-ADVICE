/* ==========================================================================
   MUSE — Real-Time Procedural Graphics & Optical Lighting Engine
   - Custom GLSL WebGL Volumetric Fluted-Glass Caustics Shader (w/ Canvas2D fallback)
   - Sculptural T-Monolith Spotlight, Volumetric Motes & Optical Calibration Arcs
   - Spring-Damped Architectural Depth Parallax & Card Specular Reflection
   ========================================================================== */

(() => {
  const prefersReducedMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const state = {
    theme: document.documentElement.getAttribute("data-theme") || "sumi",
    targetMouseX: 0.62,
    targetMouseY: 0.36,
    mouseX: 0.62,
    mouseY: 0.36,
    tPanelOpen: false,
    tOpenTime: 0,
    hidden: document.hidden
  };

  /* ------------------------------------------------------------------------
     1. Ambient Gallery Volumetric Caustics Shader (WebGL + Canvas2D Fallback)
     ------------------------------------------------------------------------ */
  function createAmbientRenderer(canvas) {
    if (!canvas) return { render() {}, resize() {} };

    const gl =
      canvas.getContext("webgl", { alpha: true, antialias: false, powerPreference: "low-power" }) ||
      canvas.getContext("experimental-webgl", { alpha: true, antialias: false });

    if (gl) {
      const vsSource = `
        attribute vec2 aPos;
        varying vec2 vUv;
        void main() {
          vUv = aPos * 0.5 + 0.5;
          gl_Position = vec4(aPos, 0.0, 1.0);
        }
      `;

      const fsSource = `
        precision mediump float;
        varying vec2 vUv;
        uniform vec2 uRes;
        uniform float uTime;
        uniform vec2 uMouse;
        uniform float uThemeMix; // 0.0 = sumi, 1.0 = washi

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }

        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
            mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }

        float fbm(vec2 p) {
          float v = 0.0;
          float a = 0.52;
          mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
          for (int i = 0; i < 4; i++) {
            v += a * noise(p);
            p = rot * p * 2.04 + vec2(1.7, 9.2);
            a *= 0.5;
          }
          return v;
        }

        void main() {
          vec2 aspect = vec2(uRes.x / max(uRes.y, 1.0), 1.0);
          vec2 uv = vUv;
          vec2 p = (uv - 0.5) * aspect;
          vec2 m = (uMouse - 0.5) * aspect;

          float t = uTime * 0.14;

          // Domain-warped organic liquid light caustics
          vec2 q = vec2(
            fbm(p * 1.45 + vec2(t * 0.55, -t * 0.32)),
            fbm(p * 1.45 + vec2(-t * 0.42 + 4.3, t * 0.48 + 1.9))
          );

          float caustic = fbm(p * 1.95 + q * 1.85 + vec2(t * 0.25, t * 0.15));
          float ribbon = smoothstep(0.42, 0.86, caustic);

          // Soft architectural diagonal gallery light shaft
          float diag = p.x * 0.68 + p.y * 0.42;
          float shaft1 = exp(-pow((diag - 0.18 + sin(t * 0.7) * 0.08) * 2.6, 2.0));
          float shaft2 = exp(-pow((diag + 0.34 - cos(t * 0.5) * 0.07) * 3.4, 2.0)) * 0.55;
          float shafts = (shaft1 + shaft2) * (0.52 + 0.48 * ribbon);

          // Gentle fluted-glass vertical refraction shimmer on the right half
          float flute = 0.5 + 0.5 * sin(p.x * 26.0 + q.x * 3.2 + t * 0.9);
          float fluteMask = smoothstep(-0.15, 0.85, p.x) * 0.16;
          float flutedLight = flute * fluteMask * ribbon;

          // Interactive damped cursor light field
          float dist = length(p - m);
          float cursorGlow = exp(-dist * dist * 2.75) * (0.48 + 0.52 * ribbon);

          // Subtle luminous air dust sparkles caught in the beam
          vec2 moteGrid = p * 7.5 + vec2(0.0, -uTime * 0.08);
          float moteNoise = pow(noise(moteGrid + q * 0.9), 11.0) * (shafts + cursorGlow);

          // Sumi Palette: warm burnished champagne gold + pale alabaster light
          vec3 sumiGold = vec3(0.82, 0.67, 0.44);
          vec3 sumiPearl = vec3(0.97, 0.93, 0.85);
          vec3 sumiCol =
            sumiGold * (shafts * 0.28 + flutedLight * 0.45 + cursorGlow * 0.28) +
            sumiPearl * (pow(ribbon, 2.4) * shafts * 0.24 + moteNoise * 1.6);

          // Washi Palette: soft warm sepia & mineral shadow wash for multiply blend
          vec3 washiBase = vec3(0.99, 0.98, 0.96);
          vec3 washiShade = vec3(0.84, 0.78, 0.69);
          float washiTone = clamp(shafts * 0.42 + cursorGlow * 0.32 + flutedLight * 0.35, 0.0, 1.0);
          vec3 washiCol = mix(washiBase, washiShade, washiTone * 0.55);

          vec3 finalCol = mix(sumiCol, washiCol, uThemeMix);
          float alpha = mix(clamp((shafts * 0.52 + cursorGlow * 0.45 + flutedLight * 0.5), 0.0, 0.82), 0.85, uThemeMix);

          gl_FragColor = vec4(finalCol, alpha);
        }
      `;

      function compile(type, src) {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, src);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
          gl.deleteShader(shader);
          return null;
        }
        return shader;
      }

      const vs = compile(gl.VERTEX_SHADER, vsSource);
      const fs = compile(gl.FRAGMENT_SHADER, fsSource);

      if (vs && fs) {
        const prog = gl.createProgram();
        gl.attachShader(prog, vs);
        gl.attachShader(prog, fs);
        gl.linkProgram(prog);

        if (gl.getProgramParameter(prog, gl.LINK_STATUS)) {
          const buf = gl.createBuffer();
          gl.bindBuffer(gl.ARRAY_BUFFER, buf);
          gl.bufferData(
            gl.ARRAY_BUFFER,
            new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
            gl.STATIC_DRAW
          );

          const locPos = gl.getAttribLocation(prog, "aPos");
          const locRes = gl.getUniformLocation(prog, "uRes");
          const locTime = gl.getUniformLocation(prog, "uTime");
          const locMouse = gl.getUniformLocation(prog, "uMouse");
          const locTheme = gl.getUniformLocation(prog, "uThemeMix");

          let themeMix = state.theme === "washi" ? 1 : 0;

          function resize() {
            const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
            const w = Math.max(1, Math.floor(window.innerWidth * dpr * 0.72));
            const h = Math.max(1, Math.floor(window.innerHeight * dpr * 0.72));
            if (canvas.width !== w || canvas.height !== h) {
              canvas.width = w;
              canvas.height = h;
              gl.viewport(0, 0, w, h);
            }
          }

          function render(timeSec) {
            const targetMix = state.theme === "washi" ? 1 : 0;
            themeMix += (targetMix - themeMix) * 0.08;

            gl.useProgram(prog);
            gl.enableVertexAttribArray(locPos);
            gl.bindBuffer(gl.ARRAY_BUFFER, buf);
            gl.vertexAttribPointer(locPos, 2, gl.FLOAT, false, 0, 0);

            gl.uniform2f(locRes, canvas.width, canvas.height);
            gl.uniform1f(locTime, timeSec);
            gl.uniform2f(locMouse, state.mouseX, 1.0 - state.mouseY);
            gl.uniform1f(locTheme, themeMix);

            gl.drawArrays(gl.TRIANGLES, 0, 6);
          }

          resize();
          return { render, resize };
        }
      }
    }

    // High-Craft Canvas2D Fallback (if WebGL is unavailable)
    const ctx = canvas.getContext("2d");
    if (!ctx) return { render() {}, resize() {} };

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.floor(window.innerWidth * dpr));
      canvas.height = Math.max(1, Math.floor(window.innerHeight * dpr));
    }

    function render(timeSec) {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const isWashi = state.theme === "washi";
      const cx = (state.mouseX * 0.65 + 0.25) * w + Math.sin(timeSec * 0.32) * w * 0.04;
      const cy = (state.mouseY * 0.65 + 0.18) * h + Math.cos(timeSec * 0.24) * h * 0.04;

      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * 0.56);
      if (isWashi) {
        grad.addColorStop(0, "rgba(182, 152, 108, 0.22)");
        grad.addColorStop(0.55, "rgba(214, 196, 168, 0.09)");
        grad.addColorStop(1, "rgba(240, 232, 220, 0)");
      } else {
        grad.addColorStop(0, "rgba(222, 186, 128, 0.24)");
        grad.addColorStop(0.45, "rgba(188, 150, 96, 0.10)");
        grad.addColorStop(1, "rgba(0, 0, 0, 0)");
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }

    resize();
    return { render, resize };
  }

  /* ------------------------------------------------------------------------
     2. Monumental T-Stage Spotlight, Dust Motes & Optical Calibration Arcs
     ------------------------------------------------------------------------ */
  function createTStageRenderer(canvas) {
    if (!canvas) return { render() {}, resize() {} };
    const ctx = canvas.getContext("2d");
    if (!ctx) return { render() {}, resize() {} };

    const MOTES_COUNT = 44;
    const motes = Array.from({ length: MOTES_COUNT }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.7 + Math.random() * 1.9,
      vy: 0.008 + Math.random() * 0.016,
      vx: (Math.random() - 0.5) * 0.006,
      phase: i * 1.37 + Math.random() * Math.PI * 2
    }));

    let dpr = 1;
    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(window.innerWidth * dpr));
      canvas.height = Math.max(1, Math.floor(window.innerHeight * dpr));
    }

    function render(timeSec) {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const cx = w * 0.5 + (state.mouseX - 0.5) * w * 0.04;
      const cy = h * 0.49 + (state.mouseY - 0.5) * h * 0.03;
      const minDim = Math.min(w, h);

      // 1. Photorealistic soft-feathered volumetric overhead spotlight beam
      const coneTopX = w * 0.5;
      const coneTopY = h * 0.08;
      const pulse = 0.92 + Math.sin(timeSec * 0.85) * 0.08;

      ctx.save();
      ctx.globalCompositeOperation = "screen";

      // Layered soft volumetric light scatter descending from overhead fixture
      const layers = 6;
      for (let i = 0; i < layers; i++) {
        const frac = i / (layers - 1);
        const ly = coneTopY + frac * (h * 0.72);
        const lx = coneTopX + (cx - coneTopX) * frac;
        const radiusX = minDim * (0.04 + frac * 0.34);
        const radiusY = minDim * (0.08 + frac * 0.24);
        const strength = (1 - frac * 0.65) * 0.068 * pulse;

        ctx.save();
        ctx.translate(lx, ly);
        ctx.scale(1, radiusY / Math.max(radiusX, 1));
        const lg = ctx.createRadialGradient(0, 0, 0, 0, 0, radiusX);
        lg.addColorStop(0, `rgba(255, 232, 192, ${strength.toFixed(4)})`);
        lg.addColorStop(0.55, `rgba(228, 186, 126, ${(strength * 0.42).toFixed(4)})`);
        lg.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(0, 0, radiusX, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 2. Central warm chiaroscuro halo directly behind the sculptural T
      const halo = ctx.createRadialGradient(cx, cy, minDim * 0.02, cx, cy, minDim * 0.44);
      halo.addColorStop(0, `rgba(248, 222, 178, ${(0.17 * pulse).toFixed(4)})`);
      halo.addColorStop(0.55, `rgba(206, 166, 108, ${(0.055 * pulse).toFixed(4)})`);
      halo.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = "source-over";

      // 3. Museum optical calibration arcs (ultra-fine architectural hairlines)
      ctx.translate(cx, cy);
      ctx.lineWidth = Math.max(1, 0.85 * dpr);

      // Outer serene rotating arc
      ctx.save();
      ctx.rotate(timeSec * 0.045);
      ctx.strokeStyle = "rgba(224, 192, 140, 0.16)";
      ctx.beginPath();
      ctx.arc(0, 0, minDim * 0.34, 0.25, Math.PI * 0.88);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, minDim * 0.34, Math.PI + 0.25, Math.PI * 1.88);
      ctx.stroke();
      ctx.restore();

      // Inner counter-rotating fine dashed calibration circle
      ctx.save();
      ctx.rotate(-timeSec * 0.032);
      ctx.setLineDash([2 * dpr, 10 * dpr]);
      ctx.strokeStyle = "rgba(240, 224, 198, 0.14)";
      ctx.beginPath();
      ctx.arc(0, 0, minDim * 0.275, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Delicate cardinal registration hairlines
      ctx.setLineDash([]);
      ctx.strokeStyle = "rgba(224, 192, 140, 0.20)";
      const tickIn = minDim * 0.355;
      const tickOut = minDim * 0.382;
      for (let i = 0; i < 4; i++) {
        const ang = (i * Math.PI) / 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * tickIn, Math.sin(ang) * tickIn);
        ctx.lineTo(Math.cos(ang) * tickOut, Math.sin(ang) * tickOut);
        ctx.stroke();
      }
      ctx.restore();

      // 4. Floating microscopic sunlit dust motes illuminated inside the spotlight cone
      for (let i = 0; i < motes.length; i++) {
        const m = motes[i];
        m.y -= m.vy * 0.016;
        m.x += m.vx * 0.016 + Math.sin(timeSec * 0.6 + m.phase) * 0.00022;
        if (m.y < 0.08) {
          m.y = 0.94;
          m.x = 0.22 + Math.random() * 0.56;
        }
        const mx = m.x * w;
        const my = m.y * h;

        // Only glow brightly inside the overhead spotlight cone
        const distFromAxis = Math.abs(mx - cx) / Math.max(minDim * 0.38, 1);
        const coneFactor = Math.max(0, 1 - distFromAxis * distFromAxis);
        if (coneFactor <= 0.02) continue;

        const twinkle = 0.55 + 0.45 * Math.sin(timeSec * 1.4 + m.phase);
        const alpha = coneFactor * twinkle * 0.62;

        ctx.beginPath();
        ctx.arc(mx, my, m.r * dpr, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(252, 232, 194, ${alpha.toFixed(3)})`;
        ctx.fill();
      }
    }

    resize();
    return { render, resize };
  }

  /* ------------------------------------------------------------------------
     3. Tactile Pointer Specular Sheen, Architectural Parallax & 3D Tilt
     ------------------------------------------------------------------------ */
  const atmospherePhoto = document.querySelector(".atmosphere-photo");
  const tPanel = document.getElementById("tPanel");
  const ambientCanvas = document.getElementById("ambientCanvas");
  const tStageCanvas = document.getElementById("tStageCanvas");

  const ambientRenderer = createAmbientRenderer(ambientCanvas);
  const tStageRenderer = createTStageRenderer(tStageCanvas);

  window.addEventListener(
    "pointermove",
    (e) => {
      const vw = Math.max(window.innerWidth, 1);
      const vh = Math.max(window.innerHeight, 1);
      state.targetMouseX = e.clientX / vw;
      state.targetMouseY = e.clientY / vh;

      // Update local specular highlight on hovered message slabs
      const msg = e.target && e.target.closest ? e.target.closest(".msg") : null;
      if (msg) {
        const rect = msg.getBoundingClientRect();
        msg.style.setProperty("--mx", `${(e.clientX - rect.left).toFixed(1)}px`);
        msg.style.setProperty("--my", `${(e.clientY - rect.top).toFixed(1)}px`);
      }

      // Update specular + tactile 3D tilt on A / B / C architectural monoliths
      const abc = e.target && e.target.closest ? e.target.closest(".bigBtn") : null;
      if (abc) {
        const rect = abc.getBoundingClientRect();
        const lx = e.clientX - rect.left;
        const ly = e.clientY - rect.top;
        const nx = lx / Math.max(rect.width, 1) - 0.5;
        const ny = ly / Math.max(rect.height, 1) - 0.5;
        abc.style.setProperty("--mx", `${lx.toFixed(1)}px`);
        abc.style.setProperty("--my", `${ly.toFixed(1)}px`);
        if (!prefersReducedMotion) {
          abc.style.setProperty("--rx", `${(-ny * 9).toFixed(2)}deg`);
          abc.style.setProperty("--ry", `${(nx * 11).toFixed(2)}deg`);
        }
      }
    },
    { passive: true }
  );

  // Reset monolith 3D tilt gracefully on mouseleave
  document.addEventListener(
    "pointerout",
    (e) => {
      const abc = e.target && e.target.closest ? e.target.closest(".bigBtn") : null;
      if (abc && (!e.relatedTarget || !abc.contains(e.relatedTarget))) {
        abc.style.setProperty("--rx", "0deg");
        abc.style.setProperty("--ry", "0deg");
      }
    },
    { passive: true }
  );

  window.addEventListener("resize", () => {
    ambientRenderer.resize();
    tStageRenderer.resize();
  });

  document.addEventListener("visibilitychange", () => {
    state.hidden = document.hidden;
  });

  /* ------------------------------------------------------------------------
     4. Main 60fps Animation Loop
     ------------------------------------------------------------------------ */
  const startMs = performance.now();

  function tick(nowMs) {
    requestAnimationFrame(tick);
    if (state.hidden) return;

    const timeSec = prefersReducedMotion ? 0 : (nowMs - startMs) * 0.001;

    // Smooth spring-like damping for mouse coordinates
    state.mouseX += (state.targetMouseX - state.mouseX) * 0.065;
    state.mouseY += (state.targetMouseY - state.mouseY) * 0.065;

    const offsetX = state.mouseX - 0.5;
    const offsetY = state.mouseY - 0.5;

    if (!prefersReducedMotion) {
      // Subtle architectural backdrop depth parallax
      if (atmospherePhoto) {
        atmospherePhoto.style.setProperty("--px", `${(-offsetX * 18).toFixed(2)}px`);
        atmospherePhoto.style.setProperty("--py", `${(-offsetY * 12).toFixed(2)}px`);
      }

      // Sculptural T monolith 3D modeling & cast floor shadow parallax
      if (state.tPanelOpen && tPanel) {
        tPanel.style.setProperty("--tpx", `${(-offsetX * 22).toFixed(2)}px`);
        tPanel.style.setProperty("--tpy", `${(-offsetY * 14).toFixed(2)}px`);
        tPanel.style.setProperty("--trx", `${(-offsetY * 11).toFixed(2)}deg`);
        tPanel.style.setProperty("--try", `${(offsetX * 15).toFixed(2)}deg`);
        tPanel.style.setProperty("--tsx", `${(-offsetX * 28).toFixed(2)}px`);
      }
    }

    // Render ambient volumetric caustics shader (pause ambient GPU work while T fullscreen covers it)
    if (!state.tPanelOpen) {
      ambientRenderer.render(timeSec);
    } else {
      tStageRenderer.render(timeSec);
    }
  }

  // Render an immediate crisp first frame even if reduced-motion is enabled
  ambientRenderer.render(0);
  requestAnimationFrame(tick);

  // Public bridge for app.js theme & panel synchronization
  window.MuseGraphics = {
    setTheme(theme) {
      state.theme = theme;
    },
    setTPanelOpen(isOpen) {
      state.tPanelOpen = isOpen;
      if (isOpen) {
        state.tOpenTime = performance.now();
        tStageRenderer.resize();
      }
    }
  };
})();

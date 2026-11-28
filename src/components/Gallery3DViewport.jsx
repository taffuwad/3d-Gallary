import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useCms } from '../context/CmsContext.jsx';
import { useStore } from '../context/StoreContext.jsx';
import {
  getWebGLCropTransform,
  SHEET_URL,
} from '../utils/artworkCrop.js';

const R = 18;
const RIN = 12.2;
const H = 6.2;
const PW = 1.36;
const PH = (1.36 * 763) / 567;
const PY = 1.95;
const OUTER_COUNT = 36;
const INNER_COUNT = 24;
const STEP = (Math.PI * 2) / OUTER_COUNT;

const SMALL_MEDIA_QUERY =
  '(max-width: 819px), (orientation: portrait) and (max-width: 1100px), (orientation: landscape) and (max-height: 500px)';

function getWalkConfig() {
  const isSmall = window.matchMedia(SMALL_MEDIA_QUERY).matches;
  const isPortraitSmall = isSmall && window.innerHeight > window.innerWidth;
  const D = isPortraitSmall ? 0.14 + 0.9 * STEP : 0.14;
  return {
    isSmall,
    isPortraitSmall,
    D,
    walkPose: isPortraitSmall
      ? { r: 15.4, yaw: -0.42, y: 1.9, pitch: -0.1 }
      : { r: 15.6, yaw: -0.3, y: 1.92, pitch: -0.12 },
  };
}

function getFocusPose(wall, isPortraitSmall) {
  if (wall === 'outer') {
    return {
      r: R - (isPortraitSmall ? 5.2 : 4.26),
      yaw: Math.PI / 2,
      y: PY - (isPortraitSmall ? 1.05 : 0.52),
      pitch: 0,
    };
  }
  return {
    r: RIN + (isPortraitSmall ? 5.2 : 4.26),
    yaw: -Math.PI / 2,
    y: PY - (isPortraitSmall ? 1.05 : 0.52),
    pitch: 0,
  };
}

function createWallTexture(stops) {
  const canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 256, 0, 0);
  stops.forEach(([pos, color]) => grad.addColorStop(pos, color));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 4, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFloorTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(
    512,
    512,
    (512 * RIN) / R,
    512,
    512,
    512,
  );
  grad.addColorStop(0, '#EDD6B0');
  grad.addColorStop(0.55, '#F3E1C3');
  grad.addColorStop(1, '#EFDAB8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 1024);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createHaloTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(128, 128, 128 * 0.35, 128, 128, 128);
  grad.addColorStop(0, 'rgba(255,255,255,0.95)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createShadowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(128, 128, 128 * 0.25, 128, 128, 128);
  grad.addColorStop(0, 'rgba(120,90,50,0.28)');
  grad.addColorStop(1, 'rgba(120,90,50,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function drawLabelCanvas(canvas, print) {
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 640, 260);
  if (!print) return;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#3A3550';
  ctx.font = '500 58px "Newsreader", Georgia, serif';
  ctx.fillText(print.artist || '', 30, 82, 580);

  ctx.font = 'italic 400 54px "Newsreader", Georgia, serif';
  ctx.fillText(print.title || '', 30, 150, 580);

  ctx.fillStyle = 'rgba(58, 53, 80, 0.7)';
  ctx.font = '400 30px "DM Mono", ui-monospace, monospace';
  ctx.fillText(`${print.year || '2024'} · PRINT`, 30, 215, 580);
}

function getProjectedScreenRect(mesh, camera, width, height) {
  const halfW = PW / 2;
  const halfH = PH / 2;
  const corners = [
    new THREE.Vector3(-halfW, halfH, 0),
    new THREE.Vector3(halfW, halfH, 0),
    new THREE.Vector3(-halfW, -halfH, 0),
    new THREE.Vector3(halfW, -halfH, 0),
  ];

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  mesh.updateWorldMatrix(true, false);
  for (const c of corners) {
    c.applyMatrix4(mesh.matrixWorld).project(camera);
    const sx = ((c.x + 1) / 2) * width;
    const sy = ((-c.y + 1) / 2) * height;
    if (sx < minX) minX = sx;
    if (sy < minY) minY = sy;
    if (sx > maxX) maxX = sx;
    if (sy > maxY) maxY = sy;
  }

  return {
    left: minX,
    top: minY,
    width: Math.max(10, maxX - minX),
    height: Math.max(10, maxY - minY),
  };
}

export function Gallery3DViewport({ introReady, onSceneReady }) {
  const { cms } = useCms();
  const {
    activePage,
    isOverlayPageOpen,
    openPrint,
    navigateToPage,
    registerGalleryReturnHandler,
  } = useStore();

  const mountRef = useRef(null);
  const mainRef = useRef(null);
  const printsRef = useRef(cms.prints);
  printsRef.current = cms.prints;

  const isOverlayRef = useRef(isOverlayPageOpen);
  isOverlayRef.current = isOverlayPageOpen;

  const openPrintRef = useRef(openPrint);
  openPrintRef.current = openPrint;

  const [focusedSlot, setFocusedSlot] = useState(null);
  const focusedSlotRef = useRef(null);
  focusedSlotRef.current = focusedSlot;

  const [isDragging, setIsDragging] = useState(false);
  const [hoverState, setHoverState] = useState({
    overAny: false,
    overFocused: false,
    x: 0,
    y: 0,
  });
  const [smallFocusPillPos, setSmallFocusPillPos] = useState(null);
  const [contextLost, setContextLost] = useState(false);

  const engineRef = useRef(null);

  const galleryPage = useMemo(() => {
    if (activePage && activePage.template === 'gallery') return activePage;
    return cms.pages.find((p) => p.template === 'gallery') || cms.pages[0];
  }, [activePage, cms.pages]);

  useEffect(() => {
    const container = mountRef.current;
    const mainEl = mainRef.current;
    if (!container || !mainEl) return undefined;

    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;

    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param) || '');
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    );
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.opacity = '1';
    renderer.domElement.style.transition = 'opacity 0.3s ease';

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const onContextLost = (e) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener(
      'webglcontextrestored',
      onContextRestored,
    );

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#FFF9EC');
    scene.fog = new THREE.Fog('#FFF9EC', 10, 46);

    const camera = new THREE.PerspectiveCamera(
      window.innerWidth >= window.innerHeight ? 56 : 70,
      window.innerWidth / window.innerHeight,
      0.05,
      100,
    );

    scene.add(new THREE.HemisphereLight(0xfffdf6, 0xe9cfa6, 1.55));
    scene.add(new THREE.AmbientLight(0xfff6e6, 0.55));

    // Room surfaces
    const outerWallMat = new THREE.MeshBasicMaterial({
      map: createWallTexture([
        [0, '#F5EBD8'],
        [0.2, '#FBF3E3'],
        [0.6, '#FBF3E3'],
        [0.86, '#F8EDD9'],
        [1, '#EFDFC4'],
      ]),
      side: THREE.BackSide,
    });
    const outerWallGeo = new THREE.CylinderGeometry(R, R, H, 160, 1, true);
    const outerWall = new THREE.Mesh(outerWallGeo, outerWallMat);
    outerWall.position.y = H / 2;
    scene.add(outerWall);

    const innerWallMat = new THREE.MeshBasicMaterial({
      map: createWallTexture([
        [0, '#F7EEDD'],
        [0.3, '#FFFAF0'],
        [0.8, '#FDF5E6'],
        [1, '#F1E1C6'],
      ]),
      side: THREE.FrontSide,
    });
    const innerWallGeo = new THREE.CylinderGeometry(RIN, RIN, H, 120, 1, true);
    const innerWall = new THREE.Mesh(innerWallGeo, innerWallMat);
    innerWall.position.y = H / 2;
    scene.add(innerWall);

    const floorMat = new THREE.MeshBasicMaterial({
      map: createFloorTexture(),
    });
    const floorGeo = new THREE.CircleGeometry(R, 160);
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);

    const ceilingMat = new THREE.MeshBasicMaterial({
      color: '#FAF1E0',
      side: THREE.BackSide,
    });
    const ceilingGeo = new THREE.CircleGeometry(R, 160);
    const ceiling = new THREE.Mesh(ceilingGeo, ceilingMat);
    ceiling.rotation.x = -Math.PI / 2;
    ceiling.position.y = H;
    scene.add(ceiling);

    // Shared geometries & resources for the 60 print slots
    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    const haloMat = new THREE.MeshBasicMaterial({
      map: createHaloTexture(),
      transparent: true,
      depthWrite: false,
      fog: true,
    });
    const shadowMat = new THREE.MeshBasicMaterial({
      map: createShadowTexture(),
      transparent: true,
      depthWrite: false,
    });
    const frameMat = new THREE.MeshBasicMaterial({ color: '#D3AA72' });

    const haloGeo = new THREE.PlaneGeometry(2.1 * PW, 1.75 * PH);
    const shadowGeo = new THREE.PlaneGeometry(1.25 * PW, 1.18 * PH);
    const frameGeo = new THREE.BoxGeometry(PW + 0.07, PH + 0.07, 0.06);
    const printGeo = new THREE.PlaneGeometry(PW, PH);
    const labelGeo = new THREE.PlaneGeometry(0.92, (0.92 * 260) / 640);

    const slots = [];
    const pickables = [];

    const buildSlot = (wall, index, angle) => {
      const group = new THREE.Group();
      const radius = wall === 'outer' ? 17.98 : 12.22;
      const gx = radius * Math.cos(angle);
      const gz = radius * Math.sin(angle);
      group.position.set(gx, 0, gz);
      if (wall === 'outer') {
        group.lookAt(0, 0, 0);
      } else {
        group.lookAt(2 * gx, 0, 2 * gz);
      }

      const halo = new THREE.Mesh(haloGeo, haloMat);
      halo.position.set(0, PY + 0.05, 0.005);
      group.add(halo);

      const shadow = new THREE.Mesh(shadowGeo, shadowMat);
      shadow.position.set(0.05, PY - 0.06, 0.01);
      group.add(shadow);

      const frame = new THREE.Mesh(frameGeo, frameMat);
      frame.position.set(0, PY, 0.045);
      group.add(frame);

      const printMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const printMesh = new THREE.Mesh(printGeo, printMat);
      printMesh.position.set(0, PY, 0.077);
      group.add(printMesh);

      const labelCanvas = document.createElement('canvas');
      labelCanvas.width = 640;
      labelCanvas.height = 260;
      const labelTex = new THREE.CanvasTexture(labelCanvas);
      labelTex.colorSpace = THREE.SRGBColorSpace;
      labelTex.anisotropy = maxAnisotropy;
      const labelMat = new THREE.MeshBasicMaterial({
        map: labelTex,
        transparent: true,
        depthWrite: false,
      });
      const labelMesh = new THREE.Mesh(labelGeo, labelMat);
      labelMesh.position.set(-PW / 2 + 0.46, PY - PH / 2 - 0.42, 0.02);
      group.add(labelMesh);

      scene.add(group);

      const slotObj = {
        id: `${wall}-${index}`,
        wall,
        index,
        angle,
        group,
        printMesh,
        printMat,
        labelCanvas,
        labelTex,
        printIndex: 0,
        mediaKey: '',
      };

      printMesh.userData.slot = slotObj;
      pickables.push(printMesh);
      slots.push(slotObj);
    };

    for (let s = 0; s < OUTER_COUNT; s += 1) {
      buildSlot('outer', s, (s * Math.PI * 2) / OUTER_COUNT);
    }
    for (let k = 0; k < INNER_COUNT; k += 1) {
      buildSlot('inner', k, ((k + 0.5) * Math.PI * 2) / INNER_COUNT);
    }

    // Texture cache for sheet & standalone URLs
    const textureLoader = new THREE.TextureLoader();
    textureLoader.setCrossOrigin('anonymous');
    const baseTextures = new Map();
    const clonedSheetTextures = new Map();
    const pendingTextureLoads = new Map();
    let sheetLoadedDispatched = false;
    let disposed = false;

    const configureLoadedTexture = (texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.wrapS = THREE.ClampToEdgeWrapping;
      texture.wrapT = THREE.ClampToEdgeWrapping;
      texture.minFilter = THREE.LinearMipmapLinearFilter;
      texture.magFilter = THREE.LinearFilter;
      texture.anisotropy = maxAnisotropy;
    };

    const getLoadedTexture = (url) => {
      if (baseTextures.has(url)) {
        return Promise.resolve(baseTextures.get(url));
      }
      if (pendingTextureLoads.has(url)) {
        return pendingTextureLoads.get(url);
      }

      const loadPromise = new Promise((resolve) => {
        textureLoader.load(
          url,
          (texture) => {
            if (disposed) {
              texture.dispose();
              resolve(null);
              return;
            }
            const image = texture.image;
            const width =
              image?.naturalWidth || image?.videoWidth || image?.width || 0;
            const height =
              image?.naturalHeight || image?.videoHeight || image?.height || 0;
            if (!width || !height) {
              texture.dispose();
              console.error(
                `[Gallery3DViewport] Texture loaded without image data: ${url}`,
              );
              resolve(null);
              return;
            }

            configureLoadedTexture(texture);
            baseTextures.set(url, texture);
            resolve(texture);
          },
          undefined,
          (error) => {
            console.error(
              `[Gallery3DViewport] Failed to load texture: ${url}`,
              error,
            );
            resolve(null);
          },
        );
      });

      pendingTextureLoads.set(url, loadPromise);
      loadPromise.then(() => {
        if (pendingTextureLoads.get(url) === loadPromise) {
          pendingTextureLoads.delete(url);
        }
      });
      return loadPromise;
    };

    const getSheetSubTexture = (sheetUrl, cropIndex) => {
      const key = `${sheetUrl}__${cropIndex}`;
      if (clonedSheetTextures.has(key)) {
        return Promise.resolve(clonedSheetTextures.get(key));
      }

      return getLoadedTexture(sheetUrl).then((base) => {
        if (!sheetLoadedDispatched) {
          sheetLoadedDispatched = true;
          onSceneReady?.();
        }
        if (!base || disposed) return null;
        if (clonedSheetTextures.has(key)) {
          return clonedSheetTextures.get(key);
        }

        const sub = base.clone();
        const t = getWebGLCropTransform(cropIndex);
        sub.repeat.set(t.repeatX, t.repeatY);
        sub.offset.set(t.offsetX, t.offsetY);
        configureLoadedTexture(sub);
        sub.needsUpdate = true;
        clonedSheetTextures.set(key, sub);
        return sub;
      });
    };

    const getUrlTexture = (src) => getLoadedTexture(src);

    const syncCatalogToSlots = (prints) => {
      if (!prints || prints.length === 0) return;
      const len = prints.length;
      slots.forEach((slot) => {
        const pIdx =
          slot.wall === 'outer'
            ? slot.index % len
            : (slot.index + 4) % len;
        slot.printIndex = pIdx;
        const print = prints[pIdx];
        const media = print.media || {
          type: 'sheet',
          cropIndex: pIdx % 9,
          sheetUrl: SHEET_URL,
        };

        const mediaKey =
          media.type === 'url'
            ? `url:${media.src}`
            : `sheet:${media.sheetUrl || SHEET_URL}:${media.cropIndex ?? 0}`;

        if (slot.mediaKey !== mediaKey) {
          slot.mediaKey = mediaKey;
          slot.printMat.map = null;
          slot.printMat.needsUpdate = true;
          const texturePromise =
            media.type === 'url' && media.src
              ? getUrlTexture(media.src)
              : getSheetSubTexture(
                  media.sheetUrl || SHEET_URL,
                  media.cropIndex ?? 0,
                );
          texturePromise.then((texture) => {
            if (!texture || disposed || slot.mediaKey !== mediaKey) return;
            slot.printMat.map = texture;
            slot.printMat.needsUpdate = true;
          });
        }

        drawLabelCanvas(slot.labelCanvas, print);
        slot.labelTex.needsUpdate = true;
      });
    };

    syncCatalogToSlots(printsRef.current);

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        syncCatalogToSlots(printsRef.current);
      });
    }

    // Camera pose state
    let cfg = getWalkConfig();
    const pose = {
      th: cfg.D,
      r: cfg.walkPose.r,
      yaw: cfg.walkPose.yaw,
      y: cfg.walkPose.y,
      pitch: cfg.walkPose.pitch,
    };
    let walkTarget = cfg.D;

    // Intro animation state
    let introActive = !reducedMotion;
    let introElapsed = 0;
    const INTRO_DURATION = 1.4;
    let introStarted = false;

    if (introActive) {
      pose.th = cfg.D + 0.16;
      pose.r = cfg.walkPose.r - 0.35;
    }

    // Glide state (focus or step-back)
    let glide = null;

    const startGlide = (fromPose, toPose, nextFocusedSlot) => {
      if (reducedMotion) {
        Object.assign(pose, toPose);
        walkTarget = toPose.th;
        glide = null;
        setFocusedSlot(nextFocusedSlot);
        return;
      }
      glide = {
        elapsed: 0,
        duration: 0.95,
        from: { ...fromPose },
        to: { ...toPose },
      };
      setFocusedSlot(nextFocusedSlot);
    };

    const focusSlot = (slot) => {
      cfg = getWalkConfig();
      const targetFocus = getFocusPose(slot.wall, cfg.isPortraitSmall);
      // Shortest angular distance within +-PI
      let targetTh = slot.angle;
      const twoPi = Math.PI * 2;
      while (targetTh - pose.th > Math.PI) targetTh -= twoPi;
      while (targetTh - pose.th < -Math.PI) targetTh += twoPi;

      startGlide(pose, { ...targetFocus, th: targetTh }, slot);
    };

    const stepBack = () => {
      if (!focusedSlotRef.current && !glide) return;
      cfg = getWalkConfig();
      const nextWalkTh = pose.th + cfg.D;
      walkTarget = nextWalkTh;
      startGlide(
        pose,
        {
          th: nextWalkTh,
          r: cfg.walkPose.r,
          yaw: cfg.walkPose.yaw,
          y: cfg.walkPose.y,
          pitch: cfg.walkPose.pitch,
        },
        null,
      );
    };

    const stepArrow = (dir) => {
      if (focusedSlotRef.current) {
        stepBack();
        return;
      }
      cfg = getWalkConfig();
      walkTarget =
        (Math.round((walkTarget - cfg.D) / STEP) - dir) * STEP + cfg.D;
    };

    const applyCameraPose = () => {
      const cosT = Math.cos(pose.th);
      const sinT = Math.sin(pose.th);
      const px = pose.r * cosT;
      const pz = pose.r * sinT;

      // Tangent forward (decreasing th), Normal outward
      const tx = sinT;
      const tz = -cosT;
      const nx = cosT;
      const nz = sinT;

      const cosY = Math.cos(pose.yaw);
      const sinY = Math.sin(pose.yaw);
      const dx = cosY * tx + sinY * nx;
      const dz = cosY * tz + sinY * nz;

      camera.position.set(px, pose.y, pz);
      camera.lookAt(px + dx, pose.y + pose.pitch, pz + dz);
    };

    // Raycaster & pointer interaction
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let pointerDownPos = null;
    let pointerDragged = false;
    let dragStartTarget = walkTarget;
    let lastHoverTime = 0;

    const getPrintHit = (clientX, clientY) => {
      pointerNdc.x = (clientX / window.innerWidth) * 2 - 1;
      pointerNdc.y = -(clientY / window.innerHeight) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(pickables, false);
      return hits.length > 0 ? hits[0].object : null;
    };

    const onWheel = (e) => {
      if (isOverlayRef.current) return;
      e.preventDefault();
      if (focusedSlotRef.current) {
        stepBack();
      }
      const delta = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY;
      walkTarget += -delta * 0.0016;
      if (reducedMotion) {
        pose.th = walkTarget;
      }
    };

    const onPointerDown = (e) => {
      if (isOverlayRef.current) return;
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      pointerDownPos = { x: e.clientX, y: e.clientY };
      pointerDragged = false;
      dragStartTarget = walkTarget;
      setIsDragging(true);
    };

    const onPointerMove = (e) => {
      if (isOverlayRef.current) return;

      if (pointerDownPos) {
        const dx = e.clientX - pointerDownPos.x;
        const dy = e.clientY - pointerDownPos.y;
        if (!pointerDragged && Math.hypot(dx, dy) > 6) {
          pointerDragged = true;
          if (focusedSlotRef.current) {
            stepBack();
            dragStartTarget = walkTarget;
          }
        }
        if (pointerDragged) {
          cfg = getWalkConfig();
          const primary = Math.abs(dx) > Math.abs(dy) ? dx : dy;
          const sens = cfg.isSmall ? 0.0042 : 0.0022;
          walkTarget = dragStartTarget + primary * sens;
          if (reducedMotion) {
            pose.th = walkTarget;
          }
          setHoverState({ overAny: false, overFocused: false, x: e.clientX, y: e.clientY });
          return;
        }
      }

      const now = performance.now();
      if (now - lastHoverTime < 24) return;
      lastHoverTime = now;

      const hit = getPrintHit(e.clientX, e.clientY);
      const hitSlot = hit?.userData?.slot || null;
      const isFocusedHit =
        Boolean(hitSlot) &&
        Boolean(focusedSlotRef.current) &&
        hitSlot.id === focusedSlotRef.current.id;

      setHoverState({
        overAny: Boolean(hitSlot),
        overFocused: isFocusedHit,
        x: e.clientX,
        y: e.clientY,
      });
    };

    const onPointerUp = (e) => {
      if (!pointerDownPos) return;
      const wasDrag = pointerDragged;
      pointerDownPos = null;
      pointerDragged = false;
      setIsDragging(false);

      if (wasDrag || isOverlayRef.current) return;

      const hit = getPrintHit(e.clientX, e.clientY);
      if (hit && hit.userData.slot) {
        const clickedSlot = hit.userData.slot;
        if (
          focusedSlotRef.current &&
          clickedSlot.id === focusedSlotRef.current.id
        ) {
          const print = printsRef.current[clickedSlot.printIndex];
          if (print) {
            const rect = getProjectedScreenRect(
              clickedSlot.printMesh,
              camera,
              window.innerWidth,
              window.innerHeight,
            );
            openPrintRef.current(print.id, rect);
          }
        } else {
          focusSlot(clickedSlot);
        }
      } else if (focusedSlotRef.current) {
        stepBack();
      }
    };

    const onKeyDown = (e) => {
      if (isOverlayRef.current) return;
      if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) {
        return;
      }
      if (e.key === 'Escape' && focusedSlotRef.current) {
        stepBack();
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        stepArrow(1);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        stepArrow(-1);
      }
    };

    const onResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      camera.fov = w >= h ? 56 : 70;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      cfg = getWalkConfig();
      if (!focusedSlotRef.current && !glide && !introActive) {
        pose.r = cfg.walkPose.r;
        pose.yaw = cfg.walkPose.yaw;
        pose.y = cfg.walkPose.y;
        pose.pitch = cfg.walkPose.pitch;
      }
    };

    mainEl.addEventListener('wheel', onWheel, { passive: false });
    mainEl.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onResize);

    engineRef.current = {
      syncCatalogToSlots,
      stepArrow,
      stepBack,
      triggerIntroStart: () => {
        introStarted = true;
      },
      focusOuterPrintByIndex: (printIndex) => {
        const len = printsRef.current.length || 1;
        const candidates = slots.filter(
          (s) => s.wall === 'outer' && s.index % len === printIndex,
        );
        if (candidates.length === 0) return;
        let best = candidates[0];
        let bestDist = Infinity;
        for (const c of candidates) {
          let d = c.angle - pose.th;
          while (d > Math.PI) d -= Math.PI * 2;
          while (d < -Math.PI) d += Math.PI * 2;
          if (Math.abs(d) < bestDist) {
            bestDist = Math.abs(d);
            best = c;
          }
        }
        focusSlot(best);
      },
    };

    registerGalleryReturnHandler((idx) => {
      engineRef.current?.focusOuterPrintByIndex(idx);
    });

    // Animation loop
    let frameId = 0;
    let lastTime = performance.now();

    function afterDraw(cb) {
      const gl = renderer.getContext();
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.08, (now - lastTime) / 1000);
      lastTime = now;

      if (introActive && introStarted) {
        introElapsed += dt;
        const t = Math.min(1, introElapsed / INTRO_DURATION);
        const ease = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
        pose.th = cfg.D + 0.16 * (1 - ease);
        pose.r = cfg.walkPose.r - 0.35 * (1 - ease);
        if (t >= 1) {
          introActive = false;
          walkTarget = cfg.D;
        }
      } else if (glide) {
        glide.elapsed += dt;
        const t = Math.min(1, glide.elapsed / glide.duration);
        const eQuart = 1 - Math.pow(1 - t, 4);
        const eQuad = 1 - Math.pow(1 - t, 2);
        const eCubic = 1 - Math.pow(1 - t, 3);

        pose.th = glide.from.th + (glide.to.th - glide.from.th) * eQuart;
        pose.yaw = glide.from.yaw + (glide.to.yaw - glide.from.yaw) * eQuad;
        pose.r = glide.from.r + (glide.to.r - glide.from.r) * eCubic;
        pose.y = glide.from.y + (glide.to.y - glide.from.y) * eCubic;
        pose.pitch =
          glide.from.pitch + (glide.to.pitch - glide.from.pitch) * eCubic;

        if (t >= 1) {
          walkTarget = pose.th;
          glide = null;
        }
      } else if (!focusedSlotRef.current) {
        if (reducedMotion) {
          pose.th = walkTarget;
        } else {
          pose.th += (walkTarget - pose.th) * (1 - Math.exp(-dt / 0.36));
        }
      }

      applyCameraPose();
      renderer.render(scene, camera);

      // Update small-screen auto pill position while focused
      if (cfg.isSmall && focusedSlotRef.current && !isOverlayRef.current) {
        const rect = getProjectedScreenRect(
          focusedSlotRef.current.printMesh,
          camera,
          window.innerWidth,
          window.innerHeight,
        );
        setSmallFocusPillPos({
          x: rect.left + rect.width * 0.5,
          y: rect.top + rect.height * 0.55,
        });
      } else {
        setSmallFocusPillPos(null);
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      mainEl.removeEventListener('wheel', onWheel);
      mainEl.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener(
        'webglcontextrestored',
        onContextRestored,
      );

      haloGeo.dispose();
      shadowGeo.dispose();
      frameGeo.dispose();
      printGeo.dispose();
      labelGeo.dispose();
      outerWallGeo.dispose();
      innerWallGeo.dispose();
      floorGeo.dispose();
      ceilingGeo.dispose();
      outerWallMat.dispose();
      innerWallMat.dispose();
      floorMat.dispose();
      ceilingMat.dispose();
      haloMat.dispose();
      shadowMat.dispose();
      frameMat.dispose();
      slots.forEach((s) => {
        s.printMat.dispose();
        s.labelTex.dispose();
        s.labelMat?.dispose?.();
      });
      baseTextures.forEach((t) => t.dispose());
      clonedSheetTextures.forEach((t) => t.dispose());
      renderer.dispose();
    };
  }, [onSceneReady, registerGalleryReturnHandler]);

  // Trigger camera intro when fonts & texture are ready
  useEffect(() => {
    if (introReady) {
      engineRef.current?.triggerIntroStart();
    }
  }, [introReady]);

  // Live-sync CMS print edits, additions, or deletions into the 3D wall groups
  useEffect(() => {
    engineRef.current?.syncCatalogToSlots(cms.prints);
  }, [cms.prints]);

  const showCursorPill =
    !isOverlayPageOpen &&
    Boolean(focusedSlot) &&
    (hoverState.overFocused || Boolean(smallFocusPillPos));

  const pillX = smallFocusPillPos ? smallFocusPillPos.x : hoverState.x;
  const pillY = smallFocusPillPos ? smallFocusPillPos.y : hoverState.y;

  const isFocused = Boolean(focusedSlot);

  return (
    <>
      <main
        id="gallery"
        ref={mainRef}
        className={`zw-gallery-main ${isDragging ? 'is-dragging' : ''} ${
          hoverState.overAny ? 'is-hovering-print' : ''
        }`}
      >
        <div
          ref={mountRef}
          style={{
            width: '100%',
            height: '100%',
            opacity: isOverlayPageOpen ? 0 : 1,
            transition: 'opacity 0.3s ease',
          }}
        />
        {contextLost && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'var(--wall)',
              fontFamily: 'var(--font-mono)',
              fontSize: '12px',
            }}
          >
            Restoring 3D gallery view…
          </div>
        )}
      </main>

      <div
        id="veil"
        className={`zw-veil ${introReady ? 'is-cleared' : ''}`}
      />

      <div className={`zw-gui ${isOverlayPageOpen ? 'is-hidden' : ''}`}>
        <div className="zw-arrows">
          <button
            type="button"
            className="zw-arrow-btn"
            aria-label="Previous print"
            onClick={() => engineRef.current?.stepArrow(-1)}
          >
            <ArrowLeft style={{ width: 'calc(20 * var(--u))', minWidth: '18px' }} strokeWidth={1.6} />
          </button>
          <button
            type="button"
            className="zw-arrow-btn"
            aria-label="Next print"
            onClick={() => engineRef.current?.stepArrow(1)}
          >
            <ArrowRight style={{ width: 'calc(20 * var(--u))', minWidth: '18px' }} strokeWidth={1.6} />
          </button>
        </div>

        <div className="zw-hint">
          <span className="zw-mask">
            <span className="zw-mask-inner" style={{ '--delay': '250ms' }}>
              {isFocused
                ? 'Click the painting to open it'
                : 'Scroll or drag to walk round'}
            </span>
          </span>
          <span className="zw-mask">
            <span className="zw-mask-inner" style={{ '--delay': '310ms' }}>
              {isFocused
                ? 'Esc or click away to step back'
                : 'Click a painting to look closer'}
            </span>
          </span>
        </div>

        <div className="zw-toggle" role="tablist" aria-label="View mode">
          <button
            type="button"
            role="tab"
            aria-selected={!isOverlayPageOpen}
            className={`zw-toggle-btn ${!isOverlayPageOpen ? 'is-active' : ''}`}
            onClick={() => navigateToPage('index')}
          >
            GALLERY
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activePage?.template === 'collection'}
            className={`zw-toggle-btn ${
              activePage?.template === 'collection' ? 'is-active' : ''
            }`}
            onClick={() => navigateToPage('shop')}
          >
            LIST
          </button>
        </div>

        <div className="zw-caption">
          <p className="zw-kicker">
            <span className="zw-mask">
              <span className="zw-mask-inner" style={{ '--delay': '370ms' }}>
                {galleryPage?.kicker || cms.site.collectionKicker}
              </span>
            </span>
          </p>
          <div className="zw-headline-row">
            <h1 className="zw-headline">
              <span className="zw-mask">
                <span className="zw-mask-inner" style={{ '--delay': '430ms' }}>
                  {galleryPage?.title || cms.site.collectionTitle}
                </span>
              </span>
            </h1>
            <button
              type="button"
              className="zw-enter-link"
              onClick={() =>
                navigateToPage(galleryPage?.ctaTargetSlug || 'shop')
              }
            >
              <span className="zw-mask">
                <span className="zw-mask-inner" style={{ '--delay': '490ms' }}>
                  {(galleryPage?.ctaLabel || cms.site.collectionCta) + ' →'}
                </span>
              </span>
            </button>
          </div>
        </div>
      </div>

      <div
        className={`zw-open-pill ${showCursorPill ? 'is-visible' : ''}`}
        style={{
          left: `${pillX}px`,
          top: `${pillY}px`,
        }}
      >
        OPEN THE PRINT
      </div>
    </>
  );
}

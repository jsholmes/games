/* Fullscreen, dependency-free pan/zoom viewer for the shared Equal Earth atlas. */
(function (root) {
  'use strict';

  const WORLD = Object.freeze({ x: 0, y: 0, width: 1800, height: 876 });
  const MAX_ZOOM = 8;
  const MIN_WIDTH = WORLD.width / MAX_ZOOM;
  const MIN_HEIGHT = WORLD.height / MAX_ZOOM;

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function reset() {
    return { ...WORLD };
  }

  function normalise(view) {
    const width = clamp(Number(view?.width) || WORLD.width, MIN_WIDTH, WORLD.width);
    const height = clamp(Number(view?.height) || WORLD.height, MIN_HEIGHT, WORLD.height);
    return {
      x: clamp(Number(view?.x) || 0, 0, WORLD.width - width),
      y: clamp(Number(view?.y) || 0, 0, WORLD.height - height),
      width,
      height
    };
  }

  function zoomAt(view, factor, focusX = 0.5, focusY = 0.5) {
    const current = normalise(view);
    const safeFactor = Number.isFinite(factor) && factor > 0 ? factor : 1;
    const targetWidth = clamp(current.width / safeFactor, MIN_WIDTH, WORLD.width);
    const appliedFactor = current.width / targetWidth;
    const targetHeight = clamp(current.height / appliedFactor, MIN_HEIGHT, WORLD.height);
    const fx = clamp(Number(focusX) || 0, 0, 1);
    const fy = clamp(Number(focusY) || 0, 0, 1);
    return normalise({
      x: current.x + (current.width - targetWidth) * fx,
      y: current.y + (current.height - targetHeight) * fy,
      width: targetWidth,
      height: targetHeight
    });
  }

  function panBy(view, deltaClientX, deltaClientY, viewportWidth, viewportHeight) {
    const current = normalise(view);
    const width = Math.max(1, Number(viewportWidth) || 1);
    const height = Math.max(1, Number(viewportHeight) || 1);
    return normalise({
      ...current,
      x: current.x - (Number(deltaClientX) || 0) * current.width / width,
      y: current.y - (Number(deltaClientY) || 0) * current.height / height
    });
  }

  function zoomLevel(view) {
    return WORLD.width / normalise(view).width;
  }

  const math = Object.freeze({ WORLD, MAX_ZOOM, reset, normalise, zoomAt, panBy, zoomLevel });
  root.AtlasViewerMath = math;

  if (typeof document === 'undefined') return;

  let viewer;
  let stage;
  let mapHost;
  let svg;
  let title;
  let meta;
  let zoomReadout;
  let liveStatus;
  let view = reset();
  let opener = null;
  let currentFish = null;
  let dragStart = null;
  let pinchStart = null;
  let backgroundState = [];
  const pointers = new Map();

  function isolateBackground() {
    if (backgroundState.length) return;
    backgroundState = [...document.body.children]
      .filter(element => element !== viewer && element instanceof HTMLElement && element.tagName !== 'SCRIPT')
      .map(element => ({
        element,
        hadInert: element.hasAttribute('inert'),
        ariaHidden: element.getAttribute('aria-hidden')
      }));
    for (const { element } of backgroundState) {
      element.inert = true;
      element.setAttribute('aria-hidden', 'true');
    }
  }

  function restoreBackground() {
    for (const { element, hadInert, ariaHidden } of backgroundState) {
      if (hadInert) element.setAttribute('inert', '');
      else element.removeAttribute('inert');
      if (ariaHidden === null) element.removeAttribute('aria-hidden');
      else element.setAttribute('aria-hidden', ariaHidden);
    }
    backgroundState = [];
  }

  function elementsReady() {
    if (viewer) return true;
    viewer = document.getElementById('atlasViewer');
    stage = document.getElementById('atlasViewerStage');
    mapHost = document.getElementById('atlasViewerMap');
    title = document.getElementById('atlasViewerTitle');
    meta = document.getElementById('atlasViewerMeta');
    zoomReadout = document.getElementById('atlasZoomReadout');
    liveStatus = document.getElementById('atlasViewerStatus');
    return Boolean(viewer && stage && mapHost && title && meta && zoomReadout && liveStatus);
  }

  function renderView(announce = false) {
    if (!svg) return;
    const safe = normalise(view);
    view = safe;
    svg.setAttribute('viewBox', `${safe.x} ${safe.y} ${safe.width} ${safe.height}`);
    const percent = Math.round(zoomLevel(safe) * 100);
    zoomReadout.textContent = `${percent}%`;
    zoomReadout.setAttribute('aria-label', `Map zoom ${percent} percent`);
    if (announce) liveStatus.textContent = `Map zoom ${percent} percent`;
  }

  function focusFromClient(clientX, clientY) {
    const rect = svg?.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) return { x: 0.5, y: 0.5 };
    return {
      x: clamp((clientX - rect.left) / rect.width, 0, 1),
      y: clamp((clientY - rect.top) / rect.height, 0, 1)
    };
  }

  function zoomFromClient(factor, clientX, clientY, announce = false) {
    const focus = focusFromClient(clientX, clientY);
    view = zoomAt(view, factor, focus.x, focus.y);
    renderView(announce);
  }

  function stageRect() {
    const rect = stage.getBoundingClientRect();
    return { width: Math.max(1, rect.width), height: Math.max(1, rect.height) };
  }

  function midpoint(points) {
    return {
      x: (points[0].x + points[1].x) / 2,
      y: (points[0].y + points[1].y) / 2
    };
  }

  function distance(points) {
    return Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y);
  }

  function beginPinch() {
    const points = [...pointers.values()];
    if (points.length !== 2) {
      pinchStart = null;
      return;
    }
    pinchStart = {
      view: { ...view },
      distance: Math.max(1, distance(points)),
      midpoint: midpoint(points)
    };
    dragStart = null;
  }

  function onPointerDown(event) {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    event.preventDefault();
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    stage.setPointerCapture?.(event.pointerId);
    if (pointers.size===2) {
      beginPinch();
    } else if (pointers.size === 1) {
      dragStart = { x: event.clientX, y: event.clientY, view: { ...view } };
    }
    stage.classList.add('is-dragging');
  }

  function onPointerMove(event) {
    if (!pointers.has(event.pointerId)) return;
    event.preventDefault();
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const rect = stageRect();

    if (pointers.size===2 && pinchStart) {
      const points = [...pointers.values()];
      const nowMidpoint = midpoint(points);
      const factor = Math.max(0.05, distance(points) / pinchStart.distance);
      const focus = focusFromClient(pinchStart.midpoint.x, pinchStart.midpoint.y);
      let next = zoomAt(pinchStart.view, factor, focus.x, focus.y);
      next = panBy(
        next,
        nowMidpoint.x - pinchStart.midpoint.x,
        nowMidpoint.y - pinchStart.midpoint.y,
        rect.width,
        rect.height
      );
      view = next;
      renderView();
    } else if (pointers.size === 1 && dragStart) {
      view = panBy(
        dragStart.view,
        event.clientX - dragStart.x,
        event.clientY - dragStart.y,
        rect.width,
        rect.height
      );
      renderView();
    }
  }

  function onPointerEnd(event) {
    if (pointers.has(event.pointerId)) {
      pointers.delete(event.pointerId);
      stage.releasePointerCapture?.(event.pointerId);
    }
    pinchStart = null;
    if (pointers.size === 1) {
      const point = [...pointers.values()][0];
      dragStart = { x: point.x, y: point.y, view: { ...view } };
    } else {
      dragStart = null;
      stage.classList.remove('is-dragging');
    }
  }

  function onWheel(event) {
    event.preventDefault();
    const factor = Math.exp(clamp(-event.deltaY * 0.002, -0.7, 0.7));
    zoomFromClient(factor, event.clientX, event.clientY);
  }

  function onDoubleClick(event) {
    event.preventDefault();
    zoomFromClient(2, event.clientX, event.clientY, true);
  }

  function atlasZoom(factor) {
    if (!svg) return;
    view = zoomAt(view, factor, 0.5, 0.5);
    renderView(true);
  }

  function atlasReset() {
    view = reset();
    renderView(true);
  }

  function fitRelevantContent() {
    if (!svg) return reset();
    const targets = [...svg.querySelectorAll('.atlas-range:not(.atlas-range--texture), .atlas-catch-marker')];
    const boxes = targets.flatMap(element => {
      try {
        const box = element.getBBox();
        return box.width > 0 && box.height > 0 ? [box] : [];
      } catch (_) {
        return [];
      }
    });
    if (!boxes.length) return reset();

    const minX = Math.min(...boxes.map(box => box.x));
    const minY = Math.min(...boxes.map(box => box.y));
    const maxX = Math.max(...boxes.map(box => box.x + box.width));
    const maxY = Math.max(...boxes.map(box => box.y + box.height));
    const contentWidth = Math.max(1, maxX - minX);
    const contentHeight = Math.max(1, maxY - minY);
    let width = Math.max(MIN_WIDTH, contentWidth * 1.34);
    let height = Math.max(MIN_HEIGHT, contentHeight * 1.34);
    const rect = stageRect();
    const viewportAspect = rect.width / rect.height;
    if (width / height > viewportAspect) height = width / viewportAspect;
    else width = height * viewportAspect;
    const maxInitialDisplayScale = 2.6;
    width = Math.max(width, rect.width / maxInitialDisplayScale);
    height = Math.max(height, rect.height / maxInitialDisplayScale);
    width = clamp(width, MIN_WIDTH, WORLD.width);
    height = clamp(height, MIN_HEIGHT, WORLD.height);
    return normalise({
      x: (minX + maxX - width) / 2,
      y: (minY + maxY - height) / 2,
      width,
      height
    });
  }

  function panKeyboard(direction) {
    if (!svg) return;
    const rect = stageRect();
    const step = 72;
    const delta = {
      ArrowLeft: [step, 0],
      ArrowRight: [-step, 0],
      ArrowUp: [0, step],
      ArrowDown: [0, -step]
    }[direction];
    if (!delta) return;
    view = panBy(view, delta[0], delta[1], rect.width, rect.height);
    renderView();
  }

  function trapFocus(event) {
    const focusable = [...viewer.querySelectorAll('button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')]
      .filter(element => !element.hidden && element.getClientRects().length > 0);
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function onViewerKeyDown(event) {
    switch (event.key) {
      case 'Escape':
        event.preventDefault();
        closeAtlasViewer();
        break;
      case 'Tab':
        trapFocus(event);
        break;
      case '+':
      case '=':
        event.preventDefault();
        atlasZoom(2);
        break;
      case '-':
      case '_':
        event.preventDefault();
        atlasZoom(0.5);
        break;
      case '0':
      case 'Home':
        event.preventDefault();
        atlasReset();
        break;
      case 'ArrowLeft':
      case 'ArrowRight':
      case 'ArrowUp':
      case 'ArrowDown':
        event.preventDefault();
        panKeyboard(event.key);
        break;
    }
  }

  function bindEvents() {
    if (!elementsReady() || viewer.dataset.bound === 'true') return;
    viewer.dataset.bound = 'true';
    stage.addEventListener('pointerdown', onPointerDown);
    stage.addEventListener('pointermove', onPointerMove);
    stage.addEventListener('pointerup', onPointerEnd);
    stage.addEventListener('pointercancel', onPointerEnd);
    stage.addEventListener('wheel', onWheel, { passive: false });
    stage.addEventListener('dblclick', onDoubleClick);
    viewer.addEventListener('keydown', onViewerKeyDown);
    document.getElementById('atlasViewerClose').addEventListener('click', closeAtlasViewer);
    document.getElementById('atlasZoomOut').addEventListener('click', () => atlasZoom(0.5));
    document.getElementById('atlasZoomIn').addEventListener('click', () => atlasZoom(2));
    document.getElementById('atlasZoomReset').addEventListener('click', atlasReset);
  }

  function openAtlasViewer(index, sourceElement) {
    bindEvents();
    const records = Array.isArray(root.catalogueFishData)
      ? root.catalogueFishData
      : (typeof fishData !== 'undefined' ? fishData : root.fishData);
    if (!viewer || !Array.isArray(records) || typeof root.makeMapHTML !== 'function') return false;
    if (!Number.isInteger(index) || index < 0 || index >= records.length) return false;
    const fish = records[index];
    const wasHidden = viewer.hidden;
    currentFish = fish;
    title.textContent = `${fish.name} · Habitat Atlas`;
    if (fish.catchLocation) {
      meta.textContent = `${fish.catchLocation.precision}. The dashed halo shows location uncertainty; no exact GPS is claimed.`;
    } else {
      meta.textContent = 'General biological range. Drag to pan, and pinch or use the controls to zoom.';
    }
    mapHost.innerHTML = root.makeMapHTML(fish);
    svg = mapHost.querySelector('.atlas-map');
    if (!svg) {
      mapHost.replaceChildren();
      currentFish = null;
      return false;
    }
    if (wasHidden) opener = sourceElement || document.activeElement;
    pointers.clear();
    dragStart = null;
    pinchStart = null;
    viewer.hidden = false;
    document.body.classList.add('atlas-viewer-open');
    view = fitRelevantContent();
    renderView();
    document.getElementById('atlasViewerClose')?.focus({ preventScroll: true });
    isolateBackground();
    return true;
  }

  function closeAtlasViewer() {
    if (!elementsReady() || viewer.hidden) return;
    viewer.hidden = true;
    document.body.classList.remove('atlas-viewer-open');
    restoreBackground();
    mapHost.replaceChildren();
    svg = null;
    currentFish = null;
    pointers.clear();
    dragStart = null;
    pinchStart = null;
    const restore = opener;
    opener = null;
    restore?.focus?.();
  }

  function handleAtlasTriggerKey(event, index, sourceElement) {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    openAtlasViewer(index, sourceElement);
  }

  root.openAtlasViewer = openAtlasViewer;
  root.closeAtlasViewer = closeAtlasViewer;
  root.handleAtlasTriggerKey = handleAtlasTriggerKey;
  root.atlasZoom = atlasZoom;
  root.atlasReset = atlasReset;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindEvents, { once: true });
  } else {
    bindEvents();
  }
})(typeof window !== 'undefined' ? window : globalThis);

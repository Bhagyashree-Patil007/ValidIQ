import { useEffect, useRef } from 'react';

const FRAME_INTERVAL = 1000 / 30;
const MAX_DEVICE_PIXEL_RATIO = 1.5;

function createNodes(width, height) {
  const area = width * height;
  const isMobile = width < 640;
  const count = Math.min(
    isMobile ? 34 : 92,
    Math.max(isMobile ? 18 : 32, Math.round(area / (isMobile ? 22000 : 17000)))
  );

  return Array.from({ length: count }, () => {
    const angle = Math.random() * Math.PI * 2;
    const layerRoll = Math.random();
    const layer =
      layerRoll < 0.12
        ? 'foreground'
        : layerRoll < 0.72
          ? 'middle'
          : 'background';
    const depth =
      layer === 'foreground'
        ? 0.78 + Math.random() * 0.22
        : layer === 'middle'
          ? 0.4 + Math.random() * 0.38
          : 0.1 + Math.random() * 0.28;
    const speed =
      layer === 'foreground'
        ? 4 + depth * 3
        : layer === 'middle'
          ? 2.5 + depth * 3
          : 1 + depth * 2;
    const tone = Math.random() < 0.05 ? 'rose' : 'blue';
    const highlight = tone === 'blue' && Math.random() < 0.08;

    return {
      x: Math.random() * width,
      y: Math.random() * height,
      layer,
      depth,
      phase: Math.random() * Math.PI * 2,
      parallax: layer === 'foreground' ? 1 : layer === 'middle' ? 0.58 : 0.22,
      radius:
        layer === 'foreground'
          ? 1.5 + depth * 0.95
          : layer === 'middle'
            ? 0.85 + depth * 0.75
            : 0.55 + depth * 0.55,
      opacity:
        (layer === 'foreground'
          ? 0.58 + depth * 0.2
          : layer === 'middle'
            ? 0.36 + depth * 0.36
            : 0.18 + depth * 0.22) + (highlight ? 0.1 : 0),
      highlight,
      edgeOpacity: 1,
      tone,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
    };
  });
}

export default function ConnectedNetworkBackground() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');

    if (!canvas || !context) {
      return undefined;
    }

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let animationFrame = 0;
    let lastFrameTime = 0;
    let animationTime = 0;
    let pointerTargetX = 0;
    let pointerTargetY = 0;
    let pointerX = 0;
    let pointerY = 0;
    let width = 0;
    let height = 0;
    let nodes = [];

    const resizeCanvas = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const pixelRatio = Math.min(window.devicePixelRatio || 1, MAX_DEVICE_PIXEL_RATIO);

      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      nodes = createNodes(width, height);
    };

    const draw = (elapsedSeconds) => {
      animationTime += elapsedSeconds;
      const easing = 1 - Math.exp(-elapsedSeconds * 5);
      pointerX += (pointerTargetX - pointerX) * easing;
      pointerY += (pointerTargetY - pointerY) * easing;
      context.clearRect(0, 0, width, height);

      const parallaxRange = width < 640 ? 14 : 30;
      const edgeFade = 24;

      for (const node of nodes) {
        node.x += node.vx * elapsedSeconds;
        node.y += node.vy * elapsedSeconds;

        if (node.x < -12) node.x = width + 12;
        if (node.x > width + 12) node.x = -12;
        if (node.y < -12) node.y = height + 12;
        if (node.y > height + 12) node.y = -12;

        const perspective = 0.84 + node.depth * 0.16;
        const edgeFadeX = Math.max(
          0,
          Math.min(1, (node.x + edgeFade) / edgeFade, (width + edgeFade - node.x) / edgeFade)
        );
        const edgeFadeY = Math.max(
          0,
          Math.min(1, (node.y + edgeFade) / edgeFade, (height + edgeFade - node.y) / edgeFade)
        );
        node.edgeOpacity = Math.min(edgeFadeX, edgeFadeY);
        node.renderX =
          width / 2 +
          (node.x - width / 2) * perspective -
          pointerX * parallaxRange * node.parallax +
          Math.sin(animationTime * 0.32 + node.phase) * node.depth * 1.2;
        node.renderY =
          height / 2 +
          (node.y - height / 2) * perspective -
          pointerY * parallaxRange * node.parallax +
          Math.cos(animationTime * 0.27 + node.phase) * node.depth * 0.8;
        node.renderRadius = node.radius * (0.86 + node.depth * 0.14);
      }

      const maxDistance = width < 640 ? 105 : 132;
      const maxDistanceSquared = maxDistance * maxDistance;

      for (let first = 0; first < nodes.length; first += 1) {
        const node = nodes[first];

        for (let second = first + 1; second < nodes.length; second += 1) {
          const neighbor = nodes[second];
          if (Math.abs(node.depth - neighbor.depth) > 0.42) continue;

          const dx = node.renderX - neighbor.renderX;
          const dy = node.renderY - neighbor.renderY;
          const distanceSquared = dx * dx + dy * dy;

          if (distanceSquared >= maxDistanceSquared) continue;

          const distance = Math.sqrt(distanceSquared);
          const averageDepth = (node.depth + neighbor.depth) / 2;
          const highlightStrength = node.highlight || neighbor.highlight ? 1.25 : 1;
          const layerStrength =
            node.layer === 'middle' && neighbor.layer === 'middle' ? 1.1 : 0.85;
          const visibility = Math.min(node.edgeOpacity, neighbor.edgeOpacity);
          const strength =
            (1 - distance / maxDistance) *
            (0.1 + averageDepth * 0.17) *
            highlightStrength *
            layerStrength *
            visibility;
          const isRose = node.tone === 'rose' || neighbor.tone === 'rose';

          context.beginPath();
          context.moveTo(node.renderX, node.renderY);
          context.lineTo(neighbor.renderX, neighbor.renderY);
          context.strokeStyle = isRose
            ? `rgba(255, 45, 149, ${strength * 0.55})`
            : `rgba(0, 123, 167, ${strength})`;
          context.lineWidth = 0.55 + averageDepth * 0.45;
          context.stroke();
        }
      }

      for (const node of nodes) {
        if (node.edgeOpacity <= 0) continue;

        const isRose = node.tone === 'rose';
        const color = isRose ? '255, 45, 149' : '0, 123, 167';

        context.beginPath();
        context.arc(node.renderX, node.renderY, node.renderRadius, 0, Math.PI * 2);
        context.fillStyle = `rgba(${color}, ${node.opacity * node.edgeOpacity})`;
        context.shadowColor = `rgba(${color}, ${isRose ? 0.48 : node.highlight ? 0.6 : 0.42})`;
        context.shadowBlur =
          node.layer === 'foreground'
            ? 8 + node.depth * 3
            : node.layer === 'middle'
              ? 4 + node.depth * 3
              : 1.5 + node.depth * 2;
        context.fill();
        context.shadowBlur = 0;
      }
    };

    const animate = (time) => {
      animationFrame = window.requestAnimationFrame(animate);

      if (time - lastFrameTime < FRAME_INTERVAL) return;

      const elapsedSeconds = lastFrameTime
        ? Math.min((time - lastFrameTime) / 1000, 0.05)
        : 0;
      lastFrameTime = time;
      draw(elapsedSeconds);
    };

    const stopAnimation = () => {
      window.cancelAnimationFrame(animationFrame);
      animationFrame = 0;
      lastFrameTime = 0;
    };

    const handlePointerMove = (event) => {
      if (reducedMotion.matches || width === 0 || height === 0) return;

      pointerTargetX = Math.max(-1, Math.min(1, (event.clientX / width) * 2 - 1));
      pointerTargetY = Math.max(-1, Math.min(1, (event.clientY / height) * 2 - 1));
    };

    const resetPointer = () => {
      pointerTargetX = 0;
      pointerTargetY = 0;
    };

    const handlePointerOut = (event) => {
      if (!event.relatedTarget) resetPointer();
    };

    const updateMotion = () => {
      stopAnimation();
      if (reducedMotion.matches) {
        resetPointer();
        pointerX = 0;
        pointerY = 0;
        context.clearRect(0, 0, width, height);
        return;
      }
      resizeCanvas();
      animationFrame = window.requestAnimationFrame(animate);
    };

    updateMotion();
    const handleResize = () => {
      if (!reducedMotion.matches) resizeCanvas();
    };

    window.addEventListener('resize', handleResize, { passive: true });
    reducedMotion.addEventListener('change', updateMotion);
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerup', resetPointer, { passive: true });
    window.addEventListener('pointercancel', resetPointer, { passive: true });
    window.addEventListener('pointerleave', resetPointer, { passive: true });
    window.addEventListener('pointerout', handlePointerOut, { passive: true });
    window.addEventListener('blur', resetPointer);

    return () => {
      stopAnimation();
      window.removeEventListener('resize', handleResize);
      reducedMotion.removeEventListener('change', updateMotion);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', resetPointer);
      window.removeEventListener('pointercancel', resetPointer);
      window.removeEventListener('pointerleave', resetPointer);
      window.removeEventListener('pointerout', handlePointerOut);
      window.removeEventListener('blur', resetPointer);
    };
  }, []);

  return (
    <div className="connected-network-backdrop" aria-hidden="true">
      <canvas ref={canvasRef} className="connected-network-canvas" />
    </div>
  );
}

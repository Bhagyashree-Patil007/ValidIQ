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
    const depth = 0.3 + Math.random() * 0.7;
    const speed = 3 + depth * 8;
    const tone = Math.random() < 0.08 ? 'rose' : 'blue';

    return {
      x: Math.random() * width,
      y: Math.random() * height,
      depth,
      radius: 0.7 + depth * 1.1,
      opacity: 0.22 + depth * 0.42,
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
      context.clearRect(0, 0, width, height);

      for (const node of nodes) {
        node.x += node.vx * elapsedSeconds;
        node.y += node.vy * elapsedSeconds;

        if (node.x < -12) node.x = width + 12;
        if (node.x > width + 12) node.x = -12;
        if (node.y < -12) node.y = height + 12;
        if (node.y > height + 12) node.y = -12;
      }

      const maxDistance = width < 640 ? 105 : 132;
      const maxDistanceSquared = maxDistance * maxDistance;

      for (let first = 0; first < nodes.length; first += 1) {
        const node = nodes[first];

        for (let second = first + 1; second < nodes.length; second += 1) {
          const neighbor = nodes[second];
          const dx = node.x - neighbor.x;
          const dy = node.y - neighbor.y;
          const distanceSquared = dx * dx + dy * dy;

          if (distanceSquared >= maxDistanceSquared) continue;

          const distance = Math.sqrt(distanceSquared);
          const strength = (1 - distance / maxDistance) * 0.16;
          const isRose = node.tone === 'rose' || neighbor.tone === 'rose';

          context.beginPath();
          context.moveTo(node.x, node.y);
          context.lineTo(neighbor.x, neighbor.y);
          context.strokeStyle = isRose
            ? `rgba(255, 45, 149, ${strength * 0.68})`
            : `rgba(0, 123, 167, ${strength})`;
          context.lineWidth = 0.65 + Math.min(node.depth, neighbor.depth) * 0.35;
          context.stroke();
        }
      }

      for (const node of nodes) {
        const isRose = node.tone === 'rose';
        const color = isRose ? '255, 45, 149' : '0, 123, 167';

        context.beginPath();
        context.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
        context.fillStyle = `rgba(${color}, ${node.opacity})`;
        context.shadowColor = `rgba(${color}, ${isRose ? 0.42 : 0.34})`;
        context.shadowBlur = node.depth * 8;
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

    const updateMotion = () => {
      stopAnimation();
      if (reducedMotion.matches) {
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

    return () => {
      stopAnimation();
      window.removeEventListener('resize', handleResize);
      reducedMotion.removeEventListener('change', updateMotion);
    };
  }, []);

  return (
    <div className="connected-network-backdrop" aria-hidden="true">
      <canvas ref={canvasRef} className="connected-network-canvas" />
    </div>
  );
}

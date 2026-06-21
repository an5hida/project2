'use client';

import confetti from 'canvas-confetti';

export function burstConfetti(opts?: confetti.Options) {
  confetti({
    particleCount: 60,
    spread: 70,
    origin: { y: 0.6 },
    scalar: 0.8,
    ticks: 200,
    colors: ['#FFC2D6', '#FFE9B3', '#C8E8C0', '#B3D9FF', '#E0C8FF'],
    ...opts,
  });
}

export function burstHearts() {
  const hearts = confetti.shapeFromText({ text: '♥', scalar: 2 });
  confetti({
    particleCount: 25,
    spread: 80,
    origin: { y: 0.6 },
    shapes: [hearts],
    scalar: 2,
    ticks: 200,
    colors: ['#FF6B95', '#FFB3C6', '#FF8FAB'],
  });
}

export function burstSparkles() {
  const star = confetti.shapeFromText({ text: '✦', scalar: 2 });
  confetti({
    particleCount: 40,
    spread: 100,
    origin: { y: 0.7 },
    shapes: [star],
    scalar: 2,
    ticks: 220,
    colors: ['#FFD86B', '#FFE9A8', '#FFC86B'],
  });
}

export function burstBirthday() {
  const end = Date.now() + 1200;
  const colors = ['#FFC2D6', '#FFE9B3', '#C8E8C0', '#B3D9FF', '#E0C8FF', '#FF6B95'];
  (function frame() {
    confetti({
      particleCount: 4,
      angle: 60,
      spread: 55,
      origin: { x: 0 },
      colors,
      scalar: 0.9,
    });
    confetti({
      particleCount: 4,
      angle: 120,
      spread: 55,
      origin: { x: 1 },
      colors,
      scalar: 0.9,
    });
    if (Date.now() < end) requestAnimationFrame(frame);
  })();
}

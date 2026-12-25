import React from 'react';
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'framer-motion';

interface InteractiveWellnessArtProps {
  className?: string;
}

const FLOATING_MOTES = [
  {
    id: 'mote-1',
    size: 'w-3 h-3',
    color: 'bg-[#FFCBF2]',
    pos: 'top-[14%] left-[18%]',
    yRange: [-8, 8, -8],
    duration: 4.2,
  },
  {
    id: 'mote-2',
    size: 'w-2.5 h-2.5',
    color: 'bg-[#C0FDFF]',
    pos: 'top-[22%] right-[14%]',
    yRange: [7, -7, 7],
    duration: 3.8,
  },
  {
    id: 'mote-3',
    size: 'w-3.5 h-3.5',
    color: 'bg-[#D8BBFF]',
    pos: 'bottom-[24%] left-[12%]',
    yRange: [-6, 9, -6],
    duration: 4.8,
  },
  {
    id: 'mote-4',
    size: 'w-2 h-2',
    color: 'bg-[#C8E7FF]',
    pos: 'bottom-[18%] right-[18%]',
    yRange: [8, -6, 8],
    duration: 3.5,
  },
  {
    id: 'mote-5',
    size: 'w-2.5 h-2.5',
    color: 'bg-[#DEAAFF]',
    pos: 'top-[48%] right-[8%]',
    yRange: [-5, 6, -5],
    duration: 4.5,
  },
];

export const InteractiveWellnessArt: React.FC<InteractiveWellnessArtProps> = ({
  className = '',
}) => {
  const reduceMotion = useReducedMotion();
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);

  const smoothX = useSpring(pointerX, { stiffness: 110, damping: 18, mass: 0.6 });
  const smoothY = useSpring(pointerY, { stiffness: 110, damping: 18, mass: 0.6 });

  const rotateY = useTransform(smoothX, [-1, 1], [-12, 12]);
  const rotateX = useTransform(smoothY, [-1, 1], [10, -10]);
  const translateX = useTransform(smoothX, [-1, 1], [-8, 8]);
  const translateY = useTransform(smoothY, [-1, 1], [-7, 7]);

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (reduceMotion || event.pointerType !== 'mouse') return;
    const bounds = event.currentTarget.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const nx = ((event.clientX - bounds.left) / bounds.width - 0.5) * 2;
    const ny = ((event.clientY - bounds.top) / bounds.height - 0.5) * 2;
    pointerX.set(Math.max(-1, Math.min(1, nx)));
    pointerY.set(Math.max(-1, Math.min(1, ny)));
  };

  const resetPosition = () => {
    pointerX.set(0);
    pointerY.set(0);
  };

  return (
    <div
      className={`relative flex aspect-square w-full max-w-[240px] sm:max-w-[280px] lg:max-w-[310px] touch-pan-y items-center justify-center ${className}`}
      style={{ perspective: 900 }}
      onPointerMove={handlePointerMove}
      onPointerLeave={resetPosition}
      aria-label="Animated 3D wellness illustration with floating lavender butterfly"
      role="img"
    >
      <motion.div
        className="relative flex h-full w-full items-center justify-center"
        style={
          reduceMotion
            ? undefined
            : {
                transformStyle: 'preserve-3d',
                rotateX,
                rotateY,
                x: translateX,
                y: translateY,
              }
        }
      >
        {/* Back 3D depth aura & orbital halo */}
        {!reduceMotion && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-3 flex items-center justify-center"
            style={{ transform: 'translateZ(-24px)' }}
          >
            <motion.div
              className="h-full w-full rounded-full bg-[radial-gradient(circle,rgba(216,187,255,0.45)_0%,rgba(255,203,242,0.22)_50%,transparent_75%)]"
              animate={{ scale: [0.94, 1.06, 0.94], opacity: [0.75, 1, 0.75] }}
              transition={{ duration: 5.2, repeat: Infinity, ease: 'easeInOut' }}
            />
            <motion.div
              className="absolute inset-2 rounded-full border border-dashed border-[#C8B8D8]/70"
              animate={{ rotate: 360 }}
              transition={{ duration: 28, repeat: Infinity, ease: 'linear' }}
            />
            <motion.div
              className="absolute inset-6 rounded-full border border-[#DEAAFF]/50"
              style={{ transform: 'rotateX(68deg)' }}
              animate={{ rotateZ: -360 }}
              transition={{ duration: 22, repeat: Infinity, ease: 'linear' }}
            />
          </div>
        )}

        {/* Main animated SVG artwork elevated in 3D space */}
        <motion.div
          className="relative h-full w-full flex items-center justify-center"
          style={reduceMotion ? undefined : { transform: 'translateZ(22px)' }}
          animate={
            reduceMotion
              ? undefined
              : {
                  y: [-5, 5, -5],
                  rotateZ: [-1.2, 1.2, -1.2],
                }
          }
          transition={
            reduceMotion
              ? undefined
              : {
                  duration: 5.5,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }
          }
        >
          <img
            src="/herlytics-wellness-art.svg"
            alt="Animated lavender, blush, and aqua wellness illustration with gently fluttering butterfly"
            draggable={false}
            className="h-full w-full select-none object-contain drop-shadow-[0_14px_24px_rgba(118,84,181,0.16)]"
          />
        </motion.div>

        {/* Foreground 3D floating motes */}
        {!reduceMotion && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{ transform: 'translateZ(42px)' }}
          >
            {FLOATING_MOTES.map((mote) => (
              <motion.span
                key={mote.id}
                className={`absolute rounded-full opacity-80 blur-[0.5px] ${mote.size} ${mote.color} ${mote.pos}`}
                animate={{
                  y: mote.yRange,
                  scale: [0.9, 1.2, 0.9],
                  opacity: [0.55, 0.95, 0.55],
                }}
                transition={{
                  duration: mote.duration,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
              />
            ))}
          </div>
        )}
      </motion.div>
    </div>
  );
};

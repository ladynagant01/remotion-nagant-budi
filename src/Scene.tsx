import {
  AbsoluteFill,
  Audio,
  Composition,
  interpolate,
  Sequence,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { whoosh } from "@remotion/sfx";

// -----------------------------------------------------------------------------
// SCENE3D CINEMATIC — 90 seconds | 30 fps | 1080 x 1920 | 5 distinct chapters
// CPU-optimized Three.js scene: no post-processing, fewer geometry segments,
// fewer lights, basic materials for secondary objects, and deterministic frame motion.
// The canvas DPR is intentionally lower than 1 to reduce software rasterization cost;
// HTML typography and HUD remain at composition resolution.
// -----------------------------------------------------------------------------

const FPS = 30;
const DURATION_IN_FRAMES = 90 * FPS;
const FRAMES_PER_CHAPTER = 18 * FPS;
const WIDTH = 1080;
const HEIGHT = 1920;
const THREE_DPR = 0.78; // Raise to 0.9 or 1.0 if you prefer sharper 3D at the cost of speed.

const SPRING_CONFIG = { damping: 16, stiffness: 105, mass: 0.9 };
const FONT = "Arial, Helvetica, sans-serif";

const CHAPTERS = [
  {
    number: "01 / 05",
    kicker: "THE FIRST SPARK",
    title: "AWAL SEBUAH CAHAYA",
    subtitle: "Semua dimulai dari satu titik",
    accent: "#a78bfa",
    core: "#8b5cf6",
    emissive: "#32105e",
  },
  {
    number: "02 / 05",
    kicker: "ORBITAL DISCOVERY",
    title: "MENJELAJAHI ORBIT",
    subtitle: "Bentuk menemukan jalurnya",
    accent: "#38bdf8",
    core: "#22a6c7",
    emissive: "#073b54",
  },
  {
    number: "03 / 05",
    kicker: "LIVING GEOMETRY",
    title: "GEOMETRI YANG HIDUP",
    subtitle: "Setiap sudut menyimpan kemungkinan",
    accent: "#f0abfc",
    core: "#c084fc",
    emissive: "#45105b",
  },
  {
    number: "04 / 05",
    kicker: "ENERGY FLOW",
    title: "ENERGI TERBENTUK",
    subtitle: "Cahaya mengalir melalui dimensi",
    accent: "#fbbf24",
    core: "#f59e0b",
    emissive: "#63300a",
  },
  {
    number: "05 / 05",
    kicker: "A NEW HORIZON",
    title: "RUANG TANPA BATAS",
    subtitle: "Sebuah dunia baru terwujud",
    accent: "#67e8f9",
    core: "#67e8f9",
    emissive: "#06445a",
  },
] as const;

const clamp = { extrapolateLeft: "clamp" as const, extrapolateRight: "clamp" as const };

// A satellite is a deliberately low-poly mesh to keep software WebGL rendering
// affordable on a CPU-only Google Colab runtime.
const Satellite: React.FC<{ index: number; frame: number; accent: string; visible: boolean }> = ({
  index,
  frame,
  accent,
  visible,
}) => {
  const angle = (index / 4) * Math.PI * 2 + frame * (0.008 + index * 0.00035);
  const radius = 1.45 + Math.sin(frame * 0.025 + index) * 0.14;
  const x = Math.cos(angle) * radius * 0.78;
  const y = Math.sin(angle) * radius * 1.16;
  const z = Math.sin(angle * 1.7) * 0.45;
  const size = 0.11 + (index % 3) * 0.035;
  const scale = visible ? 1 : 0.001;

  return (
    <mesh position={[x, y, z]} rotation={[frame * 0.013 + index, frame * 0.009, index * 0.7]} scale={scale}>
      <octahedronGeometry args={[size, 0]} />
      <meshBasicMaterial color={accent} toneMapped={false} />
    </mesh>
  );
};

const OrbitRing: React.FC<{
  frame: number;
  index: number;
  accent: string;
  strength: number;
}> = ({ frame, index, accent, strength }) => {
  const tilt = [0.2 + index * 0.38, 0.25 + index * 0.55, frame * (index % 2 === 0 ? 0.006 : -0.005)];
  const scale = strength * (1 + Math.sin(frame * 0.025 + index) * 0.035);
  return (
    <mesh rotation={tilt as [number, number, number]} scale={scale}>
      <torusGeometry args={[1.48 + index * 0.24, 0.016 + (index === 0 ? 0.008 : 0), 5, 40]} />
      <meshBasicMaterial color={accent} transparent opacity={0.72} toneMapped={false} />
    </mesh>
  );
};

const CinematicWorld: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const chapterIndex = Math.min(CHAPTERS.length - 1, Math.floor(frame / FRAMES_PER_CHAPTER));
  const chapter = CHAPTERS[chapterIndex];
  const localFrame = frame - chapterIndex * FRAMES_PER_CHAPTER;
  const enter = spring({ frame: localFrame, fps, config: SPRING_CONFIG });
  const exit = interpolate(localFrame, [FRAMES_PER_CHAPTER - 28, FRAMES_PER_CHAPTER], [1, 0.92], clamp);
  const baseScale = interpolate(enter, [0, 1], [0.12, 1]) * exit;
  const t = frame / FPS;

  // Every chapter has a visibly different central silhouette.
  const coreRotation: [number, number, number] = [
    0.24 + Math.sin(t * 0.32) * 0.12,
    t * (0.35 + chapterIndex * 0.035),
    Math.sin(t * 0.22) * 0.16,
  ];
  const coreFloat = Math.sin(t * 1.25) * 0.14;
  const orbitStrength = chapterIndex === 0 ? 0.58 : chapterIndex === 1 ? 1 : chapterIndex === 2 ? 0.82 : 1.08;
  const showSatellites = chapterIndex >= 1;
  const chapterGeometry = chapterIndex;

  return (
    <>
      <ambientLight intensity={0.82} />
      <directionalLight position={[3.5, 4.5, 5]} intensity={2.0} color="#ffffff" />

      <group rotation={[Math.sin(t * 0.16) * 0.055, t * 0.075, Math.sin(t * 0.12) * 0.035]}>
        <group position={[0, 0.25 + coreFloat, 0]} scale={baseScale}>
          {/* Central artifact: silhouette changes across the five story chapters. */}
          <group rotation={coreRotation}>
            <mesh>
              {chapterGeometry === 0 ? <icosahedronGeometry args={[1.05, 1]} /> : null}
              {chapterGeometry === 1 ? <torusKnotGeometry args={[0.76, 0.22, 56, 7, 2, 3]} /> : null}
              {chapterGeometry === 2 ? <octahedronGeometry args={[1.28, 1]} /> : null}
              {chapterGeometry === 3 ? <dodecahedronGeometry args={[1.12, 1]} /> : null}
              {chapterGeometry === 4 ? <icosahedronGeometry args={[1.15, 1]} /> : null}
              <meshStandardMaterial
                color={chapter.core}
                emissive={chapter.emissive}
                emissiveIntensity={0.75}
                metalness={0.62}
                roughness={0.22}
                flatShading={chapterIndex === 2 || chapterIndex === 3}
              />
            </mesh>

            {/* Inner luminous core */}
            <mesh scale={0.36} rotation={[t * 0.8, t * 0.6, 0]}>
              <icosahedronGeometry args={[1, 1]} />
              <meshBasicMaterial color="#f8fafc" transparent opacity={0.68} />
            </mesh>

            {/* Thin meridian hoops */}
            <mesh rotation={[Math.PI / 2, 0.2, t * -0.18]} scale={1.12}>
              <torusGeometry args={[1.02, 0.018, 5, 48]} />
              <meshBasicMaterial color={chapter.accent} transparent opacity={0.9} toneMapped={false} />
            </mesh>
          </group>

          {/* Three orbital rings — their tilt and speed create parallax. */}
          <group rotation={[0.28, 0, 0]}>
            <OrbitRing frame={frame} index={0} accent={chapter.accent} strength={orbitStrength} />
            <OrbitRing frame={frame} index={1} accent="#38bdf8" strength={orbitStrength * (chapterIndex >= 2 ? 0.84 : 0.52)} />
            <OrbitRing frame={frame} index={2} accent="#c084fc" strength={orbitStrength * (chapterIndex >= 3 ? 0.72 : 0.34)} />
          </group>

          {/* Floating crystal satellites enter in chapter two and stay for the finale. */}
          {Array.from({ length: 4 }, (_, index) => (
            <Satellite key={index} index={index} frame={frame} accent={chapter.accent} visible={showSatellites} />
          ))}

          {/* A wider energy halo appears in the final two chapters. */}
          <mesh rotation={[Math.PI / 2.25, 0.3, t * 0.12]} scale={chapterIndex >= 3 ? 1.28 : 0.001}>
            <torusGeometry args={[1.68, 0.012, 4, 48]} />
            <meshBasicMaterial color="#fde68a" transparent opacity={0.72} />
          </mesh>
        </group>
      </group>
    </>
  );
};

const ChapterOverlay: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const chapterIndex = Math.min(CHAPTERS.length - 1, Math.floor(frame / FRAMES_PER_CHAPTER));
  const chapter = CHAPTERS[chapterIndex];
  const localFrame = frame - chapterIndex * FRAMES_PER_CHAPTER;
  const total = FRAMES_PER_CHAPTER;
  const pop = spring({ frame: localFrame, fps, config: SPRING_CONFIG });
  const opacity = interpolate(localFrame, [0, 16, total - 18, total], [0, 1, 1, 0], clamp);
  const y = interpolate(pop, [0, 1], [46, 0]);
  const scale = interpolate(pop, [0, 1], [0.94, 1]);
  const progress = frame / DURATION_IN_FRAMES;

  return (
    <AbsoluteFill style={{ pointerEvents: "none", fontFamily: FONT }}>
      {/* Cinematic top HUD */}
      <div style={{ position: "absolute", top: 82, left: 76, right: 76, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ color: "rgba(226,232,240,0.82)", fontSize: 22, letterSpacing: 5, fontWeight: 700 }}>
          MUSE <span style={{ color: chapter.accent }}> / </span> CINEMATIC 3D
        </div>
        <div style={{ color: chapter.accent, fontSize: 22, letterSpacing: 3, fontWeight: 700 }}>{chapter.number}</div>
      </div>
      <div style={{ position: "absolute", top: 132, left: 76, width: 126, height: 3, background: chapter.accent, opacity: 0.9 }} />

      {/* Lower-third title card, changing every eighteen seconds. */}
      <div style={{ position: "absolute", left: 64, right: 64, bottom: 248, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", opacity }}>
        <div style={{ color: chapter.accent, fontSize: 23, fontWeight: 700, letterSpacing: 7, marginBottom: 22 }}>
          {chapter.kicker}
        </div>
        <div style={{ color: "#f8fafc", fontSize: 76, fontWeight: 800, lineHeight: 1.03, letterSpacing: -1, textShadow: "0 8px 32px rgba(0,0,0,0.55)", transform: `translateY(${y}px) scale(${scale})` }}>
          {chapter.title}
        </div>
        <div style={{ marginTop: 24, color: "#cbd5e1", fontSize: 31, lineHeight: 1.35, fontWeight: 400, maxWidth: 880 }}>
          {chapter.subtitle}
        </div>
        <div style={{ width: 86, height: 3, background: chapter.accent, marginTop: 34, opacity: 0.85 }} />
      </div>

      {/* Small chapter timeline. */}
      <div style={{ position: "absolute", left: 76, right: 76, bottom: 104, display: "flex", gap: 10 }}>
        {CHAPTERS.map((item, index) => (
          <div key={item.number} style={{ flex: 1, height: 5, background: index <= chapterIndex ? item.accent : "rgba(226,232,240,0.18)", opacity: index === chapterIndex ? 1 : 0.56, borderRadius: 8 }} />
        ))}
      </div>
      <div style={{ position: "absolute", bottom: 58, left: 76, right: 76, display: "flex", justifyContent: "space-between", color: "rgba(203,213,225,0.56)", fontSize: 17, letterSpacing: 3 }}>
        <span>AN EXPERIMENT IN MOTION</span>
        <span>{Math.round(progress * 100)}%</span>
      </div>
    </AbsoluteFill>
  );
};

const ChapterFlash: React.FC = () => {
  const frame = useCurrentFrame();
  const chapterFrame = frame % FRAMES_PER_CHAPTER;
  const chapterIndex = Math.min(CHAPTERS.length - 1, Math.floor(frame / FRAMES_PER_CHAPTER));
  if (frame === 0) return null;
  const opacity = interpolate(chapterFrame, [0, 3, 11, 25], [0.34, 0.25, 0.06, 0], clamp);
  return (
    <AbsoluteFill
      style={{
        pointerEvents: "none",
        opacity,
        background: `radial-gradient(circle at 50% 46%, ${CHAPTERS[chapterIndex].accent} 0%, transparent 62%)`,
        mixBlendMode: "screen",
      }}
    />
  );
};

export const Scene: React.FC = () => {
  const frame = useCurrentFrame();
  const progress = frame / DURATION_IN_FRAMES;
  const chapterIndex = Math.min(CHAPTERS.length - 1, Math.floor(frame / FRAMES_PER_CHAPTER));
  const accent = CHAPTERS[chapterIndex].accent;

  return (
    <AbsoluteFill style={{ backgroundColor: "#070b18", fontFamily: FONT, overflow: "hidden" }}>
      {/* Layered background gives depth without expensive post-processing. */}
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse at 50% 43%, rgba(30,41,80,0.88) 0%, rgba(12,18,39,0.96) 42%, #050813 100%)",
        }}
      />
      <AbsoluteFill
        style={{
          opacity: 0.22,
          backgroundImage:
            "linear-gradient(rgba(148,163,184,0.09) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,0.07) 1px, transparent 1px)",
          backgroundSize: "120px 120px",
          maskImage: "radial-gradient(ellipse at center, black 18%, transparent 78%)",
        }}
      />

      <ThreeCanvas
        width={WIDTH}
        height={HEIGHT}
        camera={{ fov: 43, position: [0, 0, 8.2] }}
        dpr={THREE_DPR}
        gl={{ antialias: false, alpha: true, powerPreference: "low-power", stencil: false }}
        style={{ position: "absolute", top: 0, left: 0, width: WIDTH, height: HEIGHT }}
      >
        <color attach="background" args={["#070b18"]} />
        <CinematicWorld />
      </ThreeCanvas>

      {/* Edge vignette + accent light. */}
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          background: `radial-gradient(ellipse at 50% 43%, transparent 35%, rgba(0,0,0,0.42) 100%), linear-gradient(180deg, rgba(2,6,23,0.28), transparent 28%, transparent 70%, rgba(2,6,23,0.75))`,
        }}
      />
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          opacity: 0.12,
          background: `radial-gradient(ellipse at 50% 42%, ${accent} 0%, transparent 58%)`,
          mixBlendMode: "screen",
        }}
      />

      <ChapterOverlay />
      <ChapterFlash />

      {/* Original 45-second voice-over is preserved; the remaining visual timeline continues without narration. */}
      <Audio src={staticFile("vo.mp3")} />

      {/* Soft whoosh accents at chapter transitions. */}
      {[1, 2, 3, 4].map((chapter) => (
        <Sequence key={chapter} from={chapter * FRAMES_PER_CHAPTER} durationInFrames={36} layout="none">
          <Audio src={whoosh} volume={0.34} />
        </Sequence>
      ))}

      {/* Full-frame progress line at the bottom edge. */}
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 9, background: "rgba(255,255,255,0.12)" }}>
        <div style={{ height: "100%", width: `${progress * 100}%`, background: `linear-gradient(90deg, #8b5cf6, ${accent})` }} />
      </div>
    </AbsoluteFill>
  );
};

export const SceneComposition = () => {
  return (
    <Composition
      id="Scene3D"
      component={Scene}
      durationInFrames={DURATION_IN_FRAMES}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
    />
  );
};

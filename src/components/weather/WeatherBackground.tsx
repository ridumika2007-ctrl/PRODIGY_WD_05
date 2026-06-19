import { useMemo } from "react";
import type { Scene } from "@/lib/weather-utils";
import sunnyAsset from "@/assets/weather/sunny.jpg";
import rainAsset from "@/assets/weather/rain.jpg";
import cloudsAsset from "@/assets/weather/clouds.jpg";
import snowAsset from "@/assets/weather/snow.jpg";
import mistAsset from "@/assets/weather/mist.jpg";
import partlyAsset from "@/assets/weather/partly-cloudy.avif";
import thunderAsset from "@/assets/weather/thunder.jpg";

interface Props {
  scene: Scene;
}

const sceneImage: Record<Scene, string> = {
  sunny: sunnyAsset,
  partly: partlyAsset,
  cloudy: cloudsAsset,
  rainy: rainAsset,
  thunder: thunderAsset,
  snow: snowAsset,
  night: cloudsAsset,
  mist: mistAsset,
};

export function WeatherBackground({ scene }: Props) {
  const rainDrops = useMemo(() => Array.from({ length: 120 }, (_, i) => i), []);
  const snowFlakes = useMemo(() => Array.from({ length: 80 }, (_, i) => i), []);

  return (
    <div
      className="fixed inset-0 -z-10 overflow-hidden transition-opacity duration-1000"
      aria-hidden
    >
      {/* Realistic photo background */}
      <div
        key={scene}
        className="absolute inset-0 bg-cover bg-center animate-fade-in"
        style={{ backgroundImage: `url(${sceneImage[scene]})` }}
      />
      {/* Darkening overlay for legibility */}
      <div className="absolute inset-0 bg-black/35" />

      {/* Animated overlays */}
      {(scene === "rainy" || scene === "thunder") && (
        <div className="rain absolute inset-0">
          {rainDrops.map((i) => (
            <span
              key={i}
              style={{
                left: `${Math.random() * 100}%`,
                animationDelay: `${Math.random() * 1.2}s`,
                animationDuration: `${0.45 + Math.random() * 0.55}s`,
                opacity: 0.4 + Math.random() * 0.5,
              }}
            />
          ))}
        </div>
      )}

      {scene === "thunder" && <div className="lightning absolute inset-0" />}

      {scene === "snow" && (
        <div className="snow absolute inset-0">
          {snowFlakes.map((i) => (
            <span
              key={i}
              style={{
                left: `${Math.random() * 100}%`,
                animationDelay: `${Math.random() * 8}s`,
                animationDuration: `${6 + Math.random() * 8}s`,
                opacity: 0.6 + Math.random() * 0.4,
                fontSize: `${8 + Math.random() * 14}px`,
              }}
            >
              ❄
            </span>
          ))}
        </div>
      )}

      {scene === "mist" && <div className="mist-layer absolute inset-0" />}

      {scene === "sunny" && <div className="sun-glow" />}
    </div>
  );
}

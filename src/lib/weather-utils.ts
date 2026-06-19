import type { CurrentWeather } from "./weather.functions";

export type Unit = "C" | "F";

export const cToF = (c: number) => (c * 9) / 5 + 32;
export const formatTemp = (c: number, unit: Unit) =>
  Math.round(unit === "C" ? c : cToF(c));

export function localTime(unixSec: number, tzOffsetSec: number) {
  return new Date((unixSec + tzOffsetSec) * 1000);
}

export function formatTime(unixSec: number, tzOffsetSec: number) {
  const d = localTime(unixSec, tzOffsetSec);
  let h = d.getUTCHours();
  const m = d.getUTCMinutes().toString().padStart(2, "0");
  const ampm = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12;
  return `${h}:${m} ${ampm}`;
}

export function formatDate(unixSec: number, tzOffsetSec: number) {
  const d = localTime(unixSec, tzOffsetSec);
  return d.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function shortDay(unixSec: number) {
  const d = new Date(unixSec * 1000);
  return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
}

export type Scene = "sunny" | "partly" | "cloudy" | "rainy" | "thunder" | "snow" | "night" | "mist";

export function getScene(c: CurrentWeather): Scene {
  const isNight = c.dt < c.sunrise || c.dt > c.sunset;
  const id = c.icon; // e.g. "01d", "10n"
  const cond = c.condition.toLowerCase();
  if (cond.includes("thunder")) return "thunder";
  if (cond.includes("snow")) return "snow";
  if (cond.includes("rain") || cond.includes("drizzle")) return "rainy";
  if (cond.includes("mist") || cond.includes("fog") || cond.includes("haze") || cond.includes("smoke")) return "mist";
  if (isNight || id.endsWith("n")) return "night";
  // "few clouds" / "scattered clouds" → partly cloudy
  if (cond.includes("few clouds") || cond.includes("scattered") || id.startsWith("02") || id.startsWith("03")) return "partly";
  if (cond.includes("cloud")) return "cloudy";
  return "sunny";
}

export const sceneGradient: Record<Scene, string> = {
  sunny: "linear-gradient(160deg, #2563eb 0%, #38bdf8 45%, #fde68a 100%)",
  partly: "linear-gradient(160deg, #3b82f6 0%, #60a5fa 50%, #e0f2fe 100%)",
  cloudy: "linear-gradient(160deg, #475569 0%, #94a3b8 60%, #cbd5e1 100%)",
  rainy: "linear-gradient(160deg, #0f172a 0%, #1e293b 50%, #334155 100%)",
  thunder: "linear-gradient(160deg, #0b0b1a 0%, #1e1b4b 50%, #312e81 100%)",
  snow: "linear-gradient(160deg, #64748b 0%, #94a3b8 50%, #e2e8f0 100%)",
  night: "linear-gradient(160deg, #0a0a23 0%, #1e1b4b 50%, #4c1d95 100%)",
  mist: "linear-gradient(160deg, #475569 0%, #64748b 50%, #94a3b8 100%)",
};


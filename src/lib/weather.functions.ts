import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const QuerySchema = z.union([
  z.object({ kind: z.literal("city"), city: z.string().min(1) }),
  z.object({ kind: z.literal("coords"), lat: z.number(), lon: z.number() }),
]);

export type WeatherQuery = z.infer<typeof QuerySchema>;

export interface CurrentWeather {
  city: string;
  country: string;
  lat: number;
  lon: number;
  tempC: number;
  feelsLikeC: number;
  minC: number;
  maxC: number;
  condition: string;
  description: string;
  icon: string;
  humidity: number;
  windKmh: number;
  pressure: number;
  visibilityKm: number;
  sunrise: number;
  sunset: number;
  timezone: number;
  dt: number;
}

export interface ForecastDay {
  date: number;
  minC: number;
  maxC: number;
  condition: string;
  description: string;
  icon: string;
  pop: number; // probability of precipitation 0-1
}

export interface WeatherResponse {
  current: CurrentWeather;
  forecast: ForecastDay[];
}

export type WeatherResult =
  | { ok: true; data: WeatherResponse }
  | { ok: false; error: string };

export const getWeather = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => QuerySchema.parse(d))
  .handler(async ({ data }): Promise<WeatherResult> => {
    const key = process.env.OPENWEATHER_API_KEY;
    if (!key) return { ok: false, error: "Weather service is not configured." };

    const params =
      data.kind === "city"
        ? `q=${encodeURIComponent(data.city)}`
        : `lat=${data.lat}&lon=${data.lon}`;

    const base = "https://api.openweathermap.org/data/2.5";
    const [curRes, fcRes] = await Promise.all([
      fetch(`${base}/weather?${params}&units=metric&appid=${key}`),
      fetch(`${base}/forecast?${params}&units=metric&appid=${key}`),
    ]);

    if (curRes.status === 404) return { ok: false, error: "City not found. Try another name." };
    if (!curRes.ok) return { ok: false, error: "Unable to fetch current weather." };
    if (!fcRes.ok) return { ok: false, error: "Unable to fetch forecast." };

    const cur = await curRes.json();
    const fc = await fcRes.json();

    const current: CurrentWeather = {
      city: cur.name,
      country: cur.sys?.country ?? "",
      lat: cur.coord.lat,
      lon: cur.coord.lon,
      tempC: cur.main.temp,
      feelsLikeC: cur.main.feels_like,
      minC: cur.main.temp_min,
      maxC: cur.main.temp_max,
      condition: cur.weather[0]?.main ?? "Clear",
      description: cur.weather[0]?.description ?? "",
      icon: cur.weather[0]?.icon ?? "01d",
      humidity: cur.main.humidity,
      windKmh: Math.round(cur.wind.speed * 3.6),
      pressure: cur.main.pressure,
      visibilityKm: Math.round((cur.visibility ?? 0) / 100) / 10,
      sunrise: cur.sys.sunrise,
      sunset: cur.sys.sunset,
      timezone: cur.timezone,
      dt: cur.dt,
    };

    // Group 3-hour forecast by date (UTC + timezone offset) -> daily min/max & midday condition
    const byDay = new Map<
      string,
      { temps: number[]; items: { dt: number; icon: string; cond: string; desc: string; pop: number }[] }
    >();
    for (const item of fc.list as Array<{
      dt: number;
      main: { temp_min: number; temp_max: number };
      weather: { main: string; description: string; icon: string }[];
      pop?: number;
    }>) {
      const localDate = new Date((item.dt + current.timezone) * 1000).toISOString().slice(0, 10);
      const entry = byDay.get(localDate) ?? { temps: [], items: [] };
      entry.temps.push(item.main.temp_min, item.main.temp_max);
      entry.items.push({
        dt: item.dt,
        icon: item.weather[0]?.icon ?? "01d",
        cond: item.weather[0]?.main ?? "Clear",
        desc: item.weather[0]?.description ?? "",
        pop: item.pop ?? 0,
      });
      byDay.set(localDate, entry);
    }

    const forecast: ForecastDay[] = Array.from(byDay.entries())
      .slice(0, 5)
      .map(([date, v]) => {
        // representative: the entry closest to local noon
        const mid =
          v.items.find((i) => {
            const h = new Date((i.dt + current.timezone) * 1000).getUTCHours();
            return h >= 11 && h <= 14;
          }) ?? v.items[Math.floor(v.items.length / 2)];
        const maxPop = Math.max(...v.items.map((i) => i.pop));
        return {
          date: new Date(date).getTime() / 1000,
          minC: Math.min(...v.temps),
          maxC: Math.max(...v.temps),
          condition: mid.cond,
          description: mid.desc,
          icon: mid.icon,
          pop: maxPop,
        };
      });

    return { ok: true, data: { current, forecast } };
  });

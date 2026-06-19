import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  Cloud,
  CloudSun,
  Droplets,
  Eye,
  Gauge,
  Heart,
  Loader2,
  MapPin,
  Navigation,
  Search,
  Sunrise,
  Sunset,
  Wind,
} from "lucide-react";
import { getWeather, type WeatherQuery, type WeatherResponse } from "@/lib/weather.functions";
import {
  formatDate,
  formatTemp,
  formatTime,
  getScene,
  shortDay,
  type Unit,
} from "@/lib/weather-utils";
import { WeatherBackground } from "@/components/weather/WeatherBackground";
import { WeatherIcon } from "@/components/weather/WeatherIcon";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "SkyCast — Live Weather Forecast" },
      {
        name: "description",
        content:
          "Beautiful live weather dashboard with 5-day forecast, animated weather scenes, and city search.",
      },
      { property: "og:title", content: "SkyCast — Live Weather Forecast" },
      {
        property: "og:description",
        content: "Live weather, animated skies, 5-day forecast for any city.",
      },
    ],
  }),
  component: WeatherPage,
});

const FAV_KEY = "skycast.favorites";
const RECENT_KEY = "skycast.recent";

function WeatherPage() {
  const fetchWeather = useServerFn(getWeather);
  const mutation = useMutation<WeatherResponse, Error, WeatherQuery>({
    mutationFn: async (data) => {
      const res = await fetchWeather({ data });
      if (!res.ok) throw new Error(res.error);
      return res.data;
    },
  });

  const [unit, setUnit] = useState<Unit>("C");
  const [query, setQuery] = useState("");
  const [recent, setRecent] = useState<string[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [geoError, setGeoError] = useState<string | null>(null);
  const askedRef = useRef(false);

  // Load persisted state
  useEffect(() => {
    try {
      setRecent(JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]"));
      setFavorites(JSON.parse(localStorage.getItem(FAV_KEY) ?? "[]"));
    } catch {
      /* noop */
    }
  }, []);

  const searchCity = (city: string) => {
    const c = city.trim();
    if (!c) return;
    mutation.mutate(
      { kind: "city", city: c },
      {
        onSuccess: (res) => {
          const label = `${res.current.city}${res.current.country ? `, ${res.current.country}` : ""}`;
          setRecent((prev) => {
            const next = [label, ...prev.filter((x) => x !== label)].slice(0, 6);
            localStorage.setItem(RECENT_KEY, JSON.stringify(next));
            return next;
          });
        },
      },
    );
  };

  const useMyLocation = () => {
    setGeoError(null);
    if (!("geolocation" in navigator)) {
      setGeoError("Geolocation is not supported by your browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        mutation.mutate({
          kind: "coords",
          lat: pos.coords.latitude,
          lon: pos.coords.longitude,
        });
      },
      (err) => {
        setGeoError(
          err.code === err.PERMISSION_DENIED
            ? "Location permission denied. Search a city instead."
            : "Couldn't get your location.",
        );
      },
      { enableHighAccuracy: false, timeout: 8000 },
    );
  };

  // Ask for location on first load
  useEffect(() => {
    if (askedRef.current) return;
    askedRef.current = true;
    useMyLocation();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto refresh every 10 min
  useEffect(() => {
    if (!mutation.data) return;
    const id = setInterval(() => {
      const c = mutation.data!.current;
      mutation.mutate({ kind: "coords", lat: c.lat, lon: c.lon });
    }, 10 * 60 * 1000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mutation.data?.current.lat, mutation.data?.current.lon]);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    searchCity(query);
  };

  const data = mutation.data;
  const scene = useMemo(() => (data ? getScene(data.current) : "night"), [data]);

  const currentLabel = data
    ? `${data.current.city}${data.current.country ? `, ${data.current.country}` : ""}`
    : "";
  const isFav = currentLabel && favorites.includes(currentLabel);

  const toggleFav = () => {
    if (!currentLabel) return;
    setFavorites((prev) => {
      const next = prev.includes(currentLabel)
        ? prev.filter((x) => x !== currentLabel)
        : [currentLabel, ...prev].slice(0, 8);
      localStorage.setItem(FAV_KEY, JSON.stringify(next));
      return next;
    });
  };

  return (
    <>
      <WeatherBackground scene={scene} />

      <div className="relative min-h-screen text-white">
        {/* Navbar */}
        <header className="sticky top-0 z-30 px-4 py-3 sm:px-6">
          <div className="glass mx-auto flex max-w-7xl flex-col gap-3 rounded-2xl px-4 py-3 sm:flex-row sm:items-center sm:gap-4">
            <div className="flex items-center gap-2 font-semibold tracking-tight">
              <CloudSun className="h-6 w-6 text-yellow-300" />
              <span className="text-lg">SkyCast</span>
            </div>

            <form onSubmit={onSubmit} className="flex flex-1 items-center gap-2">
              <div className="glass-input flex flex-1 items-center gap-2 rounded-full px-4 py-2">
                <Search className="h-4 w-4 text-white/70" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search for a city..."
                  className="flex-1 bg-transparent text-sm text-white placeholder:text-white/60 outline-none"
                  aria-label="Search city"
                />
              </div>
              <button
                type="button"
                onClick={useMyLocation}
                className="glass-input flex items-center gap-2 rounded-full px-3 py-2 text-sm transition hover:bg-white/25"
              >
                <Navigation className="h-4 w-4" />
                <span className="hidden sm:inline">Use My Location</span>
              </button>
            </form>

            <div className="glass-input flex items-center rounded-full p-1 text-sm">
              {(["C", "F"] as Unit[]).map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => setUnit(u)}
                  className={`rounded-full px-3 py-1 transition ${
                    unit === u ? "bg-white text-slate-900" : "text-white/80 hover:bg-white/10"
                  }`}
                >
                  °{u}
                </button>
              ))}
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-7xl px-4 pb-12 sm:px-6">
          {/* Recent / favorites chips */}
          {(recent.length > 0 || favorites.length > 0) && (
            <div className="mt-4 flex flex-wrap gap-2">
              {favorites.map((c) => (
                <button
                  key={`f-${c}`}
                  onClick={() => searchCity(c)}
                  className="glass flex items-center gap-1 rounded-full px-3 py-1 text-xs hover:bg-white/20"
                >
                  <Heart className="h-3 w-3 fill-rose-400 text-rose-400" /> {c}
                </button>
              ))}
              {recent
                .filter((c) => !favorites.includes(c))
                .map((c) => (
                  <button
                    key={`r-${c}`}
                    onClick={() => searchCity(c)}
                    className="glass rounded-full px-3 py-1 text-xs hover:bg-white/20"
                  >
                    {c}
                  </button>
                ))}
            </div>
          )}

          {/* Status messages */}
          {geoError && !data && (
            <div className="glass mt-4 rounded-xl px-4 py-3 text-sm text-amber-200">{geoError}</div>
          )}
          {mutation.isError && (
            <div className="glass mt-4 rounded-xl border-red-400/30 px-4 py-3 text-sm text-red-100">
              {mutation.error.message}
            </div>
          )}

          {mutation.isPending && !data && (
            <div className="mt-20 flex items-center justify-center gap-3 text-white/80">
              <Loader2 className="h-6 w-6 animate-spin" />
              <span>Fetching weather…</span>
            </div>
          )}

          {data && (
            <CurrentAndHighlights
              data={data}
              unit={unit}
              isFav={!!isFav}
              onToggleFav={toggleFav}
              isRefreshing={mutation.isPending}
            />
          )}

          {data && <Forecast data={data} unit={unit} />}
        </main>
      </div>
    </>
  );
}

function CurrentAndHighlights({
  data,
  unit,
  isFav,
  onToggleFav,
  isRefreshing,
}: {
  data: WeatherResponse;
  unit: Unit;
  isFav: boolean;
  onToggleFav: () => void;
  isRefreshing: boolean;
}) {
  const c = data.current;
  return (
    <section className="mt-6 grid gap-5 lg:grid-cols-3">
      {/* Current weather hero */}
      <div className="glass-strong relative col-span-2 overflow-hidden rounded-3xl p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-3xl font-bold sm:text-4xl">
              {c.city}
              {c.country && <span className="text-white/70">, {c.country}</span>}
              <MapPin className="h-5 w-5 text-white/70" />
            </h1>
            <p className="mt-1 text-sm text-white/75">
              {formatDate(c.dt, c.timezone)} · {formatTime(c.dt, c.timezone)}
            </p>
          </div>
          <button
            onClick={onToggleFav}
            className="glass rounded-full p-2 hover:bg-white/20"
            aria-label="Toggle favorite"
          >
            <Heart
              className={`h-5 w-5 ${isFav ? "fill-rose-400 text-rose-400" : "text-white/80"}`}
            />
          </button>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-baseline">
              <span className="text-7xl font-bold tracking-tight sm:text-8xl">
                {formatTemp(c.tempC, unit)}
              </span>
              <span className="ml-1 text-3xl text-white/80">°{unit}</span>
            </div>
            <p className="mt-2 text-2xl font-medium capitalize">{c.description}</p>
            <p className="text-sm text-white/75">
              Feels like {formatTemp(c.feelsLikeC, unit)}°{unit}
            </p>
          </div>
          <WeatherIcon icon={c.icon} alt={c.condition} size={160} />
        </div>

        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-5">
          <Stat icon={<Droplets className="h-5 w-5" />} label="Humidity" value={`${c.humidity}%`} />
          <Stat icon={<Wind className="h-5 w-5" />} label="Wind" value={`${c.windKmh} km/h`} />
          <Stat icon={<Gauge className="h-5 w-5" />} label="Pressure" value={`${c.pressure} hPa`} />
          <Stat icon={<Eye className="h-5 w-5" />} label="Visibility" value={`${c.visibilityKm} km`} />
          <Stat icon={<Cloud className="h-5 w-5" />} label="Condition" value={c.condition} />
        </div>

        {isRefreshing && (
          <div className="absolute right-4 top-4 flex items-center gap-1 text-xs text-white/70">
            <Loader2 className="h-3 w-3 animate-spin" /> updating
          </div>
        )}
      </div>

      {/* Sidebar: sunrise / sunset + highlights */}
      <div className="flex flex-col gap-5">
        <div className="glass-strong rounded-3xl p-5">
          <div className="grid grid-cols-2 gap-4">
            <div className="flex items-center gap-3">
              <Sunrise className="h-8 w-8 text-yellow-300" />
              <div>
                <p className="text-xs text-white/70">Sunrise</p>
                <p className="text-lg font-semibold">{formatTime(c.sunrise, c.timezone)}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Sunset className="h-8 w-8 text-orange-300" />
              <div>
                <p className="text-xs text-white/70">Sunset</p>
                <p className="text-lg font-semibold">{formatTime(c.sunset, c.timezone)}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="glass-strong flex-1 rounded-3xl p-5">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-white/80">
            Today Highlights
          </h2>
          <ul className="space-y-3 text-sm">
            <li className="flex items-center justify-between">
              <span className="text-white/75">Max Temperature</span>
              <span className="font-semibold text-orange-300">
                {formatTemp(c.maxC, unit)}°{unit}
              </span>
            </li>
            <li className="flex items-center justify-between">
              <span className="text-white/75">Min Temperature</span>
              <span className="font-semibold text-sky-300">
                {formatTemp(c.minC, unit)}°{unit}
              </span>
            </li>
            <li className="flex items-center justify-between">
              <span className="text-white/75">Feels Like</span>
              <span className="font-semibold">
                {formatTemp(c.feelsLikeC, unit)}°{unit}
              </span>
            </li>
            <li className="flex items-center justify-between">
              <span className="text-white/75">Coordinates</span>
              <span className="font-mono text-xs text-white/80">
                {c.lat.toFixed(2)}, {c.lon.toFixed(2)}
              </span>
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3">
      <div className="glass flex h-10 w-10 items-center justify-center rounded-xl">{icon}</div>
      <div>
        <p className="text-xs uppercase tracking-wide text-white/70">{label}</p>
        <p className="text-sm font-semibold capitalize">{value}</p>
      </div>
    </div>
  );
}

function Forecast({ data, unit }: { data: WeatherResponse; unit: Unit }) {
  return (
    <section className="mt-6">
      <h2 className="mb-3 text-lg font-semibold">5-Day Forecast</h2>
      <div className="scroll-x grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {data.forecast.map((d) => (
          <div
            key={d.date}
            className="glass-strong rounded-2xl p-4 text-center transition hover:-translate-y-1 hover:bg-white/25"
          >
            <p className="text-sm font-medium">{shortDay(d.date)}</p>
            <div className="my-1 flex justify-center">
              <WeatherIcon icon={d.icon} size={72} alt={d.condition} />
            </div>
            <p className="text-lg font-bold">
              {formatTemp(d.maxC, unit)}°
              <span className="ml-1 text-sm font-normal text-white/70">
                / {formatTemp(d.minC, unit)}°
              </span>
            </p>
            <p className="text-xs capitalize text-white/80">{d.description}</p>
            <p className="mt-1 flex items-center justify-center gap-1 text-xs text-sky-200">
              <Droplets className="h-3 w-3" /> {Math.round(d.pop * 100)}%
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

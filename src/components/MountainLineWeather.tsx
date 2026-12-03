import { useEffect, useState } from 'react';
import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSun,
  Loader2,
  Sun,
} from 'lucide-react';

interface StationNode {
  id: string;
  name: string;
  lat: number;
  lon: number;
}

interface StationWeatherData {
  temperature: number;
  weatherCode: number;
}

const AUTO_REFRESH_INTERVAL_MS = 10 * 60 * 1000; // 每 10 分鐘自動更新一次

const MOUNTAIN_LINE_STATIONS: StationNode[] = [
  { id: 'sanyi', name: '三義', lat: 24.4206, lon: 120.7739 },
  { id: 'shengxing', name: '勝興', lat: 24.3879, lon: 120.7819 },
  { id: 'taian', name: '泰安', lat: 24.3245, lon: 120.7586 },
  { id: 'houli', name: '后里', lat: 24.3094, lon: 120.7327 },
  { id: 'fengyuan', name: '豐原', lat: 24.2542, lon: 120.7231 },
];

function getWeatherMeta(code: number): { label: string; Icon: typeof Sun } {
  if (code === 0) return { label: '晴朗', Icon: Sun };
  if (code === 1 || code === 2) return { label: '晴多雲', Icon: CloudSun };
  if (code === 3) return { label: '陰天', Icon: Cloud };
  if (code === 45 || code === 48) return { label: '山霧', Icon: CloudFog };
  if (code >= 51 && code <= 57) return { label: '細雨', Icon: CloudDrizzle };
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) {
    return { label: '陣雨', Icon: CloudRain };
  }
  if (code >= 95) return { label: '雷雨', Icon: CloudLightning };
  return { label: '多雲', Icon: Cloud };
}

export function MountainLineWeather() {
  const [weatherMap, setWeatherMap] = useState<Record<string, StationWeatherData>>({});
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');

  useEffect(() => {
    let isCancelled = false;

    const fetchWeather = (isInitial: boolean) => {
      if (isInitial) {
        setStatus('loading');
      }

      const lats = MOUNTAIN_LINE_STATIONS.map((s) => s.lat).join(',');
      const lons = MOUNTAIN_LINE_STATIONS.map((s) => s.lon).join(',');
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lons}&current=temperature_2m,weather_code&timezone=Asia%2FTaipei`;

      fetch(url)
        .then((res) => {
          if (!res.ok) throw new Error('Weather API failed');
          return res.json();
        })
        .then((data) => {
          if (isCancelled) return;
          const list = Array.isArray(data) ? data : [data];
          const nextMap: Record<string, StationWeatherData> = {};

          MOUNTAIN_LINE_STATIONS.forEach((station, idx) => {
            const item = list[idx]?.current;
            if (item && typeof item.temperature_2m === 'number') {
              nextMap[station.id] = {
                temperature: Math.round(item.temperature_2m),
                weatherCode: Number(item.weather_code ?? 3),
              };
            }
          });

          setWeatherMap(nextMap);
          setStatus('ready');
        })
        .catch(() => {
          if (!isCancelled && isInitial) {
            setStatus('error');
          }
        });
    };

    fetchWeather(true);
    const intervalId = window.setInterval(() => {
      fetchWeather(false);
    }, AUTO_REFRESH_INTERVAL_MS);

    return () => {
      isCancelled = true;
      window.clearInterval(intervalId);
    };
  }, []);

  if (status === 'error') {
    return null;
  }

  return (
    <section
      aria-label="舊山線沿線五站即時天氣"
      className="grid grid-cols-5 gap-1.5 sm:gap-2"
    >
      {MOUNTAIN_LINE_STATIONS.map((station) => {
        const info = weatherMap[station.id];
        const meta = info ? getWeatherMeta(info.weatherCode) : null;
        const WeatherIcon = meta?.Icon || Cloud;

        return (
          <div
            key={station.id}
            className="px-1.5 py-2.5 sm:px-2 sm:py-3 border border-[#F05E1C]/65 bg-transparent text-center flex flex-col items-center justify-center gap-1.5"
          >
            <span className="text-xs sm:text-sm tracking-[0.1em] text-[#0C0C0C]">
              {station.name}
            </span>

            {status === 'loading' && !info ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0C0C0C]/45 my-1.5" aria-hidden="true" />
            ) : info && meta ? (
              <>
                <WeatherIcon
                  className="w-4 h-4 text-[#FFBA84]"
                  aria-hidden="true"
                />
                <span className="text-[11px] text-[#0C0C0C]/70 leading-none">
                  {meta.label}
                </span>
                <span className="text-sm sm:text-base tabular-nums text-[#0C0C0C] leading-tight">
                  {info.temperature}°
                </span>
              </>
            ) : (
              <span className="text-xs text-[#0C0C0C]/40">—</span>
            )}
          </div>
        );
      })}
    </section>
  );
}
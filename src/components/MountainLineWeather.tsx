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
import { LanguageCode, useLanguage } from '../utils/i18n';

interface StationWeatherData {
  temperature: number;
  weatherCode: number;
}

const MOUNTAIN_LINE_STATIONS = [
  { id: 'sanyi', zh: '三義', en: 'Sanyi', ja: '三義', lat: 24.4206, lon: 120.7739 },
  { id: 'shengxing', zh: '勝興', en: 'Shengxing', ja: '勝興', lat: 24.3879, lon: 120.7819 },
  { id: 'taian', zh: '泰安', en: 'Tai’an', ja: '泰安', lat: 24.3245, lon: 120.7586 },
  { id: 'houli', zh: '后里', en: 'Houli', ja: '后里', lat: 24.3094, lon: 120.7327 },
  { id: 'fengyuan', zh: '豐原', en: 'Fengyuan', ja: '豊原', lat: 24.2542, lon: 120.7231 },
] as const;

const WEATHER_LABELS: Record<
  LanguageCode,
  {
    ariaLabel: string;
    clear: string;
    partlyCloudy: string;
    overcast: string;
    fog: string;
    drizzle: string;
    rain: string;
    thunder: string;
    cloudy: string;
  }
> = {
  zh: {
    ariaLabel: '舊山線沿線五站即時天氣',
    clear: '晴朗',
    partlyCloudy: '晴多雲',
    overcast: '陰天',
    fog: '山霧',
    drizzle: '細雨',
    rain: '陣雨',
    thunder: '雷雨',
    cloudy: '多雲',
  },
  en: {
    ariaLabel: 'Live weather across five Old Mountain Line stations',
    clear: 'Clear',
    partlyCloudy: 'Partly Cloudy',
    overcast: 'Overcast',
    fog: 'Mountain Fog',
    drizzle: 'Drizzle',
    rain: 'Showers',
    thunder: 'Thunderstorm',
    cloudy: 'Cloudy',
  },
  ja: {
    ariaLabel: '旧山線沿線5駅の現在の天気',
    clear: '快晴',
    partlyCloudy: '晴れ時々曇り',
    overcast: '曇り',
    fog: '山霧',
    drizzle: '小雨',
    rain: 'にわか雨',
    thunder: '雷雨',
    cloudy: '曇り',
  },
};

function getWeatherMeta(
  code: number,
  lang: LanguageCode
): { label: string; Icon: typeof Sun } {
  const labels = WEATHER_LABELS[lang];
  if (code === 0) return { label: labels.clear, Icon: Sun };
  if (code === 1 || code === 2) return { label: labels.partlyCloudy, Icon: CloudSun };
  if (code === 3) return { label: labels.overcast, Icon: Cloud };
  if (code === 45 || code === 48) return { label: labels.fog, Icon: CloudFog };
  if (code >= 51 && code <= 57) return { label: labels.drizzle, Icon: CloudDrizzle };
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) {
    return { label: labels.rain, Icon: CloudRain };
  }
  if (code >= 95) return { label: labels.thunder, Icon: CloudLightning };
  return { label: labels.cloudy, Icon: Cloud };
}

export function MountainLineWeather() {
  const [lang] = useLanguage();
  const [weatherMap, setWeatherMap] = useState<Record<string, StationWeatherData>>({});
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');

  useEffect(() => {
    let isCancelled = false;

    const fetchWeather = (isInitial: boolean) => {
      if (isInitial) setStatus('loading');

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
          if (!isCancelled && isInitial) setStatus('error');
        });
    };

    fetchWeather(true);
    const intervalId = window.setInterval(() => fetchWeather(false), 600_000);

    return () => {
      isCancelled = true;
      window.clearInterval(intervalId);
    };
  }, []);

  if (status === 'error') return null;

  return (
    <section
      aria-label={WEATHER_LABELS[lang].ariaLabel}
      className="grid grid-cols-5 gap-1.5 sm:gap-2"
    >
      {MOUNTAIN_LINE_STATIONS.map((station) => {
        const info = weatherMap[station.id];
        const meta = info ? getWeatherMeta(info.weatherCode, lang) : null;
        const WeatherIcon = meta?.Icon || Cloud;

        return (
          <div
            key={station.id}
            className="px-1.5 py-2.5 sm:px-2 sm:py-3 border border-[#F05E1C]/65 bg-transparent text-center flex flex-col items-center justify-center gap-1.5"
          >
            <span className="text-xs sm:text-sm tracking-[0.08em] text-[#0C0C0C]">
              {station[lang]}
            </span>

            {status === 'loading' && !info ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0C0C0C]/45 my-1.5" aria-hidden="true" />
            ) : info && meta ? (
              <>
                <WeatherIcon className="w-4 h-4 text-[#FFBA84]" aria-hidden="true" />
                <span className="text-[11px] text-[#0C0C0C]/70 leading-tight">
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
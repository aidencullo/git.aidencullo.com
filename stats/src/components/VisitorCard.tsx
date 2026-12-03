import { useEffect, useState } from 'react';

interface VisitorInfo {
  place: string;
  weather: string;
}

function weatherWord(code: number): string {
  if (code === 0 || code === 1) return 'Clear';
  if (code === 2 || code === 3) return 'Cloudy';
  if (code === 45 || code === 48) return 'Foggy';
  if (code === 51 || code === 53 || code === 55 || code === 56 || code === 57)
    return 'Drizzly';
  if (code === 61 || code === 63 || code === 65 || code === 66 || code === 67)
    return 'Rainy';
  if (code === 71 || code === 73 || code === 75 || code === 77) return 'Snowy';
  if (code === 80 || code === 81 || code === 82) return 'Rainy';
  if (code === 85 || code === 86) return 'Snowy';
  if (code === 95 || code === 96 || code === 99) return 'Stormy';
  return 'Cloudy';
}

async function fetchVisitor(): Promise<VisitorInfo | null> {
  let lat: number | null = null;
  let lon: number | null = null;
  let place: string | null = null;

  try {
    const res = await fetch('https://ipapi.co/json/');
    if (res.ok) {
      const d = await res.json();
      if (d.city && d.country_name) place = `${d.city}, ${d.country_name}`;
      if (typeof d.latitude === 'number' && typeof d.longitude === 'number') {
        lat = d.latitude;
        lon = d.longitude;
      }
    }
  } catch {
    // fall through to the backup lookup
  }

  if (!place) {
    try {
      const res = await fetch(
        'https://ip-api.com/json/?fields=status,city,country,lat,lon',
      );
      if (res.ok) {
        const d = await res.json();
        if (d.status === 'ok') {
          if (d.city && d.country) place = `${d.city}, ${d.country}`;
          if (typeof d.lat === 'number' && typeof d.lon === 'number') {
            lat = d.lat;
            lon = d.lon;
          }
        }
      }
    } catch {
      // no location available
    }
  }

  let weather = '—';
  if (lat !== null && lon !== null) {
    try {
      const res = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code&temperature_unit=fahrenheit&timezone=auto`,
      );
      if (res.ok) {
        const d = await res.json();
        const temp = d?.current?.temperature_2m;
        const code = d?.current?.weather_code;
        if (typeof code === 'number') {
          weather =
            typeof temp === 'number'
              ? `${weatherWord(code)} · ${Math.round(temp)}°F`
              : weatherWord(code);
        }
      }
    } catch {
      // keep the placeholder
    }
  }

  if (!place && weather === '—') return null;
  return { place: place ?? 'Somewhere on Earth', weather };
}

export default function VisitorCard() {
  const [now, setNow] = useState(() => new Date());
  const [info, setInfo] = useState<VisitorInfo | null>(null);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchVisitor().then((v) => {
      if (!cancelled && v) setInfo(v);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const time = now.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
  });

  return (
    <aside className="visitor-card" aria-label="About your visit">
      <h3>Visitor</h3>
      <p className="visitor-line">
        <strong>{info?.place ?? 'Finding you…'}</strong>
      </p>
      <p className="visitor-line">{time}</p>
      <p className="visitor-line">{info?.weather ?? 'Checking the sky…'}</p>
    </aside>
  );
}

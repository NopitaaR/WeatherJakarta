export const WEATHER_API_URL =
  'https://api.open-meteo.com/v1/forecast?latitude=-6.2&longitude=106.8&hourly=temperature_2m';

export interface HourlyForecast {
  time: string; // nilai asli dari API (ISO8601, zona GMT)
  temperature: number; // °C
}

interface OpenMeteoResponse {
  timezone: string;
  hourly_units: { time: string; temperature_2m: string };
  hourly: { time: string[]; temperature_2m: (number | null)[] };
}

export async function fetchHourlyForecast(): Promise<HourlyForecast[]> {
  const res = await fetch(WEATHER_API_URL);
  if (!res.ok) {
    throw new Error(`Gagal memuat data (HTTP ${res.status})`);
  }
  const data = (await res.json()) as OpenMeteoResponse;
  const { time, temperature_2m } = data.hourly;

  return time
    .map((t, i) => ({ time: t, temperature: temperature_2m[i] }))
    .filter((row): row is HourlyForecast => row.temperature !== null);
}

/** API mengembalikan waktu GMT tanpa sufiks zona, jadi ditandai sebagai UTC lalu ditampilkan dalam WIB. */
export function toDate(apiTime: string): Date {
  return new Date(`${apiTime}:00Z`);
}

const TZ = 'Asia/Jakarta';

export function formatDay(date: Date): string {
  return date.toLocaleDateString('id-ID', {
    timeZone: TZ,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function formatHour(date: Date): string {
  return date.toLocaleTimeString('id-ID', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: false }) + ' WIB';
}

export interface DayGroup {
  day: string;
  min: number;
  max: number;
  hours: { time: string; hour: string; temperature: number }[];
}

export function groupByDay(rows: HourlyForecast[]): DayGroup[] {
  const groups: DayGroup[] = [];
  for (const row of rows) {
    const date = toDate(row.time);
    const day = formatDay(date);
    let group = groups[groups.length - 1];
    if (!group || group.day !== day) {
      group = { day, min: row.temperature, max: row.temperature, hours: [] };
      groups.push(group);
    }
    group.min = Math.min(group.min, row.temperature);
    group.max = Math.max(group.max, row.temperature);
    group.hours.push({ time: row.time, hour: formatHour(date), temperature: row.temperature });
  }
  return groups;
}

/** Kategori warna sederhana untuk suhu tropis. */
export function tempColor(t: number): 'primary' | 'success' | 'warning' | 'danger' {
  if (t < 24) return 'primary';
  if (t < 28) return 'success';
  if (t < 32) return 'warning';
  return 'danger';
}

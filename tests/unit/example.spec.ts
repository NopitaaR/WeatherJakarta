import { flushPromises, mount } from '@vue/test-utils';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { groupByDay } from '@/services/weather';
import HomePage from '@/views/HomePage.vue';

const sample = {
  timezone: 'GMT',
  hourly_units: { time: 'iso8601', temperature_2m: '°C' },
  hourly: {
    time: ['2026-11-20T00:00', '2026-11-20T01:00', '2026-11-20T17:00'],
    temperature_2m: [25.4, 27.1, 24.8],
  },
};

afterEach(() => vi.unstubAllGlobals());

describe('weather service', () => {
  test('groups GMT times into WIB days', () => {
    const groups = groupByDay(
      sample.hourly.time.map((time, i) => ({ time, temperature: sample.hourly.temperature_2m[i] })),
    );
    // 17:00 GMT = 00:00 WIB the next day
    expect(groups).toHaveLength(2);
    expect(groups[0].hours[0].hour).toBe('07.00 WIB');
    expect(groups[0].max).toBe(27.1);
    expect(groups[1].hours[0].hour).toBe('00.00 WIB');
  });
});

describe('HomePage.vue', () => {
  test('renders hourly temperatures from the API', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => sample }));
    const wrapper = mount(HomePage);
    await flushPromises();
    expect(wrapper.text()).toContain('25.4 °C');
    expect(wrapper.text()).toContain('2026-11-20T01:00');
  });

  test('shows an error message when the request fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 500 }));
    const wrapper = mount(HomePage);
    await flushPromises();
    expect(wrapper.text()).toContain('HTTP 500');
  });
});

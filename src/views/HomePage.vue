<template>
  <ion-page>
    <ion-header :translucent="true">
      <ion-toolbar color="primary">
        <ion-title>Cuaca Jakarta</ion-title>
        <ion-buttons slot="end">
          <ion-button aria-label="Muat ulang" :disabled="loading" @click="load()">
            <ion-icon slot="icon-only" :icon="refreshOutline" />
          </ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content :fullscreen="true">
      <ion-refresher slot="fixed" @ion-refresh="onRefresh">
        <ion-refresher-content />
      </ion-refresher>

      <div v-if="loading && groups.length === 0" class="state">
        <ion-spinner name="crescent" />
        <p>Memuat prakiraan cuaca…</p>
      </div>

      <div v-else-if="error" class="state" id="error">
        <ion-icon :icon="cloudOfflineOutline" class="state-icon" />
        <p>{{ error }}</p>
        <ion-button @click="load()">Coba lagi</ion-button>
      </div>

      <template v-else>
        <ion-card v-if="current" class="summary">
          <ion-card-header>
            <ion-card-subtitle>Jakarta · {{ current.hour }}</ion-card-subtitle>
            <ion-card-title class="summary-temp">{{ current.temperature.toFixed(1) }}°C</ion-card-title>
          </ion-card-header>
          <ion-card-content>
            Prakiraan suhu per jam untuk {{ groups.length }} hari ({{ totalHours }} data). Waktu ditampilkan dalam WIB
            (GMT+7).
          </ion-card-content>
        </ion-card>

        <ion-list id="forecast">
          <ion-item-group v-for="group in groups" :key="group.day">
            <ion-item-divider sticky color="light">
              <ion-label>{{ group.day }}</ion-label>
              <ion-note slot="end" class="range"> {{ group.min.toFixed(1) }}° – {{ group.max.toFixed(1) }}° </ion-note>
            </ion-item-divider>

            <ion-item v-for="h in group.hours" :key="h.time" lines="inset">
              <ion-icon slot="start" :icon="timeOutline" color="medium" />
              <ion-label>
                <h3 class="hour">{{ h.hour }}</h3>
                <p class="raw">{{ h.time }} GMT</p>
              </ion-label>
              <ion-badge slot="end" :color="tempColor(h.temperature)" class="temp">
                {{ h.temperature.toFixed(1) }} °C
              </ion-badge>
            </ion-item>
          </ion-item-group>
        </ion-list>

        <p class="source">Sumber data: Open-Meteo API</p>
      </template>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import {
  IonBadge,
  IonButton,
  IonButtons,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardSubtitle,
  IonCardTitle,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonItemDivider,
  IonItemGroup,
  IonLabel,
  IonList,
  IonNote,
  IonPage,
  IonRefresher,
  IonRefresherContent,
  IonSpinner,
  IonTitle,
  IonToolbar,
} from '@ionic/vue';
import type { RefresherCustomEvent } from '@ionic/vue';
import { cloudOfflineOutline, refreshOutline, timeOutline } from 'ionicons/icons';
import { computed, onMounted, ref } from 'vue';

import type { HourlyForecast } from '@/services/weather';
import { fetchHourlyForecast, formatHour, groupByDay, tempColor, toDate } from '@/services/weather';

const rows = ref<HourlyForecast[]>([]);
const loading = ref(false);
const error = ref<string | null>(null);

const groups = computed(() => groupByDay(rows.value));
const totalHours = computed(() => rows.value.length);

/** Data jam terdekat dengan waktu sekarang. */
const current = computed(() => {
  if (rows.value.length === 0) return null;
  const now = Date.now();
  const row = rows.value.reduce((best, r) =>
    Math.abs(toDate(r.time).getTime() - now) < Math.abs(toDate(best.time).getTime() - now) ? r : best,
  );
  return { hour: formatHour(toDate(row.time)), temperature: row.temperature };
});

async function load() {
  loading.value = true;
  error.value = null;
  try {
    rows.value = await fetchHourlyForecast();
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Terjadi kesalahan saat memuat data.';
  } finally {
    loading.value = false;
  }
}

async function onRefresh(ev: RefresherCustomEvent) {
  await load();
  ev.target.complete();
}

onMounted(load);
</script>

<style scoped>
.state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  height: 100%;
  padding: 24px;
  text-align: center;
  color: var(--ion-color-medium);
}

.state-icon {
  font-size: 48px;
}

.summary-temp {
  font-size: 2.5rem;
  font-weight: 700;
}

.range {
  font-size: 0.85rem;
  font-weight: 600;
}

.hour {
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.raw {
  font-size: 0.75rem;
}

.temp {
  min-width: 72px;
  padding: 6px 8px;
  font-size: 0.95rem;
  font-variant-numeric: tabular-nums;
}

.source {
  text-align: center;
  font-size: 0.8rem;
  color: var(--ion-color-medium);
  padding-bottom: 24px;
}
</style>

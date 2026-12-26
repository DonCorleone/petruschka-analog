import { inject, Injectable, computed } from '@angular/core';
import { resource } from '@angular/core';
import { GigDataService } from './gig-data.service';
import { mongoSnapshot } from './mongo-snapshot';
import {
  type Gig,
  type Album,
  type MerchItem,
  type Update,
  type PastEvent,
  type Location,
  type MuluSeat,
} from '../../../shared/types';

/**
 * Public MULU seat availability feed (CORS: access-control-allow-origin: *).
 * Fetched directly from the browser - no backend needed on GitHub Pages.
 */
const MULU_SEATS_URL =
  'https://mulu.visitate.net/service/web/infofeed/public/tourAvasShort?guided_tour_id=34';
const MULU_CACHE_TTL = 5 * 60 * 1000; // 5 minutes
const MULU_STORAGE_KEY = 'mulu_seats_data';
const MULU_STORAGE_TIMESTAMP_KEY = 'mulu_seats_timestamp';

/**
 * Central data service.
 *
 * MongoDB-backed content (gigs, templates, albums, merch, updates, past
 * events, locations) is baked into the static build via
 * src/generated/mongo-snapshot.json (`npm run data` before build).
 * MULU seat availability is fetched live from the browser.
 * Team/press/sponsors/pages come from Sveltia CMS markdown (see components).
 */
@Injectable({
  providedIn: 'root'
})
export class BandDataService {
  private gigDataService = inject(GigDataService);

  // Using Resource API for signal-based access in components
  gigsResource = resource({
    loader: async () => mongoSnapshot.gigs,
  });

  // Raw gig templates for client-side detail extraction in dialogs
  gigTemplatesResource = resource({
    loader: async () => {
      this.gigDataService.setGigTemplates(mongoSnapshot.gigTemplates);
      return mongoSnapshot.gigTemplates;
    }
  });

  albumsResource = resource({
    loader: async () => mongoSnapshot.albums,
  });

  merchResource = resource({
    loader: async () => mongoSnapshot.merch,
  });

  updatesResource = resource({
    loader: async () => mongoSnapshot.updates,
  });

  pastEventsResource = resource({
    loader: async () => mongoSnapshot.pastEvents,
  });

  locationsResource = resource({
    loader: async (): Promise<Location[]> => mongoSnapshot.locations,
  });

  // Live MULU seat availability, fetched directly in the browser
  // (skipped during SSR/prerender, cached in sessionStorage for 5 min)
  muluSeatsResource = resource({
    loader: async () => {
      if (typeof window === 'undefined') {
        return [];
      }

      try {
        const cachedData = sessionStorage.getItem(MULU_STORAGE_KEY);
        const cachedTimestamp = sessionStorage.getItem(MULU_STORAGE_TIMESTAMP_KEY);

        if (cachedData && cachedTimestamp && Date.now() - Number(cachedTimestamp) < MULU_CACHE_TTL) {
          return JSON.parse(cachedData) as MuluSeat[];
        }

        const response = await fetch(MULU_SEATS_URL);
        if (!response.ok) {
          throw new Error(`MULU API returned status ${response.status}`);
        }
        const data = (await response.json()) as MuluSeat[];

        sessionStorage.setItem(MULU_STORAGE_KEY, JSON.stringify(data));
        sessionStorage.setItem(MULU_STORAGE_TIMESTAMP_KEY, String(Date.now()));

        return data;
      } catch (error) {
        console.error('Failed to fetch MULU seats:', error);
        return [];
      }
    }
  });

  // Computed signal that merges upcoming gigs with MULU seat availability.
  // Past events are filtered client-side too, so a daily build never shows
  // events that ended between build and page view.
  gigsWithSeats = computed(() => {
    const now = Date.now();
    const gigs = (this.gigsResource.value() || []).filter(
      g => !g.startTimestamp || g.startTimestamp > now
    );
    const muluData = this.muluSeatsResource.value() || [];

    if (muluData.length === 0) {
      return gigs;
    }

    return this.mergeGigsWithMuluData(gigs, muluData);
  });

  /**
   * Merges gigs with MULU seat availability data
   * Matching logic: truncate gig.startTimestamp by last 3 digits and compare with mulu.from
   */
  private mergeGigsWithMuluData(gigs: Gig[], muluData: MuluSeat[]): Gig[] {
    const muluMap = new Map<number, number>();
    muluData.forEach(seat => {
      muluMap.set(seat.from, seat.av_part);
    });

    return gigs.map(gig => {
      if (gig.startTimestamp) {
        const timestampInSeconds = Math.floor(gig.startTimestamp / 1000);
        const availableSeats = muluMap.get(timestampInSeconds);

        if (availableSeats !== undefined) {
          return { ...gig, availableSeats };
        }
      }
      return gig;
    });
  }
}

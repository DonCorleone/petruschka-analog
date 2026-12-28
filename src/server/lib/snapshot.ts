/**
 * Builds the complete MongoDB data snapshot used at build time for the
 * static GitHub Pages deployment. The frontend imports the generated
 * src/generated/mongo-snapshot.json - no runtime API needed.
 */
import { getMongoData } from './simple-mongo';
import {
  extractGigsFromView,
  extractUpdatesFromView,
  extractCDAlbumsFromView,
  extractTourneeMerchFromView,
  extractPastEventsFromView,
  extractLocations,
} from './extractors';
import type { Gig, Album, MerchItem, Update, PastEvent, Location } from '../../shared/types';

export interface MongoSnapshot {
  generatedAt: string | null;
  gigs: Gig[];
  gigTemplates: any[];
  albums: Album[];
  merch: MerchItem[];
  updates: Update[];
  pastEvents: PastEvent[];
  locations: Location[];
}

export async function buildMongoSnapshot(): Promise<MongoSnapshot> {
  if (!process.env['MONGODB_CONNECTION_STRING']) {
    throw new Error('MONGODB_CONNECTION_STRING is not set - cannot build data snapshot');
  }

  // All gig templates (raw docs) - used client-side for gig detail extraction
  const gigTemplates = (await getMongoData(
    { googleAnalyticsTracker: { $regex: 'CD|Tournee|Premiere', $options: 'i' } },
    'eventDb',
    'Gigs'
  )) || [];

  // All docs for gig list (upcoming events are filtered in the extractor)
  const allGigs = (await getMongoData({}, 'eventDb', 'Gigs')) || [];

  // Updates / past events share the premiereDate query
  const premiereDocs = (await getMongoData(
    { premiereDate: { $exists: true } },
    'eventDb',
    'Gigs'
  )) || [];

  const tourneeDocs = (await getMongoData(
    { googleAnalyticsTracker: { $regex: 'Tournee', $options: 'i' } },
    'eventDb',
    'Gigs'
  )) || [];

  const cdDocs = (await getMongoData(
    { googleAnalyticsTracker: { $regex: 'cd|link', $options: 'i' } },
    'eventDb',
    'Gigs'
  )) || [];

  const pastEventDocs = (await getMongoData(
    {
      premiereDate: { $exists: true },
      googleAnalyticsTracker: { $regex: 'CD|Tournee|Premiere', $options: 'i' },
    },
    'eventDb',
    'Gigs'
  )) || [];

  const locationDocs = (await getMongoData({}, 'staticDb', 'locations')) || [];

  if (!allGigs || allGigs.length === 0) {
    throw new Error('MongoDB returned no gig data - aborting build instead of publishing empty data');
  }

  const snapshot: MongoSnapshot = {
    generatedAt: new Date().toISOString(),
    gigs: extractGigsFromView(allGigs),
    gigTemplates: gigTemplates,
    albums: extractCDAlbumsFromView(cdDocs),
    merch: extractTourneeMerchFromView(tourneeDocs),
    updates: extractUpdatesFromView(premiereDocs),
    pastEvents: extractPastEventsFromView(pastEventDocs),
    locations: extractLocations(locationDocs),
  };

  console.log('✅ Snapshot built:', {
    gigs: snapshot.gigs.length,
    gigTemplates: snapshot.gigTemplates.length,
    albums: snapshot.albums.length,
    merch: snapshot.merch.length,
    updates: snapshot.updates.length,
    pastEvents: snapshot.pastEvents.length,
    locations: snapshot.locations.length,
  });

  return snapshot;
}

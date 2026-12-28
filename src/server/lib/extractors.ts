/**
 * Pure extraction functions that transform raw MongoDB Gigs view documents
 * into the typed DTOs used by the frontend.
 *
 * Shared between:
 *  - scripts/export-mongo-data.ts (build-time snapshot for GitHub Pages)
 *
 * Image URLs: relative paths are resolved against the public site origin,
 * no more Netlify/Render image proxy.
 */
import type { Gig, Album, MerchItem, Update, PastEvent, Location } from '../../shared/types';

export const SITE_ORIGIN = 'https://www.petruschka.ch';

/** Resolve a possibly relative image path to an absolute URL on the public site. */
export function resolveImageUrl(path: string | undefined | null, width?: number): string {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  const clean = path.startsWith('/') ? path : `/${path}`;
  return `${SITE_ORIGIN}${clean}`;
}

function parseDate(value: any): Date | null {
  if (!value) return null;
  if (value instanceof Date) return value;
  if (value.$date) return new Date(value.$date);
  if (typeof value === 'string' || typeof value === 'number') return new Date(value);
  return null;
}

function hashId(id: unknown): number {
  if (typeof id === 'number') return id;
  if (typeof id === 'string') {
    const hash = id.split('').reduce((h: number, char: string) => {
      return char.charCodeAt(0) + (h << 6) + (h << 16) - h;
    }, 0);
    return Math.abs(hash);
  }
  return Math.floor(Math.random() * 1000000);
}

// ---------------------------------------------------------------------------
// Gigs (upcoming events) - used by /api and the snapshot
// ---------------------------------------------------------------------------
export function extractGigsFromView(gigsViewData: any[]): Gig[] {
  const gigsWithDates: Array<Gig & { eventDate: Date }> = [];

  gigsViewData.forEach((doc: any) => {
    if (!doc.eventDates || doc.eventDates.length === 0) return;

    doc.eventDates.forEach((eventDate: any) => {
      const parsedDate = parseDate(eventDate.start);
      if (!parsedDate || isNaN(parsedDate.getTime())) return;

      const now = new Date();
      if (parsedDate <= now) return; // only upcoming events

      let ticketUrl = eventDate.ticketUrl || doc.url || '#';
      if (ticketUrl && !ticketUrl.startsWith('http')) {
        ticketUrl = 'https://' + ticketUrl;
      }

      const dayOfWeek = parsedDate.toLocaleDateString('de-DE', { weekday: 'long' });
      const day = parsedDate.getDate();
      const month = parsedDate.toLocaleDateString('de-DE', { month: 'short' }).toUpperCase();
      const year = parsedDate.getFullYear();
      const time = parsedDate.toLocaleTimeString('de-DE', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
        timeZone: 'Europe/Zurich'
      });

      let description = '';
      if (doc.ticketDetails && doc.ticketDetails.length > 0) {
        const prices = doc.ticketDetails
          .filter((ticket: any) => ticket.price && ticket.currency)
          .map((ticket: any) => `${ticket.name}: ${ticket.currency} ${ticket.price}`);
        if (prices.length > 0) {
          description = `Tickets: ${prices.join(', ')}`;
        }
      }
      if (!description) {
        description = doc.shortDescription || 'Ein musikalisches Märchen vom Figurentheater PETRUSCHKA';
      }

      const hash = hashId(doc._id);
      const timeComponent = Math.floor(parsedDate.getTime() / 1000) % 10000;
      const eventId = typeof doc._id === 'number' ? doc._id : (hash % 100000) + timeComponent;

      const eventDateString = parsedDate.toLocaleDateString('de-DE', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      }) + ', ' + time + ' Uhr';

      gigsWithDates.push({
        id: eventId,
        date: { day, month, year },
        title: doc.name,
        venue: doc.location || 'Venue TBA',
        location: doc.location || 'Location TBA',
        time: time,
        dayOfWeek: dayOfWeek,
        description: description,
        ticketUrl: ticketUrl,
        eventDate: parsedDate,
        eventDateString: eventDateString,
        startTimestamp: parsedDate.getTime(),
        shortDescription: doc.shortDescription || '',
        flyerImagePath: resolveImageUrl(doc.flyerImagePath)
      });
    });
  });

  const sortedGigs = gigsWithDates.sort((a, b) => a.eventDate.getTime() - b.eventDate.getTime());
  return sortedGigs.map(({ eventDate, ...gig }) => gig);
}

// ---------------------------------------------------------------------------
// Updates (promo banner) - upcoming premieres/running shows
// ---------------------------------------------------------------------------
export function extractUpdatesFromView(gigsViewData: any[]): Update[] {
  const updatesWithDates: Array<Update & { sortDate: Date }> = [];

  gigsViewData.forEach((doc: any) => {
    if (!doc.premiereDate || !doc.eventDates || doc.eventDates.length === 0) return;

    const premiereDate = parseDate(doc.premiereDate);
    if (!premiereDate) return;

    const now = new Date();
    const upcomingDates = doc.eventDates
      .map((ed: any) => parseDate(ed.start))
      .filter((d: Date | null): d is Date => !!d && d > now);

    if (upcomingDates.length === 0) return;

    const mediaThumb = resolveImageUrl(doc.flyerImagePath) || resolveImageUrl(doc.bannerImagePath);

    const isFuture = premiereDate > now;
    const isCurrentlyRunning = !isFuture;

    const isPremiere = doc.googleAnalyticsTracker?.toLowerCase() === 'premiere';
    const title = isPremiere ? `Premiere: "${doc.name}"` : `"${doc.name}"`;
    const description = doc.shortDescription || 'Ein musikalisches Märchen vom Figurentheater PETRUSCHKA';

    const numericId = hashId(doc._id) % 1000000;

    const nextUpcoming = upcomingDates.sort((a: Date, b: Date) => a.getTime() - b.getTime())[0];

    // Same event id logic as extractGigsFromView so the client can match
    // this update to the corresponding gig for the detail dialog
    let gigId: number | undefined;
    if (typeof doc._id === 'number') {
      gigId = doc._id;
    } else if (typeof doc._id === 'string') {
      const timeComponent = Math.floor(nextUpcoming.getTime() / 1000) % 10000;
      gigId = (hashId(doc._id) % 100000) + timeComponent;
    }

    updatesWithDates.push({
      id: numericId,
      gigId: gigId,
      title: title,
      description: description,
      ctaText: 'Mehr erfahren',
      ctaUrl: '#gigs',
      mediaType: 'image',
      mediaThumb: mediaThumb,
      isCountdown: isFuture,
      countdownDate: isFuture ? premiereDate : undefined,
      isCurrentlyRunning: isCurrentlyRunning,
      sortDate: nextUpcoming
    });
  });

  return updatesWithDates
    .sort((a, b) => a.sortDate.getTime() - b.sortDate.getTime())
    .slice(0, 3)
    .map(({ sortDate, ...update }) => update);
}

// ---------------------------------------------------------------------------
// Albums (CDs / Hörspiele)
// ---------------------------------------------------------------------------
export function extractCDAlbumsFromView(gigsViewData: any[]): Album[] {
  const albums: Album[] = [];

  gigsViewData.forEach((doc: any, docIndex: number) => {
    const albumId = typeof doc._id === 'number' ? doc._id : hashId(doc._id) % 1000000 || docIndex + 1000;

    const cdTicket = doc.ticketDetails?.find((ticket: any) =>
      ticket.name && ticket.name.toLowerCase().includes('cd')
    );

    if (cdTicket) {
      const imageUrl = resolveImageUrl(cdTicket.imageUrl || doc.flyerImagePath || doc.bannerImagePath || doc.imageUrl);
      albums.push({
        id: albumId,
        title: doc.name,
        coverImage: imageUrl,
        status: 'cd' as const,
        price: cdTicket.price || 22,
        purchaseUrl: doc.url || '#',
      });
    }

    const linkTicket = doc.ticketDetails?.find((ticket: any) =>
      ticket?.name.toLowerCase().includes('link')
    );
    if (linkTicket) {
      const imageUrl = resolveImageUrl(linkTicket.imageUrl || doc.flyerImagePath || doc.bannerImagePath || doc.imageUrl);
      albums.push({
        id: albumId,
        title: doc.name,
        coverImage: imageUrl,
        status: 'link' as const,
        price: linkTicket.price || 15,
        purchaseUrl: doc.url || '#',
      });
    }
  });

  return albums.sort((a, b) => b.id - a.id);
}

// ---------------------------------------------------------------------------
// Merch (Wandertheater Stücke)
// ---------------------------------------------------------------------------
export function extractTourneeMerchFromView(gigsViewData: any[]): MerchItem[] {
  const merchItems: MerchItem[] = [];

  gigsViewData.forEach((doc: any, docIndex: number) => {
    const merchId = typeof doc._id === 'number' ? doc._id : (hashId(doc._id) % 1000000) || docIndex + 2000;

    const tourneeTicket = doc.ticketDetails?.find((ticket: any) =>
      ticket.name && ticket.name.toLowerCase().includes('tournee')
    );

    if (tourneeTicket) {
      const imageUrl = resolveImageUrl(tourneeTicket.imageUrl || doc.flyerImagePath || doc.bannerImagePath || doc.imageUrl);
      merchItems.push({
        id: merchId,
        title: doc.name,
        price: tourneeTicket.price || 25,
        image: imageUrl,
        description: 'Kann gebucht werden!',
        purchaseUrl: doc.url || '#'
      });
    }
  });

  return merchItems.sort((a, b) => b.id - a.id);
}

// ---------------------------------------------------------------------------
// Past events (history)
// ---------------------------------------------------------------------------
export function extractPastEventsFromView(gigsViewData: any[]): PastEvent[] {
  const pastEvents: PastEvent[] = [];
  const now = new Date();

  gigsViewData.forEach((doc: any) => {
    if (!doc.premiereDate) return;

    const startDate = parseDate(doc.premiereDate);
    if (!startDate || startDate >= now) return;

    const formattedDate = startDate.toLocaleDateString('de-DE', {
      year: 'numeric',
      month: 'long',
    });

    const idMatch = doc._id.toString().match(/(\d{4})([swfh])/);
    const year = idMatch ? idMatch[1] : startDate.getFullYear().toString();
    const seasonLetter = idMatch ? idMatch[2] : '';

    const seasonNames: { [key: string]: string } = {
      s: 'Sommer',
      w: 'Winter',
      h: 'Herbst',
      f: 'Frühling'
    };

    pastEvents.push({
      id: doc._id.toString(),
      title: doc.name,
      image: resolveImageUrl(doc.flyerImagePath),
      description: doc.shortDescription || 'Keine Beschreibung verfügbar.',
      date: formattedDate,
      year: year,
      season: seasonNames[seasonLetter] || seasonLetter
    });
  });

  return pastEvents.sort((a, b) => {
    const yearDiff = parseInt(b.year) - parseInt(a.year);
    if (yearDiff !== 0) return yearDiff;
    const seasonOrder = { 'Frühling': 1, 'Sommer': 2, 'Herbst': 3, 'Winter': 4 };
    const aOrder = seasonOrder[a.season as keyof typeof seasonOrder] || 999;
    const bOrder = seasonOrder[b.season as keyof typeof seasonOrder] || 999;
    return bOrder - aOrder;
  });
}

// ---------------------------------------------------------------------------
// Locations
// ---------------------------------------------------------------------------
export function extractLocations(docs: any[]): Location[] {
  return (docs || []).map((doc: any) => ({
    _id: { $oid: doc['_id']?.toString() || '' },
    name: doc['name'] || 'Unknown Location',
    street: doc['street'] || '',
    postalCode: doc['postalCode'] || '',
    city: doc['city'] || '',
    directions: doc['directions'] || '',
    info: doc['info'] || '',
    ef_id: doc['ef_id']
  }));
}

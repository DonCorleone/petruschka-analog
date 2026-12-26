import { Injectable, computed } from '@angular/core';
import { injectContentFiles } from '@analogjs/content';
import type { BandMember, Press } from '../../../shared/types';
import type { TeamMemberAttributes, PressAttributes } from '../../../shared/types/cms';

/**
 * Access to Sveltia CMS content (src/content/*) that is baked into the
 * static build at compile time via @analogjs/content.
 *
 * - src/content/team/*.md    -> Team section
 * - src/content/press/*.md   -> Presse carousel
 * - src/content/pages/*.md   -> Wandertheater / Über uns / Sponsoren (read
 *   directly in the components via injectContent with customFilename)
 */
@Injectable({
  providedIn: 'root'
})
export class CmsContentService {
  private teamFiles = injectContentFiles<TeamMemberAttributes>(f =>
    f.filename.includes('/src/content/team/')
  );

  private pressFiles = injectContentFiles<PressAttributes>(f =>
    f.filename.includes('/src/content/press/')
  );

  /** Active team members sorted by sortOrder, mapped to the BandMember shape. */
  teamMembers = computed<BandMember[]>(() => {
    return this.teamFiles
      .filter(f => f.attributes.active !== false)
      .sort((a, b) => (a.attributes.sortOrder ?? 100) - (b.attributes.sortOrder ?? 100))
      .map((f, i) => ({
        id: i + 1,
        name: f.attributes.name,
        instrument: f.attributes.role,
        image: f.attributes.image,
        description: f.attributes.bio,
      }));
  });

  /** Press articles sorted by date (newest first), mapped to the Press shape. */
  pressItems = computed<Press[]>(() => {
    return this.pressFiles
      .map(f => ({
        id: f.slug,
        nr: f.attributes.nr,
        desc: f.attributes.title,
        source: f.attributes.source,
        date: f.attributes.date,
        author: f.attributes.author,
        fileExtension: f.attributes.fileExtension || '',
        link: f.attributes.link,
        quote: f.attributes.quote,
      }))
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  });
}

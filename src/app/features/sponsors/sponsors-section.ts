import { Component, ChangeDetectionStrategy, computed } from '@angular/core';
import { NgClass } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { injectContent } from '@analogjs/content';
import { type Sponsor } from '../../../shared/types';
import { type SponsorenAttributes } from '../../../shared/types/cms';
import { AnimateOnScrollDirective } from '../../shared/directives';

@Component({
  selector: 'app-sponsors-section',
  templateUrl: './sponsors-section.html',
  styleUrls: ['./sponsors-section.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgClass, AnimateOnScrollDirective]
})
export class SponsorsSectionComponent {

  // Sponsors come from Sveltia CMS (src/content/pages/sponsoren.md)
  private page = toSignal(
    injectContent<SponsorenAttributes>({ customFilename: 'pages/sponsoren' }),
    { initialValue: null }
  );

  intro = computed(() => this.page()?.attributes.intro || '');

  sponsors = computed<Sponsor[]>(() => {
    const entries = this.page()?.attributes.sponsors ?? [];
    return entries
      .slice()
      .sort((a, b) => (a.sortOrder ?? 100) - (b.sortOrder ?? 100))
      .map((s, i) => ({
        id: String(i + 1),
        name: s.name,
        url: s.url || '#',
        image: s.image,
        events: [],
        totalShare: 0,
        sizeClass: s.sizeClass || 'sponsor-md'
      }));
  });

  get sponsorsList() {
    return this.sponsors() || [];
  }

  onSponsorImageError(event: any): void {
    // Fallback to sponsor placeholder SVG if image fails to load - guard against error loops
    if (event.target.src.includes('placeholder')) return;
    event.target.src = 'sponsor-placeholder.svg';
  }
}

import { Component, ChangeDetectionStrategy, computed } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { injectContent } from '@analogjs/content';
import { type UeberUnsAttributes } from '../../../shared/types/cms';

@Component({
  selector: 'app-memorial-section',
  templateUrl: './memorial-section.html',
  styleUrls: ['./memorial-section.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MemorialSectionComponent {

  // Memorial text comes from Sveltia CMS (src/content/pages/ueber-uns.md)
  private page = toSignal(
    injectContent<UeberUnsAttributes>({ customFilename: 'pages/ueber-uns.md' }),
    { initialValue: null }
  );

  attrs = computed(() => this.page()?.attributes ?? null);

  onImageError(event: any): void {
    // Fallback to placeholder image if original fails to load
    event.target.src = '/images/placeholder.svg';
  }
}

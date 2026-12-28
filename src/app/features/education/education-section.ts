import { Component, ChangeDetectionStrategy, computed } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { injectContent, MarkdownComponent } from '@analogjs/content';
import { SchuelerauffuehrungenAttributes } from '../../../shared/types/cms';
import { AnimateOnScrollDirective } from '../../shared/directives';

@Component({
  selector: 'app-education-section',
  templateUrl: './education-section.html',
  styleUrls: ['./education-section.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AnimateOnScrollDirective, MarkdownComponent]
})
export class EducationSectionComponent {

  // Text/image/contact come from Sveltia CMS (src/content/pages/schuelerauffuehrungen.md)
  private page = toSignal(
    injectContent<SchuelerauffuehrungenAttributes>({ customFilename: 'pages/schuelerauffuehrungen' }),
    { initialValue: null }
  );

  pageAttributes = computed(() => this.page()?.attributes ?? null);
  pageBody = computed(() => (this.page()?.content as string) || '');

  onImageError(event: any): void {
    // Fallback to placeholder image if original fails to load - guard against error loops
    if (event.target.src.includes('placeholder')) return;
    event.target.src = 'images/placeholder.svg';
  }
}
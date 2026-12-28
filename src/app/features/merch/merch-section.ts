import { Component, inject, ChangeDetectionStrategy, computed } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { injectContent, MarkdownComponent } from '@analogjs/content';
import { BandDataService, DialogService } from '../../core/services';
import { MerchItem } from '../../../shared/types';
import { WandertheaterAttributes } from '../../../shared/types/cms';
import { AnimateOnScrollDirective } from '../../shared/directives';
import { ThumbPipe } from '../../shared/pipes/thumb.pipe';

@Component({
  selector: 'app-merch-section',
  templateUrl: './merch-section.html',
  styleUrls: ['./merch-section.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AnimateOnScrollDirective, MarkdownComponent, ThumbPipe]
})
export class MerchSectionComponent {

  private bandDataService = inject(BandDataService);
  private dialogService = inject(DialogService);

  // Wandertheater-Stücke stay in MongoDB (build-time snapshot)
  merchItems = this.bandDataService.merchResource.value;

  // Wandertheater intro text/image/contact come from Sveltia CMS
  private page = toSignal(
    injectContent<WandertheaterAttributes>({ customFilename: 'pages/wandertheater' }),
    { initialValue: null }
  );

  pageAttributes = computed(() => this.page()?.attributes ?? null);
  pageBody = computed(() => (this.page()?.content as string) || '');
  
  openMerchDetail(merchItem: MerchItem): void {
    if (merchItem) {
      this.dialogService.openMerchDetail(merchItem);
    }
  }

  onImageError(event: any): void {
    // Fallback to placeholder image if original fails to load - guard against error loops
    if (event.target.src.includes('placeholder')) return;
    event.target.src = 'images/placeholder.svg';
  }

}

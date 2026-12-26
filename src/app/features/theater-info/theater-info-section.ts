import {
  Component,
  ChangeDetectionStrategy,
  ViewChild,
  ElementRef,
  ChangeDetectorRef,
  inject,
  afterNextRender,
  PLATFORM_ID,
  signal,
  computed,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { isPlatformBrowser } from '@angular/common';
import { YouTubePlayer } from '@angular/youtube-player';
import { injectContent, MarkdownComponent } from '@analogjs/content';
import { type UeberUnsAttributes } from '../../../shared/types/cms';

@Component({
  selector: 'app-theater-info-section',
  templateUrl: './theater-info-section.html',
  styleUrls: ['./theater-info-section.css'],
  imports: [YouTubePlayer, MarkdownComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TheaterInfoSectionComponent {
  private platformId = inject(PLATFORM_ID);
  isBrowser = signal(isPlatformBrowser(this.platformId));

  // Video-ID + history text come from Sveltia CMS (src/content/pages/ueber-uns.md)
  private page = toSignal(
    injectContent<UeberUnsAttributes>({ customFilename: 'pages/ueber-uns' }),
    { initialValue: null }
  );

  videoId = computed(() => this.page()?.attributes.videoId || '');
  historyTitle = computed(() => this.page()?.attributes.historyTitle || 'Geschichte');
  historyBody = computed(() => (this.page()?.content as string) || '');

  @ViewChild('youTubePlayer') youTubePlayer!: ElementRef<HTMLDivElement>;

  videoHeight: number | undefined;
  videoWidth: number | undefined;
  changeDetectorRef = inject(ChangeDetectorRef);

  constructor() {
    // Run browser-only code after render (fixes SSR errors)
    if (this.isBrowser()) {
      afterNextRender(() => {
        // Load YouTube iframe API
        const tag = document.createElement('script');
        tag.src = 'https://www.youtube.com/iframe_api';
        document.body.appendChild(tag);

        // Setup resize listener
        this.onResize();
        window.addEventListener('resize', this.onResize.bind(this));
      });
    }
  }

  onImageError(event: any): void {
    // Fallback to placeholder image if original fails to load - guard against error loops
    if (event.target.src.includes('placeholder')) return;
    event.target.src = 'images/placeholder.svg';
  }

  onResize(): void {
    // you can remove this line if you want to have wider video player than 1200px
    this.videoWidth = Math.min(
      this.youTubePlayer.nativeElement.clientWidth,
      1320
    );
    // so you keep the ratio
    this.videoHeight = this.videoWidth * 0.6;
    this.changeDetectorRef.detectChanges();
  }
}

import { Component, inject, ChangeDetectionStrategy, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { injectContent } from '@analogjs/content';
import { DialogService } from '../../core/services';
import { type ContactInfo } from '../../../shared/types';
import { type UeberUnsAttributes } from '../../../shared/types/cms';
import { MemorialSectionComponent } from '../memorial/memorial-section';
import { TheaterInfoSectionComponent } from '../theater-info/theater-info-section';
import { PressSectionComponent } from '../press/press-section';
import { SponsorsSectionComponent } from '../sponsors/sponsors-section';
import { AnimateOnScrollDirective } from '../../shared/directives';

@Component({
  selector: 'app-contact-section',
  imports: [
    CommonModule,
    MemorialSectionComponent,
    TheaterInfoSectionComponent,
    PressSectionComponent,
    SponsorsSectionComponent,
    AnimateOnScrollDirective
  ],
  templateUrl: './contact-section.html',
  styleUrls: ['./contact-section.css'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ContactSectionComponent {
  private dialogService = inject(DialogService);

  // Contact data + Instagram come from Sveltia CMS (src/content/pages/ueber-uns.md)
  private page = toSignal(
    injectContent<UeberUnsAttributes>({ customFilename: 'pages/ueber-uns.md' }),
    { initialValue: null }
  );

  contactInfo = computed<ContactInfo[]>(() =>
    (this.page()?.attributes.contactItems ?? []).map(c => ({
      type: '',
      title: c.title,
      email: c.email,
      icon: c.icon
    }))
  );

  instagramUrl = computed(() => this.page()?.attributes.instagramUrl || '#');

  openNewsletterSignup() {
    this.dialogService.openNewsletterDialog();
  }
}

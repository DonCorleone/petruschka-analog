import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { CmsContentService } from '../../core/services';
import { DialogService } from '../../core/services/dialog.service';
import { BandMember } from '../../../shared/types';
import { TruncatePipe } from '../../shared/pipes/truncate.pipe';
import { ThumbPipe } from '../../shared/pipes/thumb.pipe';
import { AnimateOnScrollDirective } from '../../shared/directives';

@Component({
  selector: 'app-about-section',
  imports: [TruncatePipe, ThumbPipe, AnimateOnScrollDirective],
  templateUrl: './about-section.html',
  styleUrls: ['./about-section.css'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AboutSectionComponent {
  
  private cms = inject(CmsContentService);
  private dialogService = inject(DialogService);

  // Team members come from Sveltia CMS (src/content/team/*.md)
  bandMembers = this.cms.teamMembers;

  openMemberBio(member: BandMember): void {
    this.dialogService.openMemberBio(member);
  }
}

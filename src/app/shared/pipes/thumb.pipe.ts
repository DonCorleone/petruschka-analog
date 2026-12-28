import { Pipe, PipeTransform } from '@angular/core';

/**
 * Maps a local raster image path to its build-time generated thumbnail:
 * `npm run images` writes `<name>-thumb.<ext>` (max 480px) next to every
 * jpg/png in public/images. Use in list views; dialogs keep the full image.
 * Remote URLs, SVGs and other assets pass through unchanged.
 */
@Pipe({
  name: 'thumb'
})
export class ThumbPipe implements PipeTransform {
  transform(value: string | null | undefined): string | null | undefined {
    if (!value || /^https?:\/\//i.test(value)) return value;
    const m = value.match(/^(.*\/)([^/]+)\.(jpe?g|png)$/i);
    if (!m) return value;
    return `${m[1]}${m[2]}-thumb.${m[3].toLowerCase()}`;
  }
}

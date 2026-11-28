import {
  Component,
  signal,
  HostListener,
  inject,
  ChangeDetectionStrategy,
  PLATFORM_ID,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { isPlatformBrowser } from '@angular/common';

interface NavLink {
  href: string;
  label: string;
}

@Component({
  selector: 'app-header',
  imports: [CommonModule],
  templateUrl: './header.html',
  styleUrls: ['./header.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HeaderComponent {
  private platformId = inject(PLATFORM_ID);
  private isBrowser = isPlatformBrowser(this.platformId);

  private scrolled = signal(false);
  private navbarOpen = signal(false);

  navLinks: NavLink[] = [
    { href: '#promo', label: 'Home' },
    { href: '#gigs', label: 'Aufführungen' },
    { href: '#about', label: 'Team' },
    { href: '#schueleraufführungen', label: 'Schüleraufführungen' },
    { href: '#merch', label: 'Wandertheater' },
    { href: '#music', label: 'Hörspiele' },
    { href: '#history', label: 'Vergangene Stücke' },
    { href: '#contact', label: 'Über uns' },
  ];

  isScrolled = this.scrolled.asReadonly();
  isNavbarOpen = this.navbarOpen.asReadonly();

  @HostListener('window:scroll', [])
  onWindowScroll() {
    if (!this.isBrowser) return;
    const scrollTop = window.scrollY;
    this.scrolled.set(scrollTop > 0);
  }

  @HostListener('window:resize', [])
  onWindowResize() {
    if (!this.isBrowser) return;
    // Close navbar on resize
    if (window.innerWidth >= 768 && this.navbarOpen()) {
      this.navbarOpen.set(false);
    }
  }

  toggleNavbar() {
    this.navbarOpen.update((open) => !open);
  }

  scrollToSection(event: Event, href: string) {
    event.preventDefault();

    if (!this.isBrowser) return;

    const element = document.querySelector(href) as HTMLElement | null;
    if (!element) return;

    this.navbarOpen.set(false);

    // Zielposition wird pro Frame neu berechnet, damit Layout-Shifts
    // (nachladende @defer-Sektionen und lazy Images) korrigiert werden.
    const getTargetY = () =>
      element.getBoundingClientRect().top + window.scrollY - 51;

    const startY = window.scrollY;
    const duration = 600;
    const t0 = performance.now();

    const step = () => {
      const progress = Math.min(1, (performance.now() - t0) / duration);
      const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
      window.scrollTo(0, startY + (getTargetY() - startY) * eased);
      if (progress < 1) requestAnimationFrame(step);
    };
    step();
  }
}

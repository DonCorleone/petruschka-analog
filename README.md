# Petruschka Analog - Modern Angular Music Band Website

This project is a modern Angular application built with Analog.js that has been migrated from a premium Bootstrap 5 template for bands and musicians. It features SSR (Server-Side Rendering) and SSG (Static Site Generation) capabilities for optimal performance.

## 🚀 Features

- **Modern Angular**: Built with Angular 20+ and Analog.js meta-framework
- **SSR & SSG**: Server-side rendering and static site generation for better performance and SEO
- **Bootstrap 5**: Pure Bootstrap 5 integration without ng-bootstrap
- **Modern Angular Patterns**:
  - Signal-based state management
  - Resource API for data fetching
  - New control flow syntax (`@if`, `@for`, etc.)
  - Inject() dependency injection
  - Modern naming conventions (no `.component` suffixes)
- **FontAwesome Icons**: Complete icon set integrated
- **Responsive Design**: Mobile-first responsive layout
- **TypeScript**: Full TypeScript support with strict typing

## 🛠️ Technology Stack

- **Framework**: Angular 20 + Analog.js
- **Build Tool**: Vite
- **Styling**: Bootstrap 5 + Custom CSS
- **Icons**: FontAwesome 6
- **Language**: TypeScript
- **Package Manager**: npm

## 🚦 Getting Started

### Prerequisites
- Node.js ≥ 20.19.1
- npm

### Installation

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Start development server:**
   ```bash
   npm run dev
   ```

3. **Open browser:**
   ```
   http://localhost:5173
   ```

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm test` - Run tests
- `npm run watch` - Build in watch mode

## 🏗️ Building for Production

```bash
npm run build
```

The build artifacts will be stored in the `dist/` directory, optimized for production with SSR/SSG capabilities.

---

## 🌐 GitHub Pages Deployment (static, no Render)

The site is deployed as a **fully static site** to GitHub Pages (custom domain `petruschka.ch` via `public/CNAME`).

**Data flow:**

- **MongoDB data** (gigs, gig templates, albums, merch/Tournee, updates, past events, locations) is exported at **build time** into `src/generated/mongo-snapshot.json` by `npm run data` (`scripts/export-mongo-data.ts`). The frontend reads this snapshot — there is no runtime API.
- **Sveltia CMS content** (`src/content/**`) is compiled into the bundle via `@analogjs/content`: Team (`team/*.md`), Presse (`press/*.md`), and the pages Wandertheater / Schüleraufführungen / Über uns / Sponsoren (`pages/*.md`). Edit at `/admin/` on the deployed site (GitHub backend, sign in with a collaborator PAT or Sveltia Authenticator).
- **MULU seat availability** is fetched live from the browser directly from `mulu.visitate.net` (CORS open), cached 5 min in sessionStorage.

**CI** (`.github/workflows/deploy.yml`): on push to `main`, daily at 04:00 UTC, or manually. It runs `npm run data` (needs the `MONGODB_CONNECTION_STRING` repo secret), `npm run build`, and deploys `dist/analog/public` via `actions/deploy-pages`.

```bash
# local
npm run data        # requires MONGODB_CONNECTION_STRING, writes src/generated/mongo-snapshot.json
npm run build
npm run preview    # serves dist/analog/public on :4173
npm run migrate:cms  # one-off: MongoDB staff/press/sponsors -> src/content markdown
```

GitHub Pages source must be **GitHub Actions** (`build_type=workflow`). The MongoDB connection string lives only as the `MONGODB_CONNECTION_STRING` Actions secret — never in the frontend.

**Known leftovers:** the newsletter dialog still posts to the old Netlify form (`petruschka.netlify.app`); `npm test` fails on a pre-existing `tsconfig.spec.json` project-files issue.

---

*Built with ❤️ using Angular and Analog.js*

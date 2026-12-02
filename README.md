# Conluz Web

Web interface made in React to interact with [Conluz](https://github.com/lucoenergia/conluz), an energy management system focused on energy communities.

## 🏗 Tech Stack

- **Framework**: React 19.1 with TypeScript
- **Build Tool**: Vite 7.0
- **Routing**: React Router 7.6
- **UI Components**: Material-UI (MUI) 7.2
- **State Management**: TanStack React Query 5.81
- **API Client**: Auto-generated from OpenAPI spec using Orval
- **Testing**: Vitest with React Testing Library
- **Charts**: ApexCharts
- **Date Handling**: Day.js
- **HTTP Client**: Axios

## 📁 Project Structure

```
conluz-web/
├── src/
│   ├── api/           # Auto-generated API client (organized by tags)
│   │   ├── authentication/
│   │   ├── configuration/
│   │   ├── consumption/
│   │   ├── models/
│   │   ├── plants/
│   │   ├── prices/
│   │   ├── production/
│   │   ├── supplies/
│   │   └── users/
│   ├── components/    # Reusable UI components
│   │   ├── AppAccordion/
│   │   ├── AppCard/       # Base card primitive
│   │   ├── Auth/
│   │   ├── Breadcrumb/
│   │   ├── DetailHeader/  # Shared header for detail pages
│   │   ├── ErrorBoundries/
│   │   ├── Errors/
│   │   ├── FilterChips/
│   │   ├── Forms/
│   │   ├── Graph/
│   │   ├── Header/
│   │   ├── Menu/
│   │   ├── Modals/        # AppModal + confirmation/import modals
│   │   ├── Pagination/
│   │   ├── SearchBar/
│   │   ├── Stat/
│   │   ├── SupplyDetailCard/
│   │   ├── SupplyForm/
│   │   └── PageHeader/
│   ├── context/       # React Context providers (auth, user)
│   ├── layouts/       # Page layouts
│   │   ├── authenticated.layout.tsx
│   │   ├── login.layout.tsx
│   │   └── dynamic.layout.tsx
│   ├── pages/         # Route pages
│   │   ├── Home.tsx
│   │   ├── Login.tsx
│   │   ├── ForgotPassword.tsx
│   │   ├── NewPassword.tsx
│   │   ├── SupplyPointsPage.tsx
│   │   ├── SupplyDetailPage.tsx
│   │   └── Contact.page.tsx
│   └── utils/         # Utility functions
├── docker/            # Docker configuration
│   ├── docker-compose.yaml
│   ├── Dockerfile
│   ├── nginx.conf
│   └── env.sh
├── public/           # Static assets
├── docs/             # Documentation
└── api-docs.json     # OpenAPI specification
```

## 🚀 Key Features

1. **Supply Point Management**: Create, edit, and view energy supply points
2. **Authentication System**: Login, password recovery, token-based auth
3. **Energy Data Visualization**: Consumption and production graphs using ApexCharts
4. **Responsive Design**: Mobile-friendly interface with MUI responsive breakpoints
5. **Multi-layout Support**: Different layouts for authenticated/unauthenticated pages
6. **Auto-generated API**: Type-safe API client generated from OpenAPI specification
7. **Real-time Data**: Energy consumption and production tracking
8. **User Management**: Profile management and user settings

## 📄 Main Routes

- **Home** (`/`): Dashboard/landing page
- **Supply Points** (`/supply-points`): List and manage energy supply points; creating and editing one open in an overlay over the list
- **Supply Detail** (`/supply-points/:id`): Detailed view of a supply point
- **Login** (`/login`): User authentication
- **Forgot Password** (`/forgot-password`): Password recovery flow
- **Reset Password** (`/forgot-password/:token`): Password reset with token
- **Contact** (`/community/contact`): The active community's contact channels
- **Sign-in help** (`/contact`): Public help for somebody who cannot sign in; a signed-in user is sent to `/community/contact`

## 🚀 Getting Started

### Prerequisites

- Node.js 22 (see `.nvmrc`)
- npm 10 (`>=10.9.0 <11`), enforced by `engine-strict` — see [Prerequisites in CONTRIBUTE.md](CONTRIBUTE.md#prerequisites)

### Installation

1. Clone the repository:
```bash
git clone https://github.com/lucoenergia/conluz-web.git
cd conluz-web
```

2. Install dependencies:
```bash
npm install
```

3. Configure environment variables (optional):
```bash
export CONLUZ_API_URL=http://localhost:8443
```

### Development

To run the project for development with hot-reloading:

```bash
npm run dev
```

The application will be available at `http://localhost:3001`

### Available Scripts

```bash
npm run dev          # Start development server
npm run build        # Build for production
npm run preview      # Preview production build
npm run lint         # Run ESLint
npm test            # Run tests
npm run generate-client  # Regenerate API client from OpenAPI spec
npm run sync-api     # Download api-docs.json from conluz and regenerate the client
npm run storybook    # Start Storybook, the component catalogue, on port 6006
npm run build-storybook  # Build Storybook as static files into storybook-static/
```

The root `Makefile` wraps these scripts and the test commands; `make help` lists its targets.

## 🐳 Docker Deployment

### Using Docker Compose

Prerequisites: Docker and Docker Compose must be installed on your system.

Run the application using Docker Compose:

```bash
cd docker
docker compose up -d
```

The application will be available at `http://localhost:3001`

### Building Local Docker Image

You can configure the `docker-compose.yml` file to use a locally built image:

```yaml
build:
  context: ..
  dockerfile: docker/Dockerfile
```

### Using GitHub Container Registry Image

Every push to `main` creates a new version automatically:

1. `.github/workflows/version-update.yml` bumps the patch number of the latest `X.Y.Z` git tag (e.g. `1.0.11` → `1.0.12`) and pushes the new tag. Nothing is committed to `main`; the git tag is the single source of truth for the version (`package.json`'s `version` is not used).
2. `.github/workflows/build-and-push-image.yml` builds that tag and publishes it to GitHub Container Registry as:
   - `ghcr.io/lucoenergia/conluz-web:1.0.12` (exact version, recommended for deployments)
   - `ghcr.io/lucoenergia/conluz-web:1.0` and `:1` (moving major/minor tags)
   - `ghcr.io/lucoenergia/conluz-web:latest`
3. The same run publishes a GitHub Release for the tag, with notes generated from the pull requests merged since the previous tag and grouped by PR label (see [Release notes](CONTRIBUTE.md#release-notes)).

The version is also baked into the app (shown at the bottom of the side menu) and into the image's `org.opencontainers.image.version` / `org.opencontainers.image.revision` labels, so a running container can always be traced back to its tag and commit. Local builds show `dev`.

To bump the minor or major version, push a tag manually on `main` (e.g. `git tag 1.1.0 && git push origin 1.1.0`); this publishes `1.1.0`, and the next merge continues from it (`1.1.1`).

To use the pre-built image:

1. **Login to GitHub Container Registry** (if the image is private):
```bash
echo $GITHUB_TOKEN | docker login ghcr.io -u $GITHUB_USERNAME --password-stdin
```
- `GITHUB_TOKEN`: A [personal access token](https://github.com/settings/tokens) with `read:packages` scope
- `GITHUB_USERNAME`: Your GitHub username

2. **Pull and run the image**:
```bash
docker compose pull
docker compose up -d
```

## 🔄 API Client Generation

The models and methods to interact with the backend API are auto-generated from the OpenAPI specification using [Orval](https://orval.dev/).

### Updating API Definitions

`api-docs.json` is taken from [lucoenergia/conluz](https://github.com/lucoenergia/conluz), which
commits the OpenAPI document at `src/main/resources/api/docs/api-docs.json`. Sync it and regenerate
the client in one command:

```bash
make sync-api                          # conluz main
make sync-api REF=<tag|branch|sha>     # any other ref
npm run sync-api -- --ref <ref>        # the same, without make
```

The script:

1. Resolves the ref to a commit SHA with `git ls-remote`. A full 40-character SHA is used as is.
   Abbreviated SHAs are not supported. A name that is both a branch and a tag is refused: pass the
   full SHA instead.
2. Downloads the document at that SHA, never at the symbolic ref, and checks that it is JSON with a
   top-level `openapi` field.
3. Writes it to `api-docs.json` byte for byte, through a temporary file and a rename.
4. Writes the SHA to `.api-ref`.
5. Runs `npm run generate-client`. Its Orval hook also rewrites
   `src/contracts/generatedMutationHooks.json`, the list the mutation lint rule reads.

`.api-ref` holds the conluz commit the committed `api-docs.json` was taken from. Commit
`api-docs.json`, `.api-ref`, `src/api/` and `src/contracts/generatedMutationHooks.json` together.

- Refs older than lucoenergia/conluz#464, which moved the document to its current path, are not
  supported. The download returns HTTP 404 and the script says so.
- If any step before the write fails, no file changes. If `generate-client` fails, `api-docs.json`
  and `.api-ref` are already updated: fix the cause and run `make generate-client`.
- `main` can be ahead of the deployed backend. Before deploying the web, check that the deployed
  backend contains the commit in `.api-ref`.

To regenerate the client from the `api-docs.json` already present, without syncing:
```bash
npm run generate-client
```

This updates all TypeScript interfaces, models, and API methods in the `src/api/` directory.

## 🔑 Environment Variables

There is currently only one environment variable that can be configured:
```
CONLUZ_API_URL
```
This variable configures the URL of the backend to which the requests will be sent.

If new variables were to be included they must start with **CONLUZ_** in order to be recognized by the vite build system. Furthermore, they must be included in the *Dockerfile* like this:
```Dockerfile
ARG CONLUZ_<VARIABLE_NAME>="CONLUZ_<VARIABLE_NAME>"
```
In order to be hotswaped at the container startup. Further reading of the method used can be found [here](https://web.archive.org/web/20250922053729/https://dev.to/dutchskull/setting-up-dynamic-environment-variables-with-vite-and-docker-5cmj)

## 🏛 Architecture Notes

- **API Generation**: Models and API methods are auto-generated from the backend's OpenAPI specification (`api-docs.json`) using Orval
- **State Management**:
  - Global state managed through React Context (AuthContext, LoggedUserContext)
  - Server state managed with TanStack React Query for caching and synchronization
- **Authentication**: Token-based authentication with automatic token persistence and refresh
- **Error Handling**:
  - Global error boundaries for React component errors
  - Query error handling with automatic 401 response handling
- **Styling Strategy**: MUI-only — the theme in `src/theme/` is the single source of truth for all design tokens (colours, radii, shadows, typography). See [`references/styling-conventions.md`](references/styling-conventions.md) for authoring rules.
- **Code Splitting**: Rollup's automatic chunking — `vite.config.ts` deliberately sets no `manualChunks`, because automatic chunking kept the initial critical path smaller than every hand-rolled rule tried
- **Testing Strategy**: Component testing with Vitest and React Testing Library, with API hooks mocked via `vi.mock` of the generated `src/api/<tag>/<tag>` modules
- **Type Safety**: Full TypeScript coverage with auto-generated types from OpenAPI spec

## 🧪 Testing

The project includes unit tests for critical components. Run tests with:

```bash
# Run tests once
npm test

# Run tests in watch mode
npm run test -- --watch
```

## 📦 Production Build

```bash
# Build for production
npm run build

# Preview production build
npm run preview
```

## 📚 Storybook

Storybook is the catalogue of the app's presentational components: every state of each one,
rendered with the app's theme, Inter and the Spanish locale.

```bash
npm run storybook        # Browse it at http://localhost:6006, with hot reload
npm run build-storybook  # Build it as static files into storybook-static/ (gitignored)
```

CI builds it on every pull request, so a story that no longer builds against its component fails
the check.

- **Stories** sit next to their component, as `<Component>.stories.tsx` (CSF 3). The title is
  `<Group>/<Component>`, with the component's group in the design system (`Layout`, `Forms`,
  `Dialogs`…). The app never imports a story, so the production build never contains one.
- **Fixtures** live in `src/design-system/fixtures/`: fictional data typed against the generated
  models in `src/api/models` and built with the builders in `src/test/fixtures.ts`. A CUPS there
  uses the distributor code `0000`, which no distributor holds. Stories take API-shaped props from
  these fixtures; they never inline an API object or cast one.
- **Story helpers** shared by several stories live in `src/design-system/storyHelpers.tsx`. A
  story with state renders a component that holds it (`Stateful`), never a hook inside `render`.
- **`src/design-system/`** holds what the stories and the Claude Design sync render with:
  `ConluzProvider` (the provider every story renders in, through `.storybook/preview.tsx`'s one
  decorator), `primitives.ts` (`Mui.*`, for Claude Design designs), `icons.ts` (`Icons.*`), the
  fixtures and the story helpers. Only stories, `.storybook/` and `.design-sync/` may import it; the
  app never does, and ESLint refuses it (#446).
- **One component per file.** Each component lives alone in `<Name>.tsx`, named after it, so a
  story imports exactly the component the design system ships (see below).
- **The `design-sync` tag.** A story tagged `design-sync` (`tags: ["design-sync"]` on the story)
  feeds the [Claude Design](#-design-system-claude-design) design system, and is bound by
  [ADR 0007](docs/decisions/adrs/0007-source-component-previews-from-storybook-stories-and-feed-claude-design-through-thin-adapters.md) (Decision 5 and its amendments): no `parameters`, `argTypes`,
  `globals`, `loaders`, `play`, `beforeEach`, `beforeAll` or `mount`, and no runtime values from
  `storybook/*` or `@storybook/*`. It renders its state on mount, with no timer, and takes its
  icons from `Icons` in `src/design-system/icons.ts`. An untagged story may use any Storybook
  feature, interaction tests included; nothing but Storybook reads it.
  `src/contracts/designSyncStories.spec.ts` checks these rules. The tagged stories are the only
  source of the design system's previews: their adapters are generated from them (see
  [Keeping it up to date](#keeping-it-up-to-date)).

## 🎨 Design System (Claude Design)

The app's presentational components are published as a design system in
[Claude Design](https://claude.ai/design), in the **Conluz Web Design System** project
(`https://claude.ai/design/p/c57d92b8-c573-4efa-a806-ec3d4d0b9548`; access depends on your
claude.ai organisation). Designs and prototypes made there use the real components, the MUI theme,
Inter and the Spanish copy, so what a designer builds maps one-to-one onto code we can ship.

It is **not a Storybook**. It is generated by the `/design-sync` skill of
[Claude Code](https://claude.com/claude-code) from the inputs committed under `.design-sync/`:

| Path | What it is |
|---|---|
| `.design-sync/pkg/` | Entry package: re-exports the synced components, `ConluzProvider` (theme, Spanish locale, in-memory router, inert community context), the themed MUI components (`Mui.*`), the Material icons (`Icons.*`) and the theme tokens. All of them live in `src/design-system/` (see [Storybook](#-storybook)), which the stories share |
| `.design-sync/previews/` | One adapter per component, **generated** from its `design-sync`-tagged stories by `npm run generate-previews`: each named export renders one story on the card, through `composeStory.ts` |
| `.design-sync/scripts/` | The adapter generator, and `capture-overrides.json`: capture-only settings per story (a mount delay), each with its reason |
| `.design-sync/config.json` | Sync configuration: target project, component groups, card layout |
| `.design-sync/conventions.md` | Guide for the Claude Design agent on how to build with these components |
| `.design-sync/NOTES.md` | Repo-specific gotchas, re-sync risks and the manual re-sync steps |

Under the hood, esbuild bundles the entry into a single browser script (`window.ConluzWeb`),
the TypeScript compiler extracts each component's props, each preview is compiled into a static
HTML card, and Playwright with headless Chromium checks that every card renders. Components that
fetch data, mutate data, or need the signed-in user are not synced. `NOT_SYNCED` in
`src/contracts/designSystemSync.spec.ts` lists every component that is not, with the reason.

### Running the design system locally

The generated design system is a folder of static files, `ds-bundle/`, that is **gitignored**, so a
fresh clone does not have it. The converter scripts that produce it come with Claude Code's
`/design-sync` skill and are not part of this repository.

1. **Install the app's dependencies** (see [Installation](#installation)):
   ```bash
   npm install
   ```

2. **Generate `ds-bundle/`** by running the skill from the repository root in Claude Code:
   ```
   /design-sync
   ```
   It reads `.design-sync/config.json` and rebuilds, validates and screenshots every component.
   Before uploading anything it asks for your approval; decline it if you only want the local copy.
   The commands it runs are listed in the "Re-sync quickstart" of `.design-sync/NOTES.md`.

3. **Serve the folder** with any static file server:
   ```bash
   npx serve ds-bundle
   ```
   Open the cards through the server, not as `file://` URLs, because they load their scripts by
   relative path. (`serve` drops the `.html` extension from URLs; both forms work.)

4. **Browse it**:
   - `http://localhost:3000/.review.html`: every component card on one page, grouped (the closest
     thing to a Storybook overview).
   - `http://localhost:3000/components/<group>/<Name>/<Name>.html`: a single component, for example
     `/components/supplies-and-plants/SupplyDetailCard/SupplyDetailCard.html`.
   - Each component folder also holds `<Name>.d.ts` (its props) and `<Name>.prompt.md` (its usage
     notes).

`npx serve` prints the port it uses; adjust the URLs if it is not 3000.

### Keeping it up to date

- **The stories are the previews.** A component change updates its story, then regenerates the
  adapters; never edit an adapter in `.design-sync/previews/` by hand:
  ```bash
  npm run generate-previews   # node .design-sync/scripts/generate-previews.ts (Node >= 22.18)
  ```
  `src/contracts/designSyncStories.spec.ts` fails on an adapter that differs from what its stories
  generate.
- After changing a synced component, run `/design-sync` again. It rebuilds, re-checks only the
  components whose adapter changed, and uploads the result to the Claude Design project.
- A **new** component is not synced automatically: export it from `.design-sync/pkg/index.ts`, add it
  to a group under `docsMap` in `.design-sync/config.json`, tag its stories `design-sync`, and run
  `npm run generate-previews`. If it cannot be synced, list it in `NOT_SYNCED` in
  `src/contracts/designSystemSync.spec.ts` with the reason. That test fails on a component that is in
  neither place, so a new component cannot stay out of the design system unnoticed.
- Each component lives alone in a file named after it, `<Name>.tsx`: the sync resolves a story's
  import to the shipped component only from such a file. `designSystemSync.spec.ts` enforces it;
  private parts two components share go in a module listed in its `SHARED_PARTS`.
- ESLint ignores `.design-sync/`, `.ds-sync/` and `ds-bundle/`. Check them with the TypeScript
  compiler instead:
  ```bash
  npx tsc -p .design-sync/pkg/tsconfig.json        # the entry package resolves every export
  npx tsc -p .design-sync/previews/tsconfig.json   # the adapters and composeStory.ts type-check
  ```
- AI coding agents follow the rules in `AGENTS.md` ("Design system (Claude Design)") and the
  `conluz-web-design-system` skill.

## 🤝 Contributing

Please read [CONTRIBUTE.md](CONTRIBUTE.md) for details on our code of conduct and the process for submitting pull requests.

## 📄 License

This project is licensed under the terms described in the [LICENSE](LICENSE) file.

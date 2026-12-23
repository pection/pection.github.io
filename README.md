# pection.github.io

Personal resume site of Naphat Nithisopa, live at **https://pection.github.io**.
GitHub Pages builds it with Jekyll on every push to `main`. The new version is live in about a minute.

## How to update

All content is in `_data/`. You do not need to touch any HTML.

| What changed | Edit this file |
|---|---|
| Intro, summary, email, links, photo, CV PDF | `_data/profile.yml` |
| New job or new bullets | `_data/experience.yml` |
| New paper | `_data/publications.yml` |
| Selected work | `_data/projects.yml` |
| Skills | `_data/skills.yml` |
| Award | `_data/awards.yml` |
| Degree | `_data/education.yml` |

Then:

```bash
git add -A
git commit -m "Add <what changed>"
git push
```

After a content change, make the CV PDF again so it matches the site (see below).

### Templates

New job (add at the **top** of `_data/experience.yml`):

```yaml
- company: Company name
  role: Job title
  start: Jan 2027
  end: Present
  location: Bangkok, Thailand
  bullets:
    - Built X with Y, which improved Z by N%.
```

When you leave a job, change its `end: Present` to the month you left.

New paper (add at the **top** of `_data/publications.yml`):

```yaml
- title: "Paper title"
  id: short-name            # makes the link #pub-short-name work
  authors: [Naphat Nithisopa, Co-author Name]
  venue: CVPR 2027
  year: 2027
  image:                    # optional
    src: /assets/img/papers/short-name.webp
    full: /assets/img/papers/short-name-full.webp
    alt: What the figure shows, in one sentence.
  summary: One sentence with the main result.
  links:
    - label: Paper
      url: https://...
    - label: Code
      url: https://github.com/pection/...
```

New selected work with a photo in the lens (in `_data/projects.yml`):

```yaml
- title: What it does, in plain words
  name: Project name
  role: First author
  venue: CVPR 2027
  description: The problem, then what you did about it.
  result: One sentence with the main number.
  image: /assets/img/work/photo.webp   # square, 800 px or larger
  alt: What the photo shows.
  credit: Where the photo comes from.
  links:
    - label: Paper
      url: https://...
```

Smaller projects need only `name`, `description`, `url` and `more: true`. They are listed as text under "More code".

### Paper pages

Every paper also has a page of its own, with its own colours and drawings:

| Address | File | Drawing at the top |
|---|---|---|
| `/DOTA/` | `papers/dota.html` | Letters that bend, with the sampling points of the network |
| `/DABertAttn/`, also `/DaBert/` | `papers/dabertattn.html` | A scene to ask about, traced ray by ray |
| `/GeoFACT/` | `papers/geofact.html` | A line that leans by a model's bias score |
| `/CAREF/` | `papers/caref.html` | An exam sheet, answered without and with a reason |
| `/MARS/` | `papers/mars.html` | A car hood masked with squares, coarse to fine |
| `/LensInspection/`, also `/Lens/` | `papers/lens.html` | A lens between two polarizing filters |

| Part | File |
|---|---|
| Text, numbers, reference and BibTeX | `papers/*.html` |
| Colours and type of one page | `assets/css/papers/<id>.css` |
| The same colours in dark mode | `_includes/paper/dark/<id>.css`, and `all.css` for every page |
| Drawings of one page | `assets/js/papers/<id>.js` |
| Images, and `og.png` for shared links (1200 × 630) | `assets/img/papers/`, one folder per paper |
| Shared by all paper pages | `_layouts/paper.html`, `_includes/paper/`, `assets/css/paper.css`, `assets/js/paper.js` |
| Links on the authors' names | `_data/people.yml` |
| Order under "More papers" | `order` at the top of `papers/*.html`: 1 comes first |

`<id>` is the `id` of the paper in `_data/publications.yml`, which gives the authors and links. To make a page for a new paper:

1. Copy the page in `papers/` that is closest to what you need. Change everything between the two `---` lines: `paper` is the `<id>`, `permalink` is the address, `sheet` is the tile of the paper on the other pages, and `theme_color` colours the browser's own bar on a phone. The last two have a light and a dark value.
2. Add the two `<id>.css` files and `<id>.js` in the folders above. Start from an existing set. A drawing that depends on the mode asks `isDark()` and draws again on the event `themechange`.
3. Add `page: /Address/` to the paper in `_data/publications.yml` and in `_data/projects.yml`. The home page then shows "Project page".

Addresses are case-sensitive. `404.html` sends `/dota` or `/Dota/` to `/DOTA/`, and `redirect_from` in a page adds a second address.

Where the pictures and examples on these pages come from:

| Page | Source and licence |
|---|---|
| DABertAttn, GeoFACT | Figures of the paper, CC BY 4.0. The scenes of DABertAttn are rebuilt from its Figure 2. |
| DOTA | Photos and figures of the arXiv version, CC BY 4.0. |
| MARS | Photos and figures of the arXiv version and its source files, CC BY 4.0. Photos are cropped, and one licence plate is blurred. |
| CAREF | Questions and model answers from the paper, CC BY-NC-SA 4.0. There are no pictures. |
| Lens inspection | None. Every lens is simulated. |

### Photo and CV PDF

- Photo: save a square image, 800 px or larger, as `assets/img/profile.jpg`. A dark background blends into the lens.
- CV PDF: start the preview, then run `./scripts/make-cv.sh`. It prints the site to `assets/Naphat_Nithisopa_CV.pdf`. You can also press Cmd+P in Chrome and choose "Save as PDF". Check that it is still two pages.

### Google Search

Google finds a new site faster when you tell it about the site, and again after a big change:

1. In [Google Search Console](https://search.google.com/search-console), add the property `https://pection.github.io/` (type "URL prefix") and choose "HTML tag".
2. Paste the `content` value of that tag into `google_site_verification` in `_config.yml` and push. A minute later, press "Verify".
3. Under "Sitemaps", submit `sitemap.xml`. Under "URL inspection", enter the address and press "Request indexing".

Links from your other profiles (GitHub, Google Scholar, LinkedIn, ORCID) help too.

## Preview locally (optional)

Needs Docker:

```bash
./scripts/serve.sh
```

Open http://localhost:4000. The page reloads when you save a file.

## How the design works

The page is a plain workbench, and colour appears only inside round lenses. The colours are the ones that stressed glass shows between crossed polarizers, computed from optics. They come from the lens inspection project.

| Part | File |
|---|---|
| Page structure | `index.html`, `_layouts/`, `_includes/` |
| Look and printed CV | `assets/css/style.css` |
| Dark mode colours | `_includes/dark.css` |
| Light and dark switch, also on the paper pages | `_includes/theme.js` |
| Everything drawn inside a lens | `assets/js/lens.js` |

The pictures in `lens.js` are drawn in the browser, without libraries:

- **Name and portrait**: a quadtree built from the real letters and photo. The square counts next to the slider are counted, not typed in.
- **Reading curved text** (`sampling`): nine sampling points per letter, on a fixed grid or moved to the nearest stroke. An illustration, not model output.
- **Visual questions** (`scene`): four solids drawn from narrow strips, each lit on its own. The question and both answers are from Figure 2 of the paper. The scene is redrawn, and the pointer moves the light.
- **Car damage** (`quadtree`): a traced outline of the hood in the paper's photo, as coarse or refined squares. The overlap is measured against that outline.
- **Lens inspection** (`polariscope`): a simulation of stress in a lens under polarized light.
- **Bias in GPT** (`halves`): a word cut in two and shifted by the bias score in Table I of the paper, to scale. The numbers are in `lens.js`.
- **Explaining answers** (`parameters`): 1,000 squares, with 6.4% of them lit.

Without JavaScript the text, portrait and links still work. With "reduce motion" turned on, nothing moves by itself.

The typeface is [Atkinson Hyperlegible Next](https://www.brailleinstitute.org/freefont/). The paper pages add [Anybody](https://github.com/Etcetera-Type-Co/Anybody) (DOTA), [Rubik](https://github.com/googlefonts/rubik) (DABertAttn), [Besley](https://github.com/indestructible-type/Besley) (GeoFACT), [Literata](https://github.com/googlefonts/literata) (CAREF) and [Chakra Petch](https://github.com/m4rc1e/Chakra-Petch) (MARS). All are used under the SIL Open Font License (`assets/fonts/OFL.txt`).

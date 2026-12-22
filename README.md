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

### Photo and CV PDF

- Photo: save a square image, 800 px or larger, as `assets/img/profile.jpg`. A dark background blends into the lens.
- CV PDF: start the preview, then run `./scripts/make-cv.sh`. It prints the site to `assets/Naphat_Nithisopa_CV.pdf`. You can also press Cmd+P in Chrome and choose "Save as PDF". Check that it is still two pages.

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
| Dark mode colours | `_includes/dark.css` (the switch is in `_includes/nav.html`) |
| Everything drawn inside a lens | `assets/js/lens.js` |

The pictures in `lens.js` are drawn in the browser, without libraries:

- **Name and portrait**: a quadtree built from the real letters and photo. The square counts next to the slider are counted, not typed in.
- **Reading curved text** (`sampling`): nine sampling points per letter, on a fixed grid or moved to the nearest stroke. An illustration, not model output.
- **Car damage** (`quadtree`): a traced outline of the hood in the paper's photo, as coarse or refined squares. The overlap is measured against that outline.
- **Lens inspection** (`polariscope`): a simulation of stress in a lens under polarized light.
- **Explaining answers** (`parameters`): 1,000 squares, with 6.4% of them lit.

Without JavaScript the text, portrait and links still work. With "reduce motion" turned on, nothing moves by itself.

The typeface is [Atkinson Hyperlegible Next](https://www.brailleinstitute.org/freefont/), used under the SIL Open Font License (`assets/fonts/OFL.txt`).

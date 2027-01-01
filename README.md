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
| The seven Kickstart projects on the home page | `_data/tools.yml` |
| A new day of the Kickstart project | `_days/`, see below |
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

### Trial designs

`templates/` holds twenty-three trial designs of this site, live at https://pection.github.io/templates/. Each folder is a finished page.
The first nineteen are built from an outside template with the text and papers of this site. The licence of each template is in its `LICENSE.txt`.
The last four (`summit`, `deskbook`, `ribbon`, `bubble`) use no template, only ideas from other sites, which `templates/index.html` names. Each one is an `index.html`, a `.css` and a `.js` file.
They share `templates/lib/`: `three.js` for 3D, `kit.js` with small helpers, and pictures and short films of the twelve works. `templates/lib/three.entry.js` says how to make `three.js` again with more parts.
They do not read `_data/`, so a content change does not reach them. Search engines are told to skip them.
The switch at the bottom of the home page opens them too, and `templates/bar.js` puts the same list on each of them. There the keys O and P open the design before and the next one (Alt + O or P inside a text field).
To remove one, delete its folder, its line in `_data/designs.yml` and its entry in `templates/index.html`.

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

New selected work, shown in the gallery (in `_data/projects.yml`):

```yaml
- title: What it does, in plain words
  name: Project name
  role: First author
  venue: CVPR 2027
  result: One sentence with the main number.
  plate: /assets/img/work/plate-short-name.webp   # for Glass and Magazine: in colour, about 1300 px wide
  tile: /assets/img/work/tile-short-name.webp     # for Neon: in greyscale
  ground: "#1437a6"                               # for Glass: the colour at the edge of the plate
  ink: "#ffffff"                                  # for Glass: the text on it
  alt: What the picture shows, in one sentence.
  page: /Address/                                 # optional, or the picture opens the first link
  image: /assets/img/work/photo.webp              # for Lenses: square, 800 px or larger
  links:
    - label: Paper
      url: https://...
```

Smaller projects need only `name`, `description`, `url` and `more: true`. They are listed as text under the others.

### Kickstart project: a new day

The page `/Kickstart/`, the part "Every day" on the home page and the line under the buttons there all come from `_days/`, which has one file for each day. To start a new day:

```bash
./scripts/new-day.sh "Limits on calls and time"
```

This makes the next file, for example `_days/004.md`, with today's date. Fill in what got done:

```yaml
---
date: 2026-12-23
title: 'Limits on calls and time'
done:
  - harness: What got done, one line for each thing.   # harness, radar, monitor or camp
  - A line without a project.
steps: { harness: [4] }   # finished today: the fourth step of the harness in _data/kickstart.yml
measured:
  value: 12 ms
  label: what the number means.
broke: What went wrong, and the fix.
tomorrow: What comes next.
---
```

Then commit and push. Only `date` and `title` are needed. The rest follows by itself:

- **The number** is the name of the file. A day off gets no number, only an empty tile.
- **The colour** is the Thai colour of the weekday, from `date`.
- **The steps** under "Four small tools" get the number of the day that names them in `steps`.
- **The newest day** is on the calendar, on the home page and open in the list. Days older than the last seven are folded.

Put a text with a colon followed by a space in quotes. A file with a mistake at the top stops the build: the live site stays as it is, and the failed build is listed under "Actions" on GitHub.

Text, pictures and code under the second `---` are shown below the list, in Markdown. New projects and new steps go in `_data/kickstart.yml`.

| Part | File |
|---|---|
| Page and its text | `kickstart.html`, and `_includes/kickstart/sheet.html` for a sheet of the calendar |
| Colours and type | `assets/css/papers/kickstart.css`, and `_includes/paper/dark/kickstart.css` for dark mode |
| Tearing off and pulling | `assets/js/papers/kickstart.js` |
| Image for shared links | `assets/img/papers/kickstart/og.png` |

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

- Photo: `assets/img/portrait.webp` is the one in Glass and Magazine, about 1190 × 1400 px on a black background. `assets/img/profile.jpg` is square, for Lenses, Neon and search engines.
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

## The four designs of the home page

The home page exists in four designs with the same content. A switch at the bottom of the page opens the others, and its button "All 27" shows the twenty-three trial designs and these four, with pictures.

| Design | Address | Look |
|---|---|---|
| Glass | `/designs/glass/` | The name in clear plastic between polarizing filters, and every project on its own colour |
| Lenses | `/designs/lenses/` | A plain workbench, with interactive pictures in round lenses |
| Neon | `/designs/neon/` | A poster in charcoal, neon yellow and orange, with running bands |
| Magazine | `/designs/magazine/` | A Swiss grid with serif text, lilac panels and a gallery |

`_data/designs.yml` decides the rest:

- `main` is the design at the address of the site, on the 404 page and in the CV PDF. After a change, make the CV PDF again.
- `switcher: false` hides the switch from every visitor.

Search engines get only the main design. The other pages are marked `noindex` and are not in the sitemap.

| Part | File |
|---|---|
| Text and structure of one design | `_includes/designs/<id>/home.html`, and `nav.html` for the menu |
| Look and printed CV | `assets/css/<id>.css` |
| Dark mode colours | `_includes/designs/<id>/dark.css` |
| The switch | `_includes/designs/switcher.html`, and `panel.html` for the list with pictures |
| Light and dark switch, also on the paper pages | `_includes/theme.js` |
| Scripts | `assets/js/lens.js` for Lenses, `assets/js/home.js` for the others, and `assets/js/glass.js` for the name in Glass |

To remove a design: delete its line block in `_data/designs.yml`, `designs/<id>.html`, `_includes/designs/<id>/` and `assets/css/<id>.css`. Only Neon uses `tile-*.webp`, only Magazine uses `measures`, only Glass uses `ground`, `ink`, `_data/tools.yml` and `assets/img/glass/`, Glass and Magazine share `plate-*.webp` and `portrait.webp`, and only Lenses uses `lens.js` and the fields `lens`, `views` and `credit`.

Do not name a stylesheet `style.css`. The default theme of GitHub Pages has a file with that name, and it replaces yours when the preview builds again.

**Glass.** The name is a simulation. The stress inside the letters was worked out once with finite elements, by `scripts/glass-name.py`, and saved as pictures in `assets/img/glass/`. In the browser, `glass.js` turns it into the colours that show between two polarizing filters, with the same optics as the page `/LensInspection/`. In dark mode the filters are crossed. In light mode they are parallel, so every colour becomes its opposite, except in front of the black sheet with the photo. A press adds stress around the pointer. Without WebGL the page shows a still picture. After a change of the name, run the script again. The coloured line under the menu shows how far down the page you are.

The number of finished steps of each Kickstart project is counted from `_days/`, as on the page `/Kickstart/`.

**Lenses.** The pictures in `lens.js` are drawn in the browser, without libraries. The name and portrait are a quadtree built from the real letters and photo. The lens inspection is a simulation of stress in a lens. The reading example is an illustration, not model output. The bias picture shifts two halves of a word by the bias score in Table I of the paper, to scale.

**Neon.** Three tile pictures are drawings: two bars for the bias scores 24.5 and 8.6 to scale, 1,000 squares with 6.4% of them lit, and the simulated lens.

**Magazine.** The gallery places six works in three rows, by their order in `_data/projects.yml`. The results in percent are `measures` in `_data/profile.yml`, each drawn as 100 squares.

Without JavaScript the text, pictures of papers and links still work. With "reduce motion" turned on, nothing moves by itself.

Glass is set in Plate Sans, a smaller copy of [Mona Sans](https://github.com/github/mona-sans). Its licence reserves the name Mona, so the changed copy has a name of its own. Lenses is set in Atkinson Hyperlegible Next. Neon is set in [Syne](https://gitlab.com/bonjour-monde/fonderie/syne-typeface), [DM Sans](https://github.com/googlefonts/dm-fonts) and [DM Mono](https://github.com/googlefonts/dm-mono). Magazine is set in [Inter Tight](https://github.com/rsms/inter-tight) and [Newsreader](https://github.com/productiontype/Newsreader). The paper pages use [Atkinson Hyperlegible Next](https://www.brailleinstitute.org/freefont/), and add [Anybody](https://github.com/Etcetera-Type-Co/Anybody) (DOTA), [Rubik](https://github.com/googlefonts/rubik) (DABertAttn), [Besley](https://github.com/indestructible-type/Besley) (GeoFACT), [Literata](https://github.com/googlefonts/literata) (CAREF) and [Chakra Petch](https://github.com/m4rc1e/Chakra-Petch) (MARS). The numbers of the Kickstart project are set in [Chonburi](https://github.com/cadsondemak/chonburi). All are used under the SIL Open Font License (`assets/fonts/OFL.txt`).

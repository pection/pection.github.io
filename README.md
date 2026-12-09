# pection.github.io

Personal resume site of Naphat Nithisopa, live at **https://pection.github.io**.
GitHub Pages builds it with Jekyll on every push to `main`. The new version is live in about a minute.

## How to update

All content is in `_data/`. You do not need to touch any HTML.

| What changed | Edit this file |
|---|---|
| Headline, summary, email, links, highlight numbers, photo, CV PDF | `_data/profile.yml` |
| New job or new bullets | `_data/experience.yml` |
| New paper | `_data/publications.yml` |
| New project | `_data/projects.yml` |
| Skills | `_data/skills.yml` |
| Award | `_data/awards.yml` |
| Degree | `_data/education.yml` |

Then:

```bash
git add -A
git commit -m "Add <what changed>"
git push
```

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
  authors: [Naphat Nithisopa, Co-author Name]
  venue: CVPR 2027
  year: 2027
  summary: One sentence with the main result.
  links:
    - label: Paper
      url: https://...
    - label: Code
      url: https://github.com/pection/...
```

New project (in `_data/projects.yml`):

```yaml
- name: Project name
  description: What it does and the result, in one or two sentences.
  url: https://github.com/pection/...
  tags: [PyTorch, Segmentation]
```

### Photo and CV PDF

- Photo: save a square image as `assets/img/profile.jpg`, then set `photo: /assets/img/profile.jpg` in `_data/profile.yml`.
- CV PDF: open the site in Chrome, press Cmd+P, choose "Save as PDF". The print layout is a clean CV. Save it as `assets/Naphat_Nithisopa_CV.pdf`, then set `cv_pdf: /assets/Naphat_Nithisopa_CV.pdf`.

## Preview locally (optional)

Needs Docker:

```bash
./scripts/serve.sh
```

Open http://localhost:4000. The page reloads when you save a file.

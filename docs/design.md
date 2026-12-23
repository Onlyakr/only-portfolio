# Design system

The values live in `app/globals.css`. This page says how to use them.

## The idea

Someone who owns a piece of work from start to finish signs it. The signature signs the hero, then becomes the mark beside the work. It is the one personal flourish, so everything around it stays quiet.

## Principles

1. One loud thing per screen. If two things compete, make one smaller.
2. Every section has one rhythm: label, name, one line, then detail at the foot.
3. Whitespace separates. Rules appear only between rows of a list.
4. Colour comes from the work, not from the page.
5. Say what was done and what it gave. Never claim more than can be shown.

## Colour

| Token     | Light     | Dark      | Use                                |
| --------- | --------- | --------- | ---------------------------------- |
| `paper`   | `#ffffff` | `#0d0c1d` | Page background                    |
| `ink`     | `#0d0c1d` | `#f4f4f8` | Headings, main text, the signature |
| `soft`    | `#656474` | `#9b99ab` | Text that can be read second       |
| `line`    | `#dddde4` | `#33314b` | Rules between rows                 |
| `surface` | `#f1eff6` | `#1d1b31` | The area behind a picture          |

`soft` on `paper` passes WCAG AA for body text in both themes.

## Type

Newsreader for names and statements, Hanken Grotesk for everything else.

| Token          | Size at 1440 x 900 | Use                         |
| -------------- | ------------------ | --------------------------- |
| `text-display` | 111px              | The hero sentence           |
| `text-title`   | 72px               | The name of a job or a work |
| `text-lead`    | 24px               | The one line under a name   |
| `text-base`    | 18px               | All other text              |

- Sizes follow the width and the height of the window, so a section fits on one screen.
- Two weights only: regular, and semibold for labels and the current choice.
- Letters must not touch. At display size, "fi" needs extra space (see `F` in `app/page.tsx`).

## Space and layout

- Tailwind's 4px scale, plus three layout values: `--gutter`, `--bar` (top menu) and `--rail` (side menu).
- Two breakpoints: `sm` (560px) allows two columns, `side` (960px) moves the menu to the left.
- The page locks to one section at a time, whenever every section fits the window.

## Motion

- Feedback takes 100 to 200ms with `ease-out`. Colour changes are instant.
- Nothing animates because it was scrolled into view.
- There are four larger moments: the opening (blank paper is signed, then the camera dives through the A into the page, once per visit), the small signature being signed once the hero is left, the word "build", and the "No signal" screen after a minute without input.
- Under reduced motion all of them are off, and the video waits to be played.

## Later

- An assistant that answers visitors: when I graduate, what I have built, how to reach me.
- More projects as they are ready.
- A short quote from a mentor at SCG, if one is willing.
- A rewrite of the resume's words.

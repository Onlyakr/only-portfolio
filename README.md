# akrawin.com

My portfolio: one page, four sections, and a resume. Built with Next.js, React and Tailwind CSS, and hosted on Vercel.

## Run it

Needs Node.js 22 or later and pnpm.

```bash
pnpm install
pnpm dev      # http://localhost:3000
pnpm check    # formatting, lint and types
pnpm build    # production build
```

## Change it

| To change                       | Edit                                                        |
| ------------------------------- | ----------------------------------------------------------- |
| Words, links and jobs           | `lib/data.ts`                                               |
| Colours, type sizes, spacing    | `app/globals.css` (see [the design system](docs/design.md)) |
| The order or shape of a section | `app/page.tsx`                                              |
| The resume                      | `resume/resume.html`, then `pnpm resume` to write the PDF   |

`pnpm resume` needs Google Chrome. Set `CHROME_PATH` if it is not in the usual place on a Mac.

## Good to know

- The page is static and loads nothing from other sites. The security headers in `next.config.ts` enforce that. The one exception is the live Tarsomnia preview, which loads only when someone asks for it.
- That preview works only on `https://akrawin.com`, because Tarsomnia refuses to be framed anywhere else.

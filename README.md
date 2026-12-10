# Web Toolbox

Free tools that run entirely in your browser. No accounts, no uploads, no
tracking — every tool processes your data locally and nothing ever leaves
your device.

## Tools

| Tool | What it does |
| --- | --- |
| Find & Replace Text | Replace every match in a block of text, with case and regex options. |
| Base64 Encode / Decode | Convert text to and from Base64, safe for any Unicode input. |
| Sort List | Sort lines alphabetically, optionally ignoring case or dropping duplicates. |
| JSON Prettify & Minify | Format JSON with your preferred indentation, or compress it to one line. |
| CSV to JSON | Convert CSV (comma, semicolon, or tab separated) into a JSON array, with proper quote handling. |
| Random Password | Generate strong passwords with configurable length and character sets. |
| Number Base Converter | See a number at once in binary, octal, decimal, and hexadecimal. |
| Image to Base64 | Turn an image file into a Base64 data URI you can embed in HTML, CSS, or Markdown. |

## Run locally

This is a fully static site — plain HTML, CSS, and JavaScript with no build
step and no dependencies. Open `index.html` directly in a browser, or serve
the folder with any static file server, for example:

```sh
python3 -m http.server 8000
# then visit http://localhost:8000
```

Routing is hash-based (`#/tool-id`), so the site works from `file://` too and
needs no server-side configuration.

## Deployment

The site deploys to GitHub Pages as-is: push this repository to GitHub, open
**Settings → Pages**, and set the source to the `main` branch (root). All
internal links and asset references are relative, so the site works both at
the domain root and under a subpath such as `https://user.github.io/repo-name/`.

# Cadrage & Co. website

Static website for cadrageandco.com, deployed on Vercel from the `main` branch.

## Files

- `index.html`, `work.html`, `services.html`, `about.html`, `contact.html`: the five pages
- `data.js`: all project case studies, filters and partner names
- `site.css`, `site.js`: styles and behaviour
- `img/`, `vid/`: photos, posters and videos

No build step. Any change pushed to `main` goes live after Vercel redeploys.

## Hosting

Vercel project: cadrage-and-co, connected to this repo and deploying from `main`.
Domains: cadrageandco.com and www.cadrageandco.com.

## Contact form

The form on `contact.html` sends enquiries through Web3Forms (web3forms.com), using the access key in that file.
To change the receiving email, create a new access key at web3forms.com and replace the `access_key` value.

## Uploading many images or videos at once

GitHub's web uploader takes at most 100 files and 25 MB per file. For large batches, upload the site as split zip parts
named `site.zip.part00`, `site.zip.part01`, ... to the repo root. The workflow in `.github/workflows/unpack-site.yml`
joins them, unzips the files into the repo and removes the parts automatically.

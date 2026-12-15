Tailwind CSS build (replaces the cdn.tailwindcss.com script)
=============================================================

The site loads assets/css/tailwind.css. That file only contains the classes found in:
  - all root *.php pages, includes/, api/
  - assets/js/*.js and assets/js/3d/*.js
  - tools/tailwind/content/*.html (saved copies of the live blog pages)

REBUILD whenever you add or change Tailwind classes anywhere:

  cd tools/tailwind
  npm install        (first time only)
  npm run build

Then commit assets/css/tailwind.css with your change. The page adds ?v=<file time>
automatically, so browsers get the new file.

NEW BLOG ARTICLE (articles live in the database, so the builder cannot see them):
  1. Publish the article.
  2. Save its live HTML:  curl -s https://welzee.com/blog/<slug> -o content/blog-<slug>.html
  3. npm run build, check the article, commit.

COMPARE old vs new (localhost only): add ?tw=cdn to any local page URL to load
the old CDN script instead of the built file.

# NS Infrastructure Website

Static website for NS Infrastructure. The site entry point is `index.html` in this project root.

## Project files

```text
.
├── .github/workflows/deploy.yml  # Builds and deploys the site to GitHub Pages
├── index.html                    # Homepage
├── about.html
├── contact.html
├── properties.html
├── thank-you.html
├── css/style.css
├── js/                           # Page scripts and optional Firebase setup
├── data/properties.json          # Static property listings
└── admin/                        # Admin panel
```

Keep the website files at the root of the GitHub repository. Do not upload the parent `D:\INFRASTRUCTURE` folder or nest the project one level deeper.

## Deploy to GitHub Pages

The workflow in `.github/workflows/deploy.yml` publishes the required website files when you push to `main` or `master`.

1. Open this `ns-infrastructure` folder in VS Code.
2. Create a GitHub repository, then initialize and push this project from the VS Code terminal (replace the URL with your repository URL):

   ```bat
   git init -b main
   git add .
   git commit -m "Prepare website for GitHub Pages"
   git remote add origin https://github.com/USERNAME/REPOSITORY.git
   git push -u origin main
   ```

   If this folder is already connected to a Git repository, do not run `git init` or add another remote. Commit and push your changes to `main` or `master`.
3. On GitHub, open **Settings → Pages** and set **Build and deployment → Source** to **GitHub Actions**.
4. Open the **Actions** tab and wait for **Deploy static site to GitHub Pages** to finish successfully.
5. Open the Pages URL shown under **Settings → Pages**. A project site URL includes the repository name, for example `https://USERNAME.github.io/REPOSITORY/`.

The workflow publishes only the website and admin-panel files; setup documents, Firebase rules, and the Apps Script source are not included in the deployed site.

## Fixing a 404

- Check that `index.html` is at the repository root.
- Confirm Pages is set to **GitHub Actions**, not branch publishing.
- Open the exact URL shown in **Settings → Pages**; project URLs include the repository name.
- Check the latest workflow run in **Actions**. A failed or still-running deployment will not publish the latest changes.

## Optional integrations

- Google Sheets lead collection: see [GOOGLE_SHEETS_SETUP.md](./GOOGLE_SHEETS_SETUP.md).
- Firebase admin, Firestore, and Storage: see [FIREBASE_ADMIN_SETUP.md](./FIREBASE_ADMIN_SETUP.md). Admin/cloud sync requires a real Firebase Web App configuration in `js/firebase-config.js`; never put a service-account key in this website repository.

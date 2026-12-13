# Third-Party Notices

CareerIQ AI uses third-party software and may use third-party fonts, icons,
images, datasets, APIs, and other assets. Those materials are not covered by
the project's proprietary all-rights-reserved notice. Their original
copyright holders retain their rights, and their applicable licenses and
terms continue to apply.

## Known direct project dependencies

The project manifests identify the following direct dependencies. This is
not a complete inventory of every transitive dependency or bundled asset.

### Frontend (`frontend/package.json`)

- React and React DOM
- Vite
- Tailwind CSS
- `@tailwindcss/vite`
- `@vitejs/plugin-react`
- Lucide React

### Backend (`backend/requirements.txt`)

- FastAPI
- Uvicorn
- Pydantic and Pydantic Settings
- python-dotenv
- SQLAlchemy
- PyJWT
- pwdlib with Argon2 support
- python-multipart
- pypdf
- python-docx
- scikit-learn
- httpx
- pytest

## Required publication checks

Before public release:

1. Review the license field and license text for every direct dependency.
2. Generate and review a complete dependency inventory, including transitive
   packages (for example, with the package manager's license-reporting tools).
3. Preserve required copyright notices and license texts for redistributed
   packages.
4. Identify the source and license/terms for every font, icon, image, dataset,
   and other non-code asset included in the repository or app bundle.
5. Check API provider terms and dataset permissions separately; API access
   does not automatically grant redistribution rights to data or outputs.
6. Add any required notices or attribution here before release.

Do not treat this starter notice as proof that all third-party compliance
checks are complete. Package versions and their licenses should be verified
against the exact lockfiles/build artifacts used for the release.

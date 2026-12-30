# Licensing Scope — ChemSketcher Lab

## 1. First-Party Application Software (`GPL-3.0-only`)

All first-party source code, original SVG icons, stylesheets, tests, and build scripts in this repository are licensed under the **GNU General Public License, version 3 only (`GPL-3.0-only`)**, an Open Source Initiative (OSI)-approved license. See [LICENSE](LICENSE) for the full text.

## 2. NMR Reference Database & Derived Index (`nmrshiftdb2 Database License`)

In Milestone (e), the offline ¹H and ¹³C HOSE-code reference index placed under `resources/nmr-data/` will be derived solely from experimental `nmrshiftdb2` records. That derived index is **not** relicensed under GPL-3.0; it remains under the **nmrshiftdb2 Database License** (derived from ODbL 1.0 with an additional Section 4.5 clause). The unmodified license text is bundled at [resources/nmr-data/DATABASE-LICENSE.txt](resources/nmr-data/DATABASE-LICENSE.txt).

> Contains information from nmrshiftdb2 (`https://nmrshiftdb.nmr.uni-koeln.de/`), which is made available under the nmrshiftdb2 Database License (`https://nmrshiftdb.nmr.uni-koeln.de/nmrshiftdbhtml/nmrshiftdb2datalicense.txt`).

### Verification of nmrshiftdb2 Database License Section 4.5

Section 4.5 of the official `nmrshiftdb2 Database License` (fetched verbatim from `https://nmrshiftdb.nmr.uni-koeln.de/nmrshiftdbhtml/nmrshiftdb2datalicense.txt`) requires:

> "If you build a software which relies on the database, a derivative database or a produced work for its functionality, this software must be licensed under an Open Source Initiative-approved license. A software relies on the database, a derivative database or a produced work for its functionality if it cannot be used for its intended purpose without the database, a derivative database or a produced work for it functionality. This includes, but is not restricted to, NMR prediction software using the database for the prediction. The software licensed under an Open Source Initiative-approved license must be a functional piece of software useable by end-users for a purpose. A subset of your software which cannot be used for anything is not enough to satisfy this condition."

**Compliance confirmation:**
- **Section 4.5:** **Satisfied.** ChemSketcher Lab is a complete, functional end-user desktop chemical structure editor and NMR predictor released under `GPL-3.0-only`, which is an OSI-approved open source license.
- **Section 4.6(a) (Collective Databases):** Separating the GPL-3.0 application code from `resources/nmr-data/` permits distributing them together in the installer while keeping the database/index under the nmrshiftdb2 Database License.
- **Section 4.7 (Access to Derivative Databases):** In Milestone (e), the app will ship the machine-readable HOSE index together with the reproducible Python generator script (`scripts/build_nmr_index.py`), source snapshot identifier, SHA-256 checksum, and filtering rules.
- **Section 4.3 (Attribution for Outputs):** Predicted NMR panels and any exported NMR data will carry visible attribution to `nmrshiftdb2` and link/reference to the Database License.

## 3. Third-Party Software & Clean-Room Statement

See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for audited software dependencies. ChemSketcher Lab contains no ChemDraw code, icons, artwork, sample files, stylesheets, names, or branding. Proprietary fonts (such as Arial) are **not** bundled; the app references OS-installed fonts by name only.

# ChemSketcher Lab

Offline Windows desktop chemical structure editor and NMR shift predictor.

- **Application Licence:** `GPL-3.0-only` ([LICENSE](LICENSE))
- **Licensing Scope & nmrshiftdb2 Section 4.5 Verification:** [LICENSING.md](LICENSING.md)
- **Third-Party Notices:** [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)
- **Status:** **Milestone (a) complete** — shell + offline Ketcher/Indigo + offline RDKit.js + original SVG icons + licence audit + feasibility & stereochemistry tests + Windows NSIS CI workflow.

## Clean-Room Notice

ChemSketcher Lab contains no ChemDraw code, icons, artwork, sample files, stylesheets, names, or branding. All UI icons and app icons are original first-party works under GPL-3.0-only. Proprietary fonts (such as Arial) are not bundled.

## Milestone (a) Feasibility Findings (Empirical)

Tested against `indigo-ketcher@1.49.0` + `@rdkit/rdkit@2026.9.3` (`npm run test:feasibility`):

| Feature | Result | Implication |
| :--- | :--- | :--- |
| Adduct stereochemistry round-trip (`COC(=O)[C@H](CN1CCC(CC1)c1noc2cc(F)ccc12)[C@@H](O)C1=Cc2ccccc2OC1`) | **PASS** — CIP `[[4,"(R)"],[22,"(R)"]]` and InChI identical across SMILES, MOL V2000/V3000, CDXML, and KET JSON. | Safe baseline; strict CIP tests remain CI-gated. |
| Ring fill (`FillType="Solid"`, color) | **NOT supported natively** — fill color dropped on CDXML → KET; graphic dropped on KET → CDXML. | Must store in lossless `.csl.json` `overlays` + SVG layer; warn on lossy export. |
| Subscript text (`CH2Cl2`, `face="32"`) | **PASS** — preserved as Ketcher `SUBSCRIPT` inline style range and re-exported with `face="32"`. | Can reuse Ketcher's native text model; watch font-size/ACS normalization in Milestone (c). |
| Reagents above arrow (`ReactionStepObjectsAboveArrow`) | **PARTIAL (unlinked)** — text and arrow survive separately, but `<step>` semantic link is dropped in both directions. | Must bind via `.csl.json` `arrow-annotation` overlay (and warn or post-process CDXML). |

## Lossless Native Document Format

`.csl.json` stores Ketcher's KET JSON, active style preset, all `overlays` (ring fills, rich text, arrow annotations, highlights, groups), and unknown extension keys verbatim. Overlays are never dropped silently.

## Development & Verification

```bash
npm install
npm run audit:licenses
npm run typecheck
npm test
npm run build
```

Windows NSIS installer builds are executed exclusively on GitHub Actions (`windows-latest`) via [.github/workflows/ci-windows.yml](.github/workflows/ci-windows.yml).

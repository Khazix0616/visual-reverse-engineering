# VPI production suite

## Pinned multi-repository restore

Run `python -I -B restore_suite.py VPI-workbench` from the v1.1.1 bootstrap checkout. The script restores the original v1.0.0 production contract, plus the v1.1.0 S15 source and the v1.0.1 Video resolver. The original three locks and protocol files remain authoritative. Use `--offline` only for an existing verified installation.

Use `python -I -B restore_suite.py VPI-workbench --book M --workflow s15-broadcast-graphics` for a verified S15 source entry. Use `--workflow s12-title-card` to invoke the Video source resolver. The returned path is relative to the workbench. The routing layer distinguishes source availability from target validation. Use `--book P`, `--book U`, `--book M`, `--book L` or `--book E` for the corresponding registered production entry. See s15/README.md for the browser host requirements.

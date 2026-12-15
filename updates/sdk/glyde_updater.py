"""Drop-in auto-updater for Python apps (stdlib only, e.g. Glyde AI).

Usage:
    from glyde_updater import check_for_update, download_and_install
    upd = check_for_update("glyde-ai", "1.0.0", "https://yourdomain.com/updates/manifest.json")
    if upd:
        download_and_install(upd)
"""

from __future__ import annotations

import hashlib
import json
import os
import subprocess
import sys
import tempfile
import urllib.request
from typing import Any


def _is_newer(latest: str, current: str) -> bool:
    def parse(v: str) -> tuple[int, ...]:
        return tuple(int(p) for p in v.split(".") if p.isdigit())

    return parse(latest) > parse(current)


def check_for_update(app_id: str, current_version: str, manifest_url: str) -> dict[str, Any] | None:
    req = urllib.request.Request(manifest_url, headers={"User-Agent": "GlydeUpdater/1.0"})
    with urllib.request.urlopen(req, timeout=10) as resp:
        manifest = json.loads(resp.read().decode("utf-8"))
    entry = (manifest.get("apps") or {}).get(app_id)
    if not entry:
        return None
    if not _is_newer(entry["version"], current_version):
        return None
    return entry


def download_and_install(entry: dict[str, Any], exit_app: bool = True) -> str:
    fd, tmp_path = tempfile.mkstemp(prefix=f"GlydeUpdate-{entry['version']}-", suffix=".msi")
    os.close(fd)

    sha = hashlib.sha256()
    req = urllib.request.Request(entry["url"], headers={"User-Agent": "GlydeUpdater/1.0"})
    with urllib.request.urlopen(req, timeout=120) as resp, open(tmp_path, "wb") as out:
        while chunk := resp.read(1024 * 1024):
            sha.update(chunk)
            out.write(chunk)

    expected = (entry.get("sha256") or "").lower()
    if expected and sha.hexdigest().lower() != expected:
        os.remove(tmp_path)
        raise RuntimeError("Downloaded MSI failed SHA-256 verification.")

    subprocess.Popen(["msiexec.exe", "/i", tmp_path, "/passive"], close_fds=True)
    if exit_app:
        sys.exit(0)
    return tmp_path

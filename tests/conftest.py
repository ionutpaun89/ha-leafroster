"""Isolate each HA test's data, including the SQLite collection."""

import custom_components.leafroster  # noqa: F401
import pytest


@pytest.fixture(autouse=True)
def leafroster_environment(request, tmp_path, monkeypatch):
    if "hass" in request.fixturenames:
        request.getfixturevalue("enable_custom_integrations")
        hass = request.getfixturevalue("hass")
        monkeypatch.setattr(hass.config, "config_dir", str(tmp_path))

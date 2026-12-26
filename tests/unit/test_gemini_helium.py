"""Unit tests verifying gemini-helium support and 5-level thinking tiers via unittest."""

from __future__ import annotations

import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import AsyncMock, MagicMock, patch

import httpx

from aistudio_api.api.app import app
from aistudio_api.api.dependencies import get_client
from aistudio_api.application import api_service_gemini as gemini
from aistudio_api.application.chat_service import normalize_gemini_request
from aistudio_api.application.enhancements import (
    apply_flags_to_request,
    classify_model_category,
    is_chat_model,
    resolve_flags,
)
from aistudio_api.application.openai_compat import openai_request_to_gemini
from aistudio_api.config import settings
from aistudio_api.infrastructure.gateway import model_defaults
from aistudio_api.infrastructure.gateway.client import AIStudioClient, PreparedRequest
from aistudio_api.infrastructure.gateway.model_discovery import model_discovery
from aistudio_api.infrastructure.gateway.session import SessionContext
from aistudio_api.infrastructure.gateway.wire_codec import (
    _supports_long_output_capability,
)


_ISOLATED_CONFIG = """
api_keys: []
enhancements:
  model_catalog:
    disabled_categories: []
    disabled_models: []
    disabled_variants: {}
    enabled_thinking_variants: {}
    image_defaults: {}
    enabled_image_variants: {}
"""


class GeminiHeliumSupportTest(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self) -> None:
        self._tmpdir = tempfile.TemporaryDirectory()
        base = Path(self._tmpdir.name)
        self.config_file = base / "test_config.yaml"
        self.config_file.write_text(_ISOLATED_CONFIG, encoding="utf-8")
        data_dir = base / "data"
        (data_dir / "accounts").mkdir(parents=True, exist_ok=True)
        self._env_patch = patch.dict(
            os.environ,
            {
                "AISTUDIO_CONFIG_FILE": str(self.config_file),
                "AISTUDIO_DATA_DIR": str(data_dir),
                "AISTUDIO_ACCOUNTS_DIR": str(data_dir / "accounts"),
                "AISTUDIO_STATS_FILE": str(data_dir / "stats.json"),
                "AISTUDIO_ROTATOR_STATE_FILE": str(data_dir / "rotator_state.json"),
            },
        )
        self._env_patch.start()
        self._resolve_patch = patch.object(
            model_defaults, "_resolve_config_path", return_value=self.config_file
        )
        self._resolve_patch.start()
        model_defaults.invalidate_config_cache()

    async def asyncTearDown(self) -> None:
        app.dependency_overrides.clear()
        model_defaults.invalidate_config_cache()
        self._resolve_patch.stop()
        self._env_patch.stop()
        self._tmpdir.cleanup()

    def test_classification_chat_long_output_and_gemini4_guard(self) -> None:
        self.assertEqual(classify_model_category("gemini-helium"), "gemini4")
        self.assertTrue(is_chat_model("gemini-helium"))
        self.assertTrue(_supports_long_output_capability("gemini-helium"))

        # gemini-helium must NOT match is_gemini4_model so MINIMAL thinking works
        self.assertFalse(model_defaults.is_gemini4_model("gemini-helium"))
        self.assertTrue(model_defaults.is_gemini4_model("gemini-4-neon"))

        # gemini-4-neon must still reject MINIMAL
        with self.assertRaises(ValueError):
            req_neon = openai_request_to_gemini(
                {
                    "model": "gemini-4-neon",
                    "messages": [{"role": "user", "content": "hi"}],
                    "reasoning_effort": "minimal",
                },
                "gemini-4-neon",
            )
            normalize_gemini_request(req_neon, "gemini-4-neon")

    def test_helium_five_thinking_levels_and_catalog_normalization(self) -> None:
        cases = [
            ("minimal", "MINIMAL", 4),
            ("low", "LOW", 1),
            ("medium", "MEDIUM", 2),
            ("high", "HIGH", 3),
            ("extra-high", "XHIGH", 6),
            ("xhigh", "XHIGH", 6),
        ]
        for suffix, expected_str, expected_wire in cases:
            with self.subTest(suffix=suffix):
                flags = resolve_flags(model_id=f"gemini-helium-流式-{suffix}")
                self.assertEqual(flags.model_hint, "gemini-helium")
                self.assertTrue(flags.force_stream)
                self.assertEqual(flags.forced_thinking_level, expected_str)

                req = openai_request_to_gemini(
                    {
                        "model": f"gemini-helium-流式-{suffix}",
                        "messages": [{"role": "user", "content": "hi"}],
                    },
                    "gemini-helium",
                )
                applied = apply_flags_to_request(
                    req, flags, model_id="gemini-helium"
                )
                normalized = normalize_gemini_request(applied, "gemini-helium")
                self.assertIsNotNone(normalized.generation_config_overrides)
                self.assertEqual(
                    normalized.generation_config_overrides["thinking_config"],
                    [1, None, None, expected_wire],
                )

        norm = model_defaults.normalize_model_catalog(
            {
                "enabled_thinking_variants": {
                    "gemini-helium": {
                        "流式": ["minimal", "low", "medium", "high", "xhigh"]
                    }
                }
            }
        )
        self.assertEqual(
            norm["enabled_thinking_variants"]["gemini-helium"]["流式"],
            ["minimal", "low", "medium", "high", "xhigh"],
        )

    async def test_catalog_endpoints_and_quotas_thinking_levels(self) -> None:
        fake_models = [
            {
                "id": "gemini-helium",
                "displayName": "Gemini Helium",
                "thinkingLevels": [4, 1, 2, 3, 5],
            },
            {
                "id": "gemini-4-neon",
                "displayName": "Gemini Neon",
                "thinkingLevels": [1, 2, 3, 5],
            },
        ]
        mock_client = MagicMock(spec=AIStudioClient)
        mock_client.prepare_request = AsyncMock(
            return_value=PreparedRequest(
                url="https://example.test/rpc",
                headers={},
                body="[]",
                ctx=SessionContext(cookies={"SID": "synthetic_sid"}),
            )
        )
        app.dependency_overrides[get_client] = lambda: mock_client

        with (
            patch.object(settings, "api_keys", frozenset()),
            patch.object(settings, "web_password", None),
            patch.object(gemini.runtime_state, "account_service", None),
            patch.object(gemini.runtime_state, "rotator", None),
            patch.object(model_discovery, "_cached_models", fake_models),
            patch.object(model_discovery, "_last_fetched_at", 1e12),
            patch.object(model_discovery, "_is_fallback", False),
        ):
            async with httpx.AsyncClient(
                transport=httpx.ASGITransport(app=app, client=("127.0.0.1", 12345)),
                base_url="http://127.0.0.1:8080",
            ) as client:
                put_res = await client.put(
                    "/pool/model-catalog",
                    json={
                        "enabled_thinking_variants": {
                            "gemini-helium": {
                                "流式": [
                                    "minimal",
                                    "low",
                                    "medium",
                                    "high",
                                    "extra-high",
                                ]
                            }
                        }
                    },
                )
                self.assertEqual(put_res.status_code, 200)

                v1_ids = [
                    x["id"] for x in (await client.get("/v1/models")).json()["data"]
                ]
                self.assertIn("gemini-helium-流式", v1_ids)
                self.assertIn("gemini-helium-流式-minimal", v1_ids)
                self.assertIn("gemini-helium-流式-xhigh", v1_ids)

                quotas = (await client.get("/pool/model-quotas?chat_only=false")).json()
                helium_card = next(
                    m for m in quotas["models"] if m["id"] == "gemini-helium"
                )
                neon_card = next(
                    m for m in quotas["models"] if m["id"] == "gemini-4-neon"
                )
                self.assertEqual(helium_card["category"], "gemini4")
                self.assertEqual(
                    helium_card["thinking_levels"],
                    ["minimal", "low", "medium", "high", "xhigh"],
                )
                self.assertEqual(
                    neon_card["thinking_levels"],
                    ["low", "medium", "high", "xhigh"],
                )


if __name__ == "__main__":
    unittest.main()

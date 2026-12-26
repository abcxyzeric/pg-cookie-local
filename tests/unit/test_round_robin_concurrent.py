"""Unit tests for concurrent per-request round-robin dispatch."""

from __future__ import annotations

import asyncio
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from aistudio_api.api.state import runtime_state
from aistudio_api.application.account_orchestrator import ensure_active_account
from aistudio_api.application.account_rotator import AccountRotator
from aistudio_api.application.account_service import AccountService
from aistudio_api.application.api_service_gemini import _is_prepared_binding_current
from aistudio_api.config import settings
from aistudio_api.infrastructure.account.account_store import AccountStore
from aistudio_api.infrastructure.gateway.client import AIStudioClient, PreparedRequest


class RoundRobinConcurrentTest(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self) -> None:
        self._tmp = tempfile.TemporaryDirectory()
        self.tmp_dir = Path(self._tmp.name)
        self._orig_accounts_dir = settings.accounts_dir
        self._orig_persist_rotator = settings.persist_rotator
        self._orig_rotator = runtime_state.rotator
        self._orig_service = runtime_state.account_service
        self._orig_client = runtime_state.client

        settings.accounts_dir = str(self.tmp_dir / "accounts")
        settings.persist_rotator = False

        self.store = AccountStore(accounts_dir=self.tmp_dir / "accounts")
        self.service = AccountService(account_store=self.store)
        self.client = AIStudioClient()
        runtime_state.account_service = self.service
        runtime_state.client = self.client

    async def asyncTearDown(self) -> None:
        runtime_state.rotator = self._orig_rotator
        runtime_state.account_service = self._orig_service
        runtime_state.client = self._orig_client
        settings.accounts_dir = self._orig_accounts_dir
        settings.persist_rotator = self._orig_persist_rotator
        self._tmp.cleanup()

    def _add_account(self, account_id: str, tier: str = "Free", auth_user: str = "0") -> str:
        meta = self.service.save_account_from_cookies(
            name=f"Acc {account_id}",
            email=f"{account_id}@example.com",
            account_id=account_id,
            storage_state={
                "cookies": [
                    {"name": "SID", "value": f"sid-{account_id}", "domain": ".google.com", "path": "/"},
                    {"name": "SAPISID", "value": f"sapisid-{account_id}", "domain": ".google.com", "path": "/"},
                ]
            },
            tier=tier,
            auth_user=auth_user,
            cookie_id=f"cid-{account_id}",
        )
        return meta.id

    async def test_concurrent_requests_distribute_across_three_accounts(self) -> None:
        ids = [self._add_account("a"), self._add_account("b"), self._add_account("c")]
        self.service.set_active_account(ids[0])
        rotator = AccountRotator(self.store)
        runtime_state.rotator = rotator

        with (
            patch(
                "aistudio_api.infrastructure.gateway.model_defaults.get_configured_rotator_settings",
                return_value={"strategy": "round_robin"},
            ),
            patch(
                "aistudio_api.infrastructure.gateway.model_defaults.get_configured_experimental_routing",
                return_value={"enabled": False},
            ),
            patch(
                "aistudio_api.infrastructure.gateway.model_discovery.model_discovery.is_paid_model",
                return_value=False,
            ),
        ):
            contexts = await asyncio.gather(
                *[ensure_active_account(0, model="gemini-3.8-flash") for _ in range(6)]
            )

        picked_ids = [Path(ctx.auth_file).parent.name for ctx in contexts if ctx and ctx.auth_file]
        self.assertEqual(picked_ids, ["a", "b", "c", "a", "b", "c"])
        for ctx, acc_id in zip(contexts, picked_ids):
            self.assertEqual(ctx.cookies.get("SID"), f"sid-{acc_id}")
            prepared = PreparedRequest(url="u", headers={}, body="{}", model="gemini-3.8-flash", ctx=ctx)
            self.assertTrue(_is_prepared_binding_current(prepared))

    async def test_round_robin_skips_cooled_down_account(self) -> None:
        ids = [self._add_account("a"), self._add_account("b"), self._add_account("c")]
        self.service.set_active_account(ids[0])
        rotator = AccountRotator(self.store)
        rotator.record_rate_limited("b", model="gemini-3.8-flash")
        runtime_state.rotator = rotator

        with (
            patch(
                "aistudio_api.infrastructure.gateway.model_defaults.get_configured_rotator_settings",
                return_value={"strategy": "round_robin"},
            ),
            patch(
                "aistudio_api.infrastructure.gateway.model_defaults.get_configured_experimental_routing",
                return_value={"enabled": False},
            ),
            patch(
                "aistudio_api.infrastructure.gateway.model_discovery.model_discovery.is_paid_model",
                return_value=False,
            ),
        ):
            contexts = await asyncio.gather(
                *[ensure_active_account(0, model="gemini-3.8-flash") for _ in range(4)]
            )

        picked_ids = [Path(ctx.auth_file).parent.name for ctx in contexts if ctx and ctx.auth_file]
        self.assertEqual(picked_ids, ["a", "c", "a", "c"])

    async def test_round_robin_filters_paid_model_to_pro_accounts_only(self) -> None:
        self._add_account("free1", tier="Free")
        self._add_account("pro1", tier="Pro")
        self._add_account("pro2", tier="Pro")
        self.service.set_active_account("free1")
        rotator = AccountRotator(self.store)
        runtime_state.rotator = rotator

        with (
            patch(
                "aistudio_api.infrastructure.gateway.model_defaults.get_configured_rotator_settings",
                return_value={"strategy": "round_robin"},
            ),
            patch(
                "aistudio_api.infrastructure.gateway.model_defaults.get_configured_experimental_routing",
                return_value={"enabled": False},
            ),
            patch(
                "aistudio_api.infrastructure.gateway.model_discovery.model_discovery.is_paid_model",
                return_value=True,
            ),
            patch(
                "aistudio_api.infrastructure.gateway.model_discovery.model_discovery.get_required_tier",
                return_value="Pro",
            ),
            patch(
                "aistudio_api.infrastructure.gateway.model_discovery.model_discovery.get_required_tiers",
                return_value=("Pro", "Ultra", "Ultra_20X"),
            ),
        ):
            contexts = await asyncio.gather(
                *[ensure_active_account(0, model="gemini-4-neon") for _ in range(4)]
            )

        picked_ids = [Path(ctx.auth_file).parent.name for ctx in contexts if ctx and ctx.auth_file]
        self.assertEqual(picked_ids, ["pro1", "pro2", "pro1", "pro2"])

    async def test_sticky_strategy_keeps_using_single_active_account(self) -> None:
        self._add_account("a")
        self._add_account("b")
        await self.service.activate_account("a", self.client.session)
        rotator = AccountRotator(self.store)
        runtime_state.rotator = rotator

        with (
            patch(
                "aistudio_api.infrastructure.gateway.model_defaults.get_configured_rotator_settings",
                return_value={"strategy": "sticky"},
            ),
            patch(
                "aistudio_api.infrastructure.gateway.model_defaults.get_configured_experimental_routing",
                return_value={"enabled": False},
            ),
            patch(
                "aistudio_api.infrastructure.gateway.model_discovery.model_discovery.is_paid_model",
                return_value=False,
            ),
        ):
            contexts = await asyncio.gather(
                *[ensure_active_account(0, model="gemini-3.8-flash") for _ in range(4)]
            )

        picked_ids = [Path(ctx.auth_file).parent.name for ctx in contexts if ctx and ctx.auth_file]
        self.assertEqual(picked_ids, ["a", "a", "a", "a"])


if __name__ == "__main__":
    unittest.main()

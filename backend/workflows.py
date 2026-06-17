"""The quarantine lifecycle, modeled as one durable workflow per quarantine episode:
isolate every resource in parallel -> wait (durably, indefinitely) for the security
team -> restore every resource in parallel -> done. Per-resource status is tracked as
each activity completes so the UI can show which items are isolated and which aren't."""
from __future__ import annotations

import asyncio
from datetime import timedelta

from temporalio import workflow

with workflow.unsafe.imports_passed_through():
    from activities import isolate_resource, restore_resource
    from shared import QuarantineInput, Resource

ACTIVITY_TIMEOUT = timedelta(seconds=30)


@workflow.defn
class QuarantineWorkflow:
    def __init__(self) -> None:
        self.phase = "ISOLATING"
        self.unquarantine_requested = False
        # resource id -> ACTIVE | ISOLATING | ISOLATED | RESTORING
        self.resources: dict[str, str] = {}
        self.early_release_received = False
        self.early_release = False

    @workflow.run
    async def run(self, input: QuarantineInput) -> None:
        # 1. Isolate every resource in parallel; mark each isolated as it finishes.
        self.resources = {r.id: "ISOLATING" for r in input.resources}
        await asyncio.gather(*(self._isolate(r) for r in input.resources))

        self.phase = "QUARANTINED"

        # 1a. Early unquarantine of first resource
        await workflow.wait_condition(lambda: self.early_release_received or self.unquarantine_requested)

        if self.early_release:
            self.resources[input.resources[0].id] = "RESTORING"
            await workflow.execute_activity(
                restore_resource, input.resources[0], start_to_close_timeout=ACTIVITY_TIMEOUT
            )
            self.resources[input.resources[0].id] = "ACTIVE"

        # 2. Sit isolated until the security team signals they're done.
        await workflow.wait_condition(lambda: self.unquarantine_requested)

        # 3. Restore every resource in parallel; mark each active as it finishes.
        self.phase = "RESTORING"
        for rid in self.resources:
            self.resources[rid] = "RESTORING"
        await asyncio.gather(*(self._restore(r) for r in input.resources))
        self.phase = "RESTORED"

    async def _isolate(self, r: Resource) -> None:
        await workflow.execute_activity(
            isolate_resource, r, start_to_close_timeout=ACTIVITY_TIMEOUT
        )
        self.resources[r.id] = "ISOLATED"

    async def _restore(self, r: Resource) -> None:
        await workflow.execute_activity(
            restore_resource, r, start_to_close_timeout=ACTIVITY_TIMEOUT
        )
        self.resources[r.id] = "ACTIVE"

    @workflow.signal
    def unquarantine(self) -> None:
        self.unquarantine_requested = True

    @workflow.signal
    def early_release(self, early_release) -> None:
        self.early_release_received = True
        self.early_release = early_release

    @workflow.query
    def get_status(self) -> dict:
        return {"phase": self.phase, "resources": self.resources}

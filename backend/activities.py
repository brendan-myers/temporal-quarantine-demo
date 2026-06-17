"""Simulated cloud activities, one per resource. No real provisioning happens here —
each step just sleeps for a random 5-20s to simulate work of varying duration and logs
what it would have done to a real cloud resource."""
from __future__ import annotations

import asyncio
import random

from temporalio import activity

from shared import Resource


@activity.defn
async def isolate_resource(r: Resource) -> None:
    """Isolate a single resource: revoke access, cut networking, snapshot."""
    seconds = random.randint(5, 20)
    activity.logger.info(f"Isolating {r.type} {r.name} ({r.id}) — ~{seconds}s")
    await asyncio.sleep(seconds)
    activity.logger.info(f"Isolated {r.name}")


@activity.defn
async def restore_resource(r: Resource) -> None:
    """Restore a single resource: scan clean, restore networking, restore access."""
    seconds = random.randint(5, 20)
    activity.logger.info(f"Restoring {r.type} {r.name} ({r.id}) — ~{seconds}s")
    await asyncio.sleep(seconds)
    activity.logger.info(f"Restored {r.name}")

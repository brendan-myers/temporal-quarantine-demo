"""Temporal worker: polls the task queue and runs the workflow + activities."""
from __future__ import annotations

import asyncio

from temporalio.client import Client
from temporalio.worker import Worker

from activities import isolate_resource, restore_resource
from shared import TASK_QUEUE, TEMPORAL_TARGET
from workflows import QuarantineWorkflow


async def main() -> None:
    client = await Client.connect(TEMPORAL_TARGET)
    worker = Worker(
        client,
        task_queue=TASK_QUEUE,
        workflows=[QuarantineWorkflow],
        activities=[isolate_resource, restore_resource],
    )
    print(f"Worker polling {TASK_QUEUE} on {TEMPORAL_TARGET} ...")
    await worker.run()


if __name__ == "__main__":
    asyncio.run(main())

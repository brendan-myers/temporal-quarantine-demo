# Temporal Quarantine Demo

A small demo showing how **Temporal workflows** drive a security **quarantine
lifecycle** over groups of cloud infrastructure resources.

## The scenario

Cloud resources (compute, storage, networking, databases) are grouped by
project/team. The actual provisioning lifecycle lives outside this demo — here
the groups are just a static manifest (`manifests/resources.json`).

A security team can **quarantine** a group to isolate it, inspect/remediate
while it sits isolated, then **unquarantine** it when ready. Each quarantine is
one durable workflow execution:

```
isolate resources  ──▶  wait (durably, indefinitely) for unquarantine  ──▶  restore resources  ──▶  done
```

Why Temporal: the workflow survives worker/process restarts, holds the
isolated state for as long as needed at zero cost, and exposes live status —
all without a database or polling loops of our own.

- **Workflow** (`backend/workflows.py`): runs `isolate_group`, blocks on a
  `wait_condition` for the `unquarantine` **signal**, then runs `restore_group`.
  Current phase is exposed via a **query**. One workflow per group
  (`quarantine-<group-id>`), so a group can only be quarantined once at a time.
- **Activities** (`backend/activities.py`): simulated isolate/restore — they
  just log and sleep. No real cloud calls.
- **API** (`backend/api.py`): FastAPI; lists groups merged with live phase from
  Temporal, starts the workflow, and sends the signal.
- **UI** (`frontend/`): React/Vite dashboard that polls status and offers
  Quarantine / Unquarantine buttons.

## Running it

Prereqs: `temporal` CLI, Python 3, Node. One-time setup:

```bash
make install
```

Then start the four processes, each in its own terminal:

```bash
make temporal   # Temporal dev server + Web UI on http://localhost:8233
make worker     # Temporal worker
make api        # FastAPI on http://localhost:8001
make ui         # UI on http://localhost:5173
```

Open <http://localhost:5173>, click **Quarantine** on a group, watch the badge
go Isolating → Quarantined, then **Unquarantine** to watch it restore. Click
**View in Temporal** on any card to see the workflow in the Temporal Web UI.

## Try the durability story

1. Quarantine a group.
2. Kill the worker (`Ctrl-C`) while it's isolating, or while it sits quarantined.
3. Restart it (`make worker`).

The workflow resumes exactly where it left off — the isolated state and pending
restore are never lost.

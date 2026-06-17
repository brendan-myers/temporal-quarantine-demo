.PHONY: install temporal worker api ui

install:
	python3 -m venv .venv
	.venv/bin/pip install -r backend/requirements.txt
	cd frontend && npm install

temporal:
	temporal server start-dev

worker:
	cd backend && ../.venv/bin/python worker.py

api:
	cd backend && ../.venv/bin/uvicorn api:app --reload --port 8001

ui:
	cd frontend && npm run dev

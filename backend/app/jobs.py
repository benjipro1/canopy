"""Hilo de tareas periódicas: nodos desconectados, recordatorios de riego y resumen diario."""

import logging
import threading

from app.alerts import run_periodic_checks
from app.config import get_settings
from app.db import SessionLocal

log = logging.getLogger("canopy.jobs")


class Jobs:
    def __init__(self) -> None:
        self._stop = threading.Event()
        self._thread: threading.Thread | None = None

    def start(self) -> None:
        self._stop.clear()
        self._thread = threading.Thread(target=self._loop, name="canopy-jobs", daemon=True)
        self._thread.start()

    def stop(self) -> None:
        self._stop.set()

    def _loop(self) -> None:
        interval = get_settings().jobs_interval_s
        while not self._stop.wait(interval):
            with SessionLocal() as db:
                run_periodic_checks(db)


jobs = Jobs()

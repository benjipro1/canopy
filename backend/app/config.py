from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = "sqlite:///./canopy.db"
    # Firma los JWT. Sin valor por defecto: main.check_secret_key() exige una clave real al arrancar.
    secret_key: str = ""
    session_days: int = 30
    # Tailscale sin HTTPS -> False. Con `tailscale serve` (HTTPS) -> True.
    cookie_secure: bool = False

    # Usuario inicial: se crea al arrancar si no existe ninguno.
    admin_email: str | None = None
    admin_password: str | None = None

    upload_dir: Path = Path("./uploads")
    max_upload_mb: int = 15
    photo_max_side: int = 2048

    # MQTT (sin host, la ingesta de sensores queda desactivada)
    mqtt_host: str | None = None
    mqtt_port: int = 1883
    mqtt_user: str | None = None
    mqtt_password: str | None = None

    # Ambiente
    leaf_temp_offset: float = 2.0  # °C que la hoja está por debajo del aire (para el VPD)
    device_offline_after_s: int = 180  # sin lecturas por este tiempo -> desconectado

    # Alertas
    alert_sustain_s: int = 180  # tiempo fuera (o de vuelta en) rango antes de abrir (o cerrar) una alerta
    jobs_interval_s: int = 60  # cada cuánto corren las revisiones periódicas
    # Con menos luz que esto se considera "luces apagadas": el VPD no se vigila (estomas cerrados)
    lights_on_lux: float = 1000

    # Telegram (sin token, las notificaciones quedan solo en el dashboard)
    telegram_bot_token: str | None = None


@lru_cache
def get_settings() -> Settings:
    return Settings()

"""Déficit de presión de vapor (VPD) a partir de temperatura y humedad relativa."""

import math


def saturation_vapor_pressure(temp_c: float) -> float:
    """Presión de vapor de saturación en kPa (ecuación de Tetens)."""
    return 0.61078 * math.exp(17.27 * temp_c / (temp_c + 237.3))


def leaf_vpd(air_temp_c: float, rh: float, leaf_offset_c: float = 2.0) -> float:
    """VPD de la hoja en kPa.

    La hoja suele estar algo más fría que el aire (transpiración); `leaf_offset_c` es esa diferencia.
    Con offset 0 se obtiene el VPD del aire.
    """
    actual_vapor = saturation_vapor_pressure(air_temp_c) * rh / 100
    return max(0.0, saturation_vapor_pressure(air_temp_c - leaf_offset_c) - actual_vapor)

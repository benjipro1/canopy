import CanopyAPI
import SwiftUI

typealias SpaceOut = Components.Schemas.SpaceOut
typealias PlantSummary = Components.Schemas.PlantSummary
typealias ReadingOut = Components.Schemas.ReadingOut
typealias Sensor = Components.Schemas.EnvironmentSummary.SensorPayload

extension PlantSummary: @retroactive Identifiable {}

extension Components.Schemas.Stage {
    var label: String {
        switch self {
        case .germinacion: "Germinación"
        case .plantula: "Plántula"
        case .vegetativa: "Vegetativa"
        case .floracion: "Floración"
        case .secado: "Secado"
        case .finalizada: "Finalizada"
        }
    }
}

func formatted(_ value: Double?, _ unit: String, digits: Int = 1) -> String {
    value.map { $0.formatted(.number.precision(.fractionLength(digits))) + unit } ?? "—"
}

/// Temperatura, HR y VPD de la última lectura, con el estado del sensor.
struct EnvironmentSummaryView: View {
    let environment: Components.Schemas.EnvironmentSummary

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            if let reading = environment.reading {
                HStack(spacing: 16) {
                    Label(formatted(reading.temp, " °C"), systemImage: "thermometer.medium")
                    Label(formatted(reading.rh, " %", digits: 0), systemImage: "humidity")
                    Label(formatted(reading.vpd, " kPa", digits: 2), systemImage: "leaf")
                }
                .font(.subheadline.monospacedDigit())
            }
            HStack(spacing: 6) {
                SensorBadge(sensor: environment.sensor)
                if let time = environment.reading?.time {
                    Text(time, format: .relative(presentation: .named))
                }
            }
            .font(.caption)
            .foregroundStyle(.secondary)
        }
    }
}

struct SensorBadge: View {
    let sensor: Sensor?

    var body: some View {
        switch sensor {
        case .enLinea: Label("En línea", systemImage: "circle.fill").foregroundStyle(.green)
        case .sinReportar: Label("Sin reportar", systemImage: "exclamationmark.circle.fill").foregroundStyle(.orange)
        case nil: Label("Sin sensor", systemImage: "sensor")
        }
    }
}

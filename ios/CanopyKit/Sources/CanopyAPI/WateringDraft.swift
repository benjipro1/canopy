import Foundation

/// Formulario de riego rápido: textos editables, precargados con el último riego de la planta.
public struct WateringDraft: Equatable, Sendable {
    public var ecIn = ""
    public var ecRunoff = ""
    public var ph = ""
    public var note = ""

    public init(ecIn: String, ecRunoff: String, ph: String, note: String) {
        (self.ecIn, self.ecRunoff, self.ph, self.note) = (ecIn, ecRunoff, ph, note)
    }

    public init(last: Components.Schemas.WateringOut? = nil) {
        ecIn = Self.text(last?.ecIn)
        ecRunoff = Self.text(last?.ecRunoff)
        ph = Self.text(last?.phIn)
    }

    public enum Invalid: Error, Equatable, LocalizedError {
        case field(String)
        public var errorDescription: String? {
            if case .field(let name) = self { "Revisa \(name)" } else { nil }
        }
    }

    /// Cuerpo para `POST /api/plants/{id}/waterings`. Acepta coma o punto decimal; los campos vacíos van nulos.
    public func body() throws -> Components.Schemas.WateringIn {
        let trimmedNote = note.trimmingCharacters(in: .whitespacesAndNewlines)
        return .init(
            ecIn: try Self.number(ecIn, "la EC de entrada", max: 20),
            ecRunoff: try Self.number(ecRunoff, "la EC de runoff", max: 20),
            phIn: try Self.number(ph, "el pH", max: 14),
            note: trimmedNote.isEmpty ? nil : trimmedNote
        )
    }

    // Mismos límites que el backend (`EC` y `PH` en schemas.py), para avisar antes de enviar
    static func number(_ text: String, _ name: String, max: Double) throws -> Double? {
        let text = text.trimmingCharacters(in: .whitespaces).replacingOccurrences(of: ",", with: ".")
        if text.isEmpty { return nil }
        guard let value = Double(text), value >= 0, value <= max else { throw Invalid.field(name) }
        return value
    }

    static func text(_ value: Double?) -> String {
        value.map { $0.formatted(.number.precision(.fractionLength(0...2)).locale(Locale(identifier: "en_US_POSIX")).grouping(.never)) } ?? ""
    }
}

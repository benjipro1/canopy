import Foundation

/// Evento del canal en vivo (`/api/ws`).
public enum LiveEvent: Equatable, Sendable {
    /// Lectura nueva de un nodo del espacio.
    case reading(spaceID: Int?, Components.Schemas.ReadingOut)
    /// Cambió algo que conviene volver a pedir (estado de un nodo, una alerta…).
    case changed(spaceID: Int?)

    public var spaceID: Int? {
        switch self {
        case .reading(let id, _), .changed(let id): id
        }
    }

    /// `nil` si el mensaje no se entiende (se ignora).
    public init?(json: Data) {
        struct Message: Decodable {
            let type: String
            let space_id: Int?
            let reading: Components.Schemas.ReadingOut?
        }
        let decoder = JSONDecoder()
        decoder.dateDecodingStrategy = .custom { decoder in
            try FlexibleISO8601DateTranscoder().decode(decoder.singleValueContainer().decode(String.self))
        }
        guard let message = try? decoder.decode(Message.self, from: json) else { return nil }
        if message.type == "reading", let reading = message.reading {
            self = .reading(spaceID: message.space_id, reading)
        } else {
            self = .changed(spaceID: message.space_id)
        }
    }
}

public enum LiveConnection {
    /// Request del WebSocket: mismo origen que la API con `ws`/`wss`, y el token en `Authorization`.
    public static func request(baseURL: URL, token: String) -> URLRequest? {
        guard var components = URLComponents(url: baseURL, resolvingAgainstBaseURL: false) else { return nil }
        components.scheme = components.scheme == "https" ? "wss" : "ws"
        components.path = (components.path.hasSuffix("/") ? String(components.path.dropLast()) : components.path) + "/api/ws"
        guard let url = components.url else { return nil }
        var request = URLRequest(url: url)
        request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
        return request
    }

    /// Eventos hasta que se corta la conexión (termina con error) o se cancela la tarea que los consume.
    public static func events(baseURL: URL, token: String, session: URLSession = .shared) -> AsyncThrowingStream<LiveEvent, Error> {
        AsyncThrowingStream { continuation in
            guard let request = request(baseURL: baseURL, token: token) else {
                continuation.finish(throwing: URLError(.badURL))
                return
            }
            let task = session.webSocketTask(with: request)
            task.resume()
            let reader = Task {
                do {
                    while true {
                        let data: Data? = switch try await task.receive() {
                        case .string(let text): text.data(using: .utf8)
                        case .data(let data): data
                        @unknown default: nil
                        }
                        if let data, let event = LiveEvent(json: data) { continuation.yield(event) }
                    }
                } catch {
                    continuation.finish(throwing: error)
                }
            }
            continuation.onTermination = { _ in
                reader.cancel()
                task.cancel(with: .goingAway, reason: nil)
            }
        }
    }
}

import Foundation
import HTTPTypes
import OpenAPIRuntime
import OpenAPIURLSession

public enum CanopyAPI {
    /// Cliente de la API. `baseURL` es el origen del servidor (por ejemplo `https://canopy.<tailnet>.ts.net`),
    /// sin `/api`: las rutas del esquema ya lo incluyen. `token` se lee en cada request.
    public static func client(
        baseURL: URL,
        token: @escaping @Sendable () -> String? = { nil },
        transport: any ClientTransport = URLSessionTransport()
    ) -> Client {
        Client(
            serverURL: baseURL,
            configuration: Configuration(dateTranscoder: FlexibleISO8601DateTranscoder()),
            transport: transport,
            middlewares: [BearerMiddleware(token: token)]
        )
    }
}

/// El backend (Pydantic) manda fechas con microsegundos (`…:20.863123Z`) o sin fracción (`…:20Z`);
/// el transcoder por defecto solo acepta la segunda forma.
public struct FlexibleISO8601DateTranscoder: DateTranscoder {
    public init() {}

    public func encode(_ date: Date) throws -> String {
        date.formatted(.iso8601.year().month().day().time(includingFractionalSeconds: true).timeZone(separator: .omitted))
    }

    public func decode(_ string: String) throws -> Date {
        if let date = try? Date(string, strategy: .iso8601.year().month().day().time(includingFractionalSeconds: true).timeZone(separator: .omitted)) {
            return date
        }
        if let date = try? Date(string, strategy: .iso8601) {
            return date
        }
        throw DecodingError.dataCorrupted(.init(codingPath: [], debugDescription: "Fecha ISO 8601 inválida: \(string)"))
    }
}

/// Agrega `Authorization: Bearer <token>` cuando hay sesión.
struct BearerMiddleware: ClientMiddleware {
    let token: @Sendable () -> String?

    func intercept(
        _ request: HTTPRequest,
        body: HTTPBody?,
        baseURL: URL,
        operationID: String,
        next: @Sendable (HTTPRequest, HTTPBody?, URL) async throws -> (HTTPResponse, HTTPBody?)
    ) async throws -> (HTTPResponse, HTTPBody?) {
        var request = request
        if let token = token() {
            request.headerFields[.authorization] = "Bearer \(token)"
        }
        return try await next(request, body, baseURL)
    }
}

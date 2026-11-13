import Foundation
import HTTPTypes
import OpenAPIRuntime
import Testing

@testable import CanopyAPI

@Test(arguments: [
    "2026-11-13T19:45:20.863123Z",  // con microsegundos (lo normal desde Pydantic)
    "2026-11-13T19:45:20Z",  // sin fracción (fechas ingresadas a mano)
    "2026-11-13T19:45:20.863+00:00",
])
func decodesBackendDates(_ string: String) throws {
    let date = try FlexibleISO8601DateTranscoder().decode(string)
    let reference = try FlexibleISO8601DateTranscoder().decode("2026-11-13T19:45:20Z")
    #expect(abs(date.timeIntervalSince(reference)) < 1)
}

@Test func rejectsGarbageDates() {
    #expect(throws: (any Error).self) { try FlexibleISO8601DateTranscoder().decode("ayer") }
}

@Test func encodedDatesRoundTrip() throws {
    let transcoder = FlexibleISO8601DateTranscoder()
    let date = Date(timeIntervalSince1970: 1_763_063_120.5)
    #expect(try transcoder.decode(transcoder.encode(date)) == date)
}

/// Transporte falso: guarda el request y responde 200 con `{"status":"ok"}`.
final class RecordingTransport: ClientTransport, @unchecked Sendable {
    var requests: [HTTPRequest] = []

    func send(_ request: HTTPRequest, body: HTTPBody?, baseURL: URL, operationID: String) async throws
        -> (HTTPResponse, HTTPBody?)
    {
        requests.append(request)
        return (HTTPResponse(status: .ok, headerFields: [.contentType: "application/json"]), HTTPBody(#"{"status":"ok"}"#))
    }
}

@Test func sendsBearerTokenWhenLoggedIn() async throws {
    let transport = RecordingTransport()
    let url = URL(string: "http://127.0.0.1:8000")!
    _ = try await CanopyAPI.client(baseURL: url, token: { "abc" }, transport: transport).health().ok
    _ = try await CanopyAPI.client(baseURL: url, transport: transport).health().ok

    #expect(transport.requests.map(\.path) == ["/api/health", "/api/health"])
    #expect(transport.requests[0].headerFields[.authorization] == "Bearer abc")
    #expect(transport.requests[1].headerFields[.authorization] == nil)
}

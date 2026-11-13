import Foundation
import HTTPTypes
import OpenAPIRuntime
import Testing

@testable import CanopyAPI

// --- Sesión vencida ---
final class StatusTransport: ClientTransport, @unchecked Sendable {
    let status: HTTPResponse.Status
    init(_ status: HTTPResponse.Status) { self.status = status }

    func send(_ request: HTTPRequest, body: HTTPBody?, baseURL: URL, operationID: String) async throws
        -> (HTTPResponse, HTTPBody?)
    {
        (HTTPResponse(status: status, headerFields: [.contentType: "application/json"]), HTTPBody(#"{"detail":"x"}"#))
    }
}

final class Counter: @unchecked Sendable { var value = 0 }

@Test func unauthorizedResponseEndsSession() async throws {
    let url = URL(string: "http://127.0.0.1:8000")!
    let calls = Counter()
    let client = CanopyAPI.client(baseURL: url, token: { "vencido" }, onUnauthorized: { calls.value += 1 }, transport: StatusTransport(.unauthorized))
    _ = try await client.listSpaces()
    #expect(calls.value == 1)

    // Sin token (login fallido) no hay sesión que cerrar
    let anon = CanopyAPI.client(baseURL: url, onUnauthorized: { calls.value += 1 }, transport: StatusTransport(.unauthorized))
    _ = try await anon.health()
    #expect(calls.value == 1)
}

// --- Canal en vivo ---
@Test(arguments: [
    ("http://127.0.0.1:8000", "ws://127.0.0.1:8000/api/ws"),
    ("https://canopy.example.ts.net/", "wss://canopy.example.ts.net/api/ws"),
    ("https://example.com/canopy", "wss://example.com/canopy/api/ws"),
])
func webSocketRequest(base: String, expected: String) throws {
    let request = try #require(LiveConnection.request(baseURL: URL(string: base)!, token: "abc"))
    #expect(request.url?.absoluteString == expected)
    #expect(request.value(forHTTPHeaderField: "Authorization") == "Bearer abc")
}

@Test func decodesReadingEvent() throws {
    let json = #"""
    {"type": "reading", "space_id": 3,
     "reading": {"time": "2026-11-13T19:45:20.863123Z", "temp": 24.5, "rh": 60.0, "lux": null, "vpd": 1.12},
     "device": {"id": 1, "device_id": "nodo-1", "online": true}}
    """#
    let event = try #require(LiveEvent(json: Data(json.utf8)))
    guard case .reading(let spaceID, let reading) = event else { Issue.record("esperaba lectura"); return }
    #expect(spaceID == 3)
    #expect(reading.temp == 24.5 && reading.rh == 60 && reading.lux == nil && reading.vpd == 1.12)
}

@Test func otherEventsAskToReload() {
    #expect(LiveEvent(json: Data(#"{"type": "alert", "space_id": 2}"#.utf8)) == .changed(spaceID: 2))
    #expect(LiveEvent(json: Data(#"{"type": "notifications"}"#.utf8))?.spaceID == nil)
    #expect(LiveEvent(json: Data("no-json".utf8)) == nil)
}

// --- Riego rápido ---
@Test func draftPrefillsFromLastWatering() {
    let last = Components.Schemas.WateringOut(
        id: 1, plantId: 1, at: .now, volumeMl: 500, ecIn: 1.8, ecRunoff: 2.25, phIn: 6, phRunoff: 6.4, note: "anterior"
    )
    let draft = WateringDraft(last: last)
    #expect(draft == WateringDraft(ecIn: "1.8", ecRunoff: "2.25", ph: "6", note: ""))
    #expect(WateringDraft() == WateringDraft(ecIn: "", ecRunoff: "", ph: "", note: ""))
}

@Test func draftBodyAcceptsCommaAndBlanks() throws {
    let body = try WateringDraft(ecIn: "1,9", ecRunoff: " ", ph: "6.1", note: "  con enzimas ").body()
    #expect(body.ecIn == 1.9 && body.ecRunoff == nil && body.phIn == 6.1)
    #expect(body.note == "con enzimas")
    #expect(try WateringDraft().body().note == nil)
}

@Test(arguments: [
    WateringDraft(ecIn: "abc", ecRunoff: "", ph: "", note: ""),
    WateringDraft(ecIn: "", ecRunoff: "25", ph: "", note: ""),
    WateringDraft(ecIn: "", ecRunoff: "", ph: "15", note: ""),
    WateringDraft(ecIn: "-1", ecRunoff: "", ph: "", note: ""),
])
func draftRejectsOutOfRange(_ draft: WateringDraft) {
    #expect(throws: WateringDraft.Invalid.self) { try draft.body() }
}

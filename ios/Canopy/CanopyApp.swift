import CanopyAPI
import OpenAPIRuntime
import SwiftUI

@main
struct CanopyApp: App {
    var body: some Scene {
        WindowGroup {
            RootView()
        }
    }
}

/// Sin token muestra el login; con token, los espacios. Un 401 en cualquier request cierra la sesión.
struct RootView: View {
    @AppStorage("serverURL") private var serverURL = Session.defaultServerURL
    @State private var session = Session()

    var body: some View {
        if let token = session.token, let url = URL(string: serverURL) {
            SpacesView()
                .environment(session)
                .environment(\.api, API(baseURL: url, token: token) { [session] in
                    Task { @MainActor in session.signOut() }
                })
        } else {
            LoginView()
                .environment(session)
        }
    }
}

@MainActor @Observable
final class Session {
    // En el simulador, 127.0.0.1 es la Mac (backend con `uvicorn` en el puerto 8000)
    static let defaultServerURL = "http://127.0.0.1:8000"

    private(set) var token: String? = Keychain.read()

    func signIn(token: String) {
        Keychain.save(token)
        self.token = token
    }

    func signOut() {
        Keychain.delete()
        token = nil
    }
}

/// Lo que las pantallas necesitan para hablar con el servidor.
struct API: Sendable {
    let baseURL: URL
    let token: String
    let client: Client

    init(baseURL: URL, token: String, onUnauthorized: @escaping @Sendable () -> Void) {
        self.baseURL = baseURL
        self.token = token
        client = CanopyAPI.client(baseURL: baseURL, token: { token }, onUnauthorized: onUnauthorized)
    }
}

extension EnvironmentValues {
    @Entry var api: API?
}

/// Mensaje legible de un error de red o del cliente generado.
func describe(_ error: any Error) -> String {
    (error as? ClientError)?.underlyingError.localizedDescription ?? error.localizedDescription
}

import CanopyAPI
import OpenAPIRuntime
import SwiftUI

/// Pantalla provisional del esqueleto (CANOPY-68): comprueba que la app llega al backend con el cliente generado.
/// El login y los espacios vienen en CANOPY-71.
struct ConnectionView: View {
    // En el simulador, 127.0.0.1 es la Mac (backend con `uvicorn` en el puerto 8000)
    @AppStorage("serverURL") private var serverURL = "http://127.0.0.1:8000"
    @State private var status: Status = .idle

    enum Status: Equatable {
        case idle, checking, ok
        case failed(String)
    }

    var body: some View {
        NavigationStack {
            Form {
                Section("Servidor") {
                    TextField("https://canopy.<tailnet>.ts.net", text: $serverURL)
                        .keyboardType(.URL)
                        .textContentType(.URL)
                        .textInputAutocapitalization(.never)
                        .autocorrectionDisabled()
                    Button("Probar conexión", action: check)
                        .disabled(status == .checking)
                }
                Section {
                    statusLabel
                }
            }
            .navigationTitle("Canopy")
        }
    }

    @ViewBuilder private var statusLabel: some View {
        switch status {
        case .idle:
            Text("Sin probar").foregroundStyle(.secondary)
        case .checking:
            ProgressView()
        case .ok:
            Label("Conectado", systemImage: "checkmark.circle.fill").foregroundStyle(.green)
        case .failed(let message):
            Label(message, systemImage: "xmark.octagon.fill").foregroundStyle(.red)
        }
    }

    private func check() {
        guard let url = URL(string: serverURL.trimmingCharacters(in: .whitespaces)), url.scheme != nil else {
            status = .failed("URL inválida")
            return
        }
        status = .checking
        Task {
            do {
                _ = try await CanopyAPI.client(baseURL: url).health().ok
                status = .ok
            } catch let error as ClientError {
                // ClientError describe toda la request; el error de red de fondo ya viene traducido por iOS
                status = .failed(error.underlyingError.localizedDescription)
            } catch {
                status = .failed(error.localizedDescription)
            }
        }
    }
}

#Preview {
    ConnectionView()
}

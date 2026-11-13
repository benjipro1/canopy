import CanopyAPI
import SwiftUI

struct LoginView: View {
    @Environment(Session.self) private var session
    @AppStorage("serverURL") private var serverURL = Session.defaultServerURL
    @State private var email = ""
    @State private var password = ""
    @State private var error: String?
    @State private var busy = false

    var body: some View {
        NavigationStack {
            Form {
                Section("Servidor") {
                    TextField("https://canopy.<tailnet>.ts.net", text: $serverURL)
                        .keyboardType(.URL)
                        .textContentType(.URL)
                        .textInputAutocapitalization(.never)
                        .autocorrectionDisabled()
                }
                Section("Cuenta") {
                    TextField("Correo", text: $email)
                        .keyboardType(.emailAddress)
                        .textContentType(.username)
                        .textInputAutocapitalization(.never)
                        .autocorrectionDisabled()
                    SecureField("Contraseña", text: $password)
                        .textContentType(.password)
                        .onSubmit { Task { await login() } }
                }
                Section {
                    Button {
                        Task { await login() }
                    } label: {
                        if busy { ProgressView() } else { Text("Entrar") }
                    }
                    .disabled(busy || email.isEmpty || password.isEmpty)
                } footer: {
                    if let error { Text(error).foregroundStyle(.red) }
                }
            }
            .navigationTitle("Canopy")
        }
    }

    private func login() async {
        guard let url = URL(string: serverURL.trimmingCharacters(in: .whitespaces)), url.scheme != nil else {
            error = "URL del servidor inválida"
            return
        }
        busy = true
        defer { busy = false }
        do {
            let body = Components.Schemas.LoginIn(email: email.trimmingCharacters(in: .whitespaces), password: password)
            switch try await CanopyAPI.client(baseURL: url).token(body: .json(body)) {
            case .ok(let response):
                serverURL = url.absoluteString
                session.signIn(token: try response.body.json.accessToken)
            case .undocumented(statusCode: 401, _):
                error = "Correo o contraseña incorrectos"
            case .undocumented(statusCode: 429, _):
                error = "Demasiados intentos; espera un momento"
            case .unprocessableContent:
                error = "Revisa el correo y la contraseña"
            case .undocumented(let status, _):
                error = "El servidor respondió \(status)"
            }
        } catch {
            self.error = describe(error)
        }
    }
}

#Preview {
    LoginView().environment(Session())
}

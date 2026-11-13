import CanopyAPI
import SwiftUI

struct SpacesView: View {
    @Environment(\.api) private var api
    @Environment(Session.self) private var session
    @State private var spaces: [SpaceOut]?
    @State private var error: String?

    var body: some View {
        NavigationStack {
            List {
                if let error {
                    Text(error).foregroundStyle(.red)
                }
                ForEach(spaces ?? [], id: \.id) { space in
                    NavigationLink(value: space.id) {
                        VStack(alignment: .leading, spacing: 6) {
                            HStack {
                                Text(space.name).font(.headline)
                                Spacer()
                                if space.activeAlerts ?? 0 > 0 {
                                    Label("\(space.activeAlerts ?? 0)", systemImage: "exclamationmark.triangle.fill")
                                        .font(.caption)
                                        .foregroundStyle(.orange)
                                }
                            }
                            Text("\(space.stage.label) · \(space.plantCount ?? 0) \(space.plantCount == 1 ? "planta" : "plantas")")
                                .font(.caption)
                                .foregroundStyle(.secondary)
                            EnvironmentSummaryView(environment: space.environment)
                        }
                        .padding(.vertical, 2)
                    }
                }
            }
            .overlay {
                if spaces?.isEmpty == true {
                    ContentUnavailableView("Sin espacios", systemImage: "leaf", description: Text("Créalos desde la web."))
                } else if spaces == nil, error == nil {
                    ProgressView()
                }
            }
            .navigationTitle("Espacios")
            .navigationDestination(for: Int.self) { SpaceDetailView(spaceID: $0) }
            .toolbar {
                Button("Cerrar sesión", systemImage: "rectangle.portrait.and.arrow.right", action: session.signOut)
            }
            .refreshable { await load() }
            .task { await load() }
        }
    }

    private func load() async {
        guard let api else { return }
        do {
            spaces = try await api.client.listSpaces().ok.body.json
            error = nil
        } catch {
            self.error = describe(error)
        }
    }
}

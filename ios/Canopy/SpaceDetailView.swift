import CanopyAPI
import SwiftUI

struct SpaceDetailView: View {
    let spaceID: Int
    @Environment(\.api) private var api
    @State private var space: Components.Schemas.SpaceDetail?
    @State private var alerts: [Components.Schemas.AlertOut] = []
    @State private var error: String?
    @State private var watering: PlantSummary?

    var body: some View {
        List {
            if let error {
                Text(error).foregroundStyle(.red)
            }
            if let space {
                Section("Ambiente") {
                    EnvironmentSummaryView(environment: space.environment)
                }
                if !alerts.isEmpty {
                    Section("Alertas activas") {
                        ForEach(alerts, id: \.id) { alert in
                            VStack(alignment: .leading, spacing: 2) {
                                Label(alert.title, systemImage: "exclamationmark.triangle.fill")
                                    .foregroundStyle(.orange)
                                Text(alert.detail).font(.subheadline).foregroundStyle(.secondary)
                            }
                        }
                    }
                }
                Section {
                    ForEach(space.plants, id: \.id) { plant in
                        Button {
                            watering = plant
                        } label: {
                            PlantRow(plant: plant)
                        }
                        .tint(.primary)
                    }
                    if space.plants.isEmpty {
                        Text("Sin plantas activas").foregroundStyle(.secondary)
                    }
                } header: {
                    Text("Plantas")
                } footer: {
                    if !space.plants.isEmpty { Text("Toca una planta para registrar un riego.") }
                }
            }
        }
        .overlay {
            if space == nil, error == nil { ProgressView() }
        }
        .navigationTitle(space?.name ?? "")
        .refreshable { await load() }
        .task { await load() }
        .task { await listen() }
        .sheet(item: $watering) { plant in
            WateringSheet(plant: plant) { Task { await load() } }
        }
    }

    private func load() async {
        guard let api else { return }
        do {
            async let detail = api.client.readSpace(path: .init(spaceId: spaceID))
            async let active = api.client.listAlerts(query: .init(spaceId: spaceID, active: true))
            space = try await detail.ok.body.json
            alerts = try await active.ok.body.json
            error = nil
        } catch {
            self.error = describe(error)
        }
    }

    /// Ambiente en vivo: aplica las lecturas nuevas y recarga si cambia un nodo o una alerta.
    /// Si se corta, reintenta a los pocos segundos y recarga lo que se haya perdido.
    private func listen() async {
        guard let api else { return }
        var reconnecting = false
        while !Task.isCancelled {
            if reconnecting { await load() }
            do {
                for try await event in LiveConnection.events(baseURL: api.baseURL, token: api.token)
                where event.spaceID == spaceID {
                    switch event {
                    case .reading(_, let reading):
                        space?.environment = .init(reading: reading, sensor: .enLinea)
                    case .changed:
                        await load()
                    }
                }
            } catch {}
            reconnecting = true
            try? await Task.sleep(for: .seconds(3))
        }
    }
}

struct PlantRow: View {
    let plant: PlantSummary

    var body: some View {
        VStack(alignment: .leading, spacing: 2) {
            HStack {
                Text("#\(plant.number) \(plant.strain)").font(.headline)
                if let phenotype = plant.phenotype { Text(phenotype).foregroundStyle(.secondary) }
                Spacer()
                Image(systemName: "drop.fill").foregroundStyle(.blue)
            }
            Text(plant.stage.label).font(.caption).foregroundStyle(.secondary)
            if let last = plant.lastWatering {
                (Text("Último riego ") + Text(last.at, format: .relative(presentation: .named))
                    + Text(" · EC \(formatted(last.ecIn, "", digits: 2)) · pH \(formatted(last.phIn, ""))"))
                    .font(.caption)
                    .foregroundStyle(.secondary)
            } else {
                Text("Sin riegos").font(.caption).foregroundStyle(.secondary)
            }
        }
    }
}

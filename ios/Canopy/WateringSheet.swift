import CanopyAPI
import SwiftUI

/// Riego rápido de una planta, precargado con su último riego.
struct WateringSheet: View {
    let plant: PlantSummary
    let onSaved: () -> Void
    @Environment(\.api) private var api
    @Environment(\.dismiss) private var dismiss
    @State private var draft: WateringDraft
    @State private var error: String?
    @State private var saving = false

    init(plant: PlantSummary, onSaved: @escaping () -> Void) {
        self.plant = plant
        self.onSaved = onSaved
        _draft = State(initialValue: WateringDraft(last: plant.lastWatering))
    }

    var body: some View {
        NavigationStack {
            Form {
                Section {
                    field("EC entrada", text: $draft.ecIn, unit: "mS/cm")
                    field("EC runoff", text: $draft.ecRunoff, unit: "mS/cm")
                    field("pH", text: $draft.ph, unit: "")
                } footer: {
                    if let last = plant.lastWatering {
                        Text("Valores del riego del \(last.at.formatted(date: .abbreviated, time: .shortened))")
                    }
                }
                Section("Nota") {
                    TextField("Opcional", text: $draft.note, axis: .vertical)
                }
                if let error {
                    Text(error).foregroundStyle(.red)
                }
            }
            .navigationTitle("Riego #\(plant.number)")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancelar") { dismiss() }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Guardar") { Task { await save() } }.disabled(saving)
                }
            }
        }
    }

    private func field(_ label: String, text: Binding<String>, unit: String) -> some View {
        LabeledContent(label) {
            HStack {
                TextField("—", text: text)
                    .keyboardType(.decimalPad)
                    .multilineTextAlignment(.trailing)
                Text(unit).foregroundStyle(.secondary)
            }
        }
    }

    private func save() async {
        guard let api else { return }
        saving = true
        defer { saving = false }
        do {
            let body = try draft.body()
            _ = try await api.client.createWatering(path: .init(plantId: plant.id), body: .json(body)).created
            onSaved()
            dismiss()
        } catch {
            self.error = describe(error)
        }
    }
}

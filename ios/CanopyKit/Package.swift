// swift-tools-version: 6.0
import PackageDescription

// Cliente de la API de Canopy, generado desde Sources/CanopyAPI/openapi.json
// (actualizarlo con ios/scripts/update-openapi.sh cuando cambie el backend).
let package = Package(
    name: "CanopyKit",
    platforms: [.iOS(.v17), .macOS(.v14)],
    products: [
        .library(name: "CanopyAPI", targets: ["CanopyAPI"]),
    ],
    dependencies: [
        .package(url: "https://github.com/apple/swift-openapi-generator", from: "1.6.0"),
        .package(url: "https://github.com/apple/swift-openapi-runtime", from: "1.7.0"),
        .package(url: "https://github.com/apple/swift-openapi-urlsession", from: "1.0.2"),
    ],
    targets: [
        .target(
            name: "CanopyAPI",
            dependencies: [
                .product(name: "OpenAPIRuntime", package: "swift-openapi-runtime"),
                .product(name: "OpenAPIURLSession", package: "swift-openapi-urlsession"),
            ],
            plugins: [.plugin(name: "OpenAPIGenerator", package: "swift-openapi-generator")]
        ),
        .testTarget(name: "CanopyAPITests", dependencies: ["CanopyAPI"]),
    ]
)

import SwiftUI

// 1. THE ENTRY POINT (Fixed the blank screen/launch issue)
@main
struct ExposureCheatSheetApp: App {
    var body: some Scene {
        WindowGroup {
            ContentView()
                .preferredColorScheme(.dark)
        }
    }
}

// 2. THE CALCULATION ENGINE
struct ExposureEngine {
    static let standardScale: [Double] = [
        1.0, 1.1, 1.2, 1.4, 1.6, 1.8, 2.0, 2.2, 2.5, 2.8, 3.2, 3.5, 4.0, 4.5, 5.0, 5.6, 6.3, 7.1, 8.0, 9.0, 10, 11, 13, 14, 16, 18, 20, 22
    ]
    
    static func findNearest(to value: Double) -> Double {
        standardScale.min(by: { abs($0 - value) < abs($1 - value) }) ?? 2.8
    }
    
    static func calculateOffset(base: Double, stops: Double) -> Double {
        // 1 stop = multiply/divide by sqrt(2)
        let result = base * pow(pow(2.0, 0.5), stops)
        return (result * 10).rounded() / 10.0
    }
}

// 3. THE MAIN VIEW
struct ContentView: View {
    @State private var inputString: String = "2.8"
    @State private var baseTStop: Double = 2.8
    
    var body: some View {
        NavigationView {
            ZStack {
                Color(red: 0.05, green: 0.05, blue: 0.07).ignoresSafeArea()
                
                ScrollView {
                    VStack(spacing: 25) {
                        // ЗАГОЛОВОК И МЕСТО ПОД ЛОГОТИП
                        VStack(spacing: 10) {
                            // Плейсхолдер для логотипа (замените на Image("krassnyi") позже)
                            RoundedRectangle(cornerRadius: 12)
                                .fill(Color.white.opacity(0.05))
                                .frame(width: 220, height: 70)
                                .overlay(
                                    Text("LOGO AREA")
                                        .font(.system(size: 10, weight: .bold))
                                        .foregroundColor(.white.opacity(0.2))
                                )
                            
                            VStack(spacing: 4) {
                                Text("ШПАРГАЛКА ЭКСПОНОМЕТРА")
                                    .font(.system(size: 10, weight: .black)).tracking(4)
                                    .foregroundColor(Color(red: 0.85, green: 0.65, blue: 0.35))
                                Text("Световая справка")
                                    .font(.system(size: 20, weight: .bold))
                                    .foregroundColor(.white)
                            }
                        }
                        .padding(.top, 5)
                        
                        // Input Card
                        VStack(spacing: 12) {
                            Text("БАЗОВАЯ T-ДИАФРАГМА")
                                .font(.system(size: 12, weight: .bold)).tracking(2)
                                .foregroundColor(.gray)
                            
                            HStack {
                                Text("T").font(.system(size: 40, weight: .light, design: .monospaced)).foregroundColor(Color(red: 0.85, green: 0.65, blue: 0.35))
                                TextField("2.8", text: $inputString)
                                    .keyboardType(.decimalPad)
                                    .font(.system(size: 50, weight: .bold, design: .monospaced))
                                    .onChange(of: inputString) { newValue in
                                        if let val = Double(newValue) { baseTStop = ExposureEngine.findNearest(to: val) }
                                    }
                            }
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 20)
                            .background(Color.white.opacity(0.05))
                            .cornerRadius(20)
                        }
                        .padding(.horizontal)

                        // Lighting Schemes
                        LightingSchemeCard(title: "Мягкий коммерческий", base: baseTStop, fill: -1, bkg: -1, back: 1, prac: 1, note: "Чистый, обволакивающий свет с мягкими тенями.")
                        LightingSchemeCard(title: "Драматичный", base: baseTStop, fill: -2, bkg: -1, back: 1, prac: 2, note: "Высокий контраст. Глубокие тени на заполняющей стороне.")
                        LightingSchemeCard(title: "Высокий ключ", base: baseTStop, fill: -0.33, bkg: 1, back: 0.33, prac: 0.33, note: "Яркий, воздушный и оптимистичный. Минимальные тени.")
                        
                        // Footer
                        VStack(alignment: .leading, spacing: 10) {
                            Text("КАК ЭТО РАБОТАЕТ").font(.caption.bold()).foregroundColor(Color(red: 0.85, green: 0.65, blue: 0.35))
                            Text("Расчеты используют логику 1/3 стопа. 1 полный стоп — это 3 шага. T3.0 -1 стоп ≈ T2.1.").font(.caption).foregroundColor(.gray)
                        }
                        .padding()
                    }
                }
            }
            .navigationTitle("Экспозиция")
            .navigationBarTitleDisplayMode(.inline)
        }
    }
}

struct LightingSchemeCard: View {
    let title: String
    let base: Double
    let fill: Double; let bkg: Double; let back: Double; let prac: Double; let note: String
    
    var body: some View {
        VStack(alignment: .leading, spacing: 15) {
            Text(title.uppercased()).font(.system(size: 14, weight: .black)).tracking(1).foregroundColor(Color(red: 0.85, green: 0.65, blue: 0.35))
            
            VStack(spacing: 8) {
                Row(label: "Ключевой свет", val: base, highlight: true)
                Row(label: "Заполняющий свет", val: ExposureEngine.calculateOffset(base: base, stops: fill))
                Row(label: "Фон", val: ExposureEngine.calculateOffset(base: base, stops: bkg))
                Row(label: "Контровой свет", val: ExposureEngine.calculateOffset(base: base, stops: back))
                Row(label: "Практикал", val: ExposureEngine.calculateOffset(base: base, stops: prac))
            }
            
            Text(note).font(.caption).italic().foregroundColor(.gray)
        }
        .padding(20).background(Color(red: 0.12, green: 0.12, blue: 0.15)).cornerRadius(18).padding(.horizontal)
    }
}

struct Row: View {
    let label: String; let val: Double; var highlight: Bool = false
    var body: some View {
        HStack {
            Text(label).foregroundColor(highlight ? .white : .gray)
            Spacer()
            Text("T\(String(format: "%.1f", val))").font(.system(.body, design: .monospaced)).bold().foregroundColor(highlight ? Color(red: 0.85, green: 0.65, blue: 0.35) : .white)
        }
    }
}

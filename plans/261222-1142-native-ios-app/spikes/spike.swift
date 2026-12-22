import Foundation
import JavaScriptCore

let path = CommandLine.arguments[1]
let source = try String(contentsOfFile: path, encoding: .utf8)
let t0 = Date()
let ctx = JSContext()!
ctx.exceptionHandler = { _, e in print("JS EXCEPTION:", e?.toString() ?? "?") }
ctx.evaluateScript(source)
let t1 = Date()
func js(_ code: String) -> String { ctx.evaluateScript(code)?.toString() ?? "nil" }
print("load ms:", Int(t1.timeIntervalSince(t0) * 1000))
print("exports:", js("Object.keys(VanVuiEngine).length"))
print("stages:", js("VanVuiEngine.getCurriculumStages().length"), "sgk:", js("VanVuiEngine.getSgkFullLessons().length"), "letters:", js("VanVuiEngine.getLetterCatalog().length"), "rimes:", js("VanVuiEngine.getRimeCatalog().length"), "stories:", js("VanVuiEngine.getStoryTales().length"))
print("spell:", js("JSON.stringify(VanVuiEngine.spellSyllable('nghiêng'))").prefix(400))
print("blend:", js("JSON.stringify(VanVuiEngine.blendSyllable('c','e','ngang'))").prefix(300))
let t2 = Date()
let ex = js("JSON.stringify(VanVuiEngine.generateLessonExercises(VanVuiEngine.getCurriculumStages()[0].lessons[0], []))")
print("exercises ms:", Int(Date().timeIntervalSince(t2) * 1000), "bytes:", ex.count)
print("kinds:", js("VanVuiEngine.generateLessonExercises(VanVuiEngine.getCurriculumStages()[0].lessons[0], []).map(e=>e.kind).join(',')"))
print("fnsig:", js("VanVuiEngine.generateLessonExercises.length + '/' + VanVuiEngine.computeNextMastery.length"))
let t3 = Date()
let all = js("JSON.stringify({stages:VanVuiEngine.getCurriculumStages(),sgk:VanVuiEngine.getSgkFullLessons(),letters:VanVuiEngine.getLetterCatalog(),rimes:VanVuiEngine.getRimeCatalog(),stories:VanVuiEngine.getStoryTales(),readings:VanVuiEngine.getReadingPassages()})")
print("catalog json ms:", Int(Date().timeIntervalSince(t3) * 1000), "bytes:", all.count)

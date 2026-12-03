// Pruebas de los cálculos del entrenamiento. Corren con el ejecutor nativo de Node (sin dependencias):
//   npm test
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildExerciseHistory,
  calculateSessionVolume,
  calculateTotalVolume,
  detectPersonalRecord,
  formatDuration,
  getConvertedWeight,
  isStreakExpired,
  isValidSet,
} from "../src/utils/workoutCalculations.ts";
import { authErrorKey } from "../src/utils/authErrors.ts";
import { getSetTypeLabel } from "../src/utils/setTypes.ts";

const close = (a: number, b: number, eps = 0.01) => assert.ok(Math.abs(a - b) < eps, `${a} ≈ ${b}`);

describe("getConvertedWeight", () => {
  it("convierte lb a kg en sistema métrico y kg a lb en imperial", () => {
    close(getConvertedWeight(100, "lbs", "metric"), 45.36);
    close(getConvertedWeight(100, "kg", "imperial"), 220.46);
  });
  it("no convierte si la unidad ya coincide", () => {
    assert.equal(getConvertedWeight(80, "kg", "metric"), 80);
    assert.equal(getConvertedWeight("80", "lbs", "imperial"), 80);
  });
  it("peso corporal suma el peso del usuario", () => {
    assert.equal(getConvertedWeight(10, "bodyweight", "metric", 70), 80);
    assert.equal(getConvertedWeight(0, "bodyweight", "metric", "70"), 70);
  });
  it("barras, discos y distancias no cuentan como peso", () => {
    for (const unit of ["bars", "plates", "km", "mi"]) assert.equal(getConvertedWeight(9, unit, "metric"), 0);
  });
});

describe("volumen", () => {
  const session = {
    exercises: [
      {
        sets: [
          { completed: true, weight: 100, weightUnit: "kg", reps: 5 }, // 500
          { completed: true, weight: 0, weightUnit: "bodyweight", reps: 10 }, // 70 * 10 = 700
          { completed: false, weight: 100, weightUnit: "kg", reps: 5 }, // no cuenta
          { completed: true, weight: 8, weightUnit: "bars", reps: 12 }, // barras: 0
        ],
      },
    ],
  };
  it("calculateSessionVolume suma solo series completadas", () => {
    assert.equal(calculateSessionVolume(session, "metric", 70), 1200);
  });
  it("calculateTotalVolume suma varias sesiones", () => {
    assert.equal(calculateTotalVolume([session, session], "metric", 70), 2400);
  });
  it("sin datos devuelve 0", () => {
    assert.equal(calculateSessionVolume(null, "metric"), 0);
    assert.equal(calculateTotalVolume(undefined as any, "metric"), 0);
  });
});

describe("isValidSet", () => {
  it("exige estar completada y tener repeticiones", () => {
    assert.equal(isValidSet({ completed: true, reps: 12 }), true);
    assert.equal(isValidSet({ completed: true, reps: "8" }), true);
    assert.equal(isValidSet({ completed: true, reps: 0 }), false);
    assert.equal(isValidSet({ completed: false, reps: 10 }), false);
    assert.equal(isValidSet({ completed: true }), false);
  });
});

describe("formatDuration", () => {
  it("redondea hacia arriba a minutos", () => {
    assert.equal(formatDuration(0), 0);
    assert.equal(formatDuration(61), 2);
    assert.equal(formatDuration(3600), 60);
  });
});

describe("isStreakExpired (misma regla que el trigger)", () => {
  const d = (s: string) => new Date(`${s}T12:00:00`); // 2026-11-30 es lunes
  it("sigue viva dentro de la semana siguiente", () => {
    assert.equal(isStreakExpired(null, d("2026-11-30")), false);
    assert.equal(isStreakExpired(d("2026-11-30").toISOString(), d("2026-11-30")), false);
    assert.equal(isStreakExpired(d("2026-11-23").toISOString(), d("2026-12-06")), false);
    assert.equal(isStreakExpired(d("2026-11-29").toISOString(), d("2026-12-06")), false);
  });
  it("se pierde si pasa una semana completa sin entrenar", () => {
    assert.equal(isStreakExpired(d("2026-11-29").toISOString(), d("2026-12-07")), true);
    assert.equal(isStreakExpired(d("2026-11-16").toISOString(), d("2026-11-30")), true);
  });
});

describe("buildExerciseHistory", () => {
  const history = [
    {
      completedAt: "2026-11-01T10:00:00Z",
      exercises: [{ exerciseDetails: { id: "bench" }, sets: [{ weight: 60, weightUnit: "kg", reps: 10, completed: true }] }],
    },
    {
      completedAt: "2026-11-08T10:00:00Z",
      exercises: [{ exerciseDetails: { id: "bench" }, sets: [{ weight: 70, weightUnit: "kg", reps: 8, completed: true }] }],
    },
    {
      completedAt: "2026-11-09T10:00:00Z",
      exercises: [{ exerciseDetails: { id: "squat" }, sets: [{ weight: 100, weightUnit: "kg", reps: 5, completed: true }] }],
    },
  ];
  it("toma solo el ejercicio pedido, más reciente primero", () => {
    const h = buildExerciseHistory(history, "bench", "metric", "70");
    assert.ok(h);
    assert.equal(h.recentSessions.length, 2);
    assert.equal(h.maxWeight, 70);
    assert.ok(new Date(h.recentSessions[0].date) > new Date(h.recentSessions[1].date));
  });
  it("muestra calentamientos en la sesión pero no cuentan para el récord", () => {
    const h = buildExerciseHistory(
      [{ completedAt: "2026-11-10T10:00:00Z", exercises: [{ exerciseDetails: { id: "row" }, sets: [
        { type: "warmup", weight: 200, weightUnit: "kg", reps: 5, completed: true },
        { weight: 50, weightUnit: "kg", reps: 10, completed: true },
      ] }] }],
      "row", "metric",
    );
    assert.ok(h);
    assert.equal(h.recentSessions[0].sets.length, 2);
    assert.equal(h.maxWeight, 50);
    assert.equal(h.maxVolumeConverted, 500);
  });
  it("una sesión solo de calentamiento aparece, pero no da récord a la siguiente serie", () => {
    const h = buildExerciseHistory(
      [{ completedAt: "2026-12-02T10:00:00Z", exercises: [{ exerciseDetails: { id: "row" }, sets: [
        { type: "warmup", weight: 20, weightUnit: "kg", reps: 15, completed: true },
      ] }] }],
      "row", "metric",
    );
    assert.ok(h);
    assert.equal(h.recentSessions[0].sets[0].type, "warmup");
    assert.equal(detectPersonalRecord({ weight: 40, reps: 10, weightUnit: "kg" }, h, [], "metric"), null);
  });
  it("devuelve null si nunca se hizo el ejercicio", () => {
    assert.equal(buildExerciseHistory(history, "deadlift", "metric"), null);
    assert.equal(buildExerciseHistory([], "bench", "metric"), null);
  });
});

describe("detectPersonalRecord", () => {
  const history = { maxWeightConverted: 80, maxVolumeConverted: 800 }; // mejor: 80 kg, 80x10
  it("récord de peso si supera el máximo histórico", () => {
    assert.deepEqual(detectPersonalRecord({ weight: 85, reps: 3, weightUnit: "kg" }, history, [], "metric"), { weight: true, volume: false });
  });
  it("récord de volumen si no supera el peso pero sí peso × reps", () => {
    assert.deepEqual(detectPersonalRecord({ weight: 80, reps: 12, weightUnit: "kg" }, history, [], "metric"), { weight: false, volume: true });
  });
  it("no es récord si iguala o queda abajo", () => {
    assert.equal(detectPersonalRecord({ weight: 80, reps: 10, weightUnit: "kg" }, history, [], "metric"), null);
    assert.equal(detectPersonalRecord({ weight: 70, reps: 5, weightUnit: "kg" }, history, [], "metric"), null);
  });
  it("una serie puede romper ambos récords a la vez", () => {
    // 90 kg > 80 kg y 90 × 10 = 900 > 800
    assert.deepEqual(detectPersonalRecord({ weight: 90, reps: 10, weightUnit: "kg" }, history, [], "metric"), { weight: true, volume: true });
  });
  it("cuenta las series ya hechas en este entrenamiento", () => {
    const done = [{ weight: 90, reps: 2, weightUnit: "kg", completed: true }];
    assert.equal(detectPersonalRecord({ weight: 85, reps: 3, weightUnit: "kg" }, history, done, "metric"), null);
  });
  it("convierte unidades (lb contra récord en kg)", () => {
    // 200 lb ≈ 90.7 kg > 80 kg
    assert.deepEqual(detectPersonalRecord({ weight: 200, reps: 1, weightUnit: "lbs" }, history, [], "metric"), { weight: true, volume: false });
  });
  it("sin historial, sin reps o con barras no hay récord", () => {
    assert.equal(detectPersonalRecord({ weight: 100, reps: 5, weightUnit: "kg" }, null, [], "metric"), null);
    assert.equal(detectPersonalRecord({ weight: 100, reps: 0, weightUnit: "kg" }, history, [], "metric"), null);
    assert.equal(detectPersonalRecord({ weight: 20, reps: 5, weightUnit: "bars" }, history, [], "metric"), null);
  });
});

describe("volumen con peso corporal guardado", () => {
  it("usa el peso guardado en la serie (bwUserWeight) aunque no se pase el actual", () => {
    const s = { exercises: [{ sets: [{ completed: true, weight: 0, weightUnit: "bodyweight", reps: 20, bwUserWeight: "70" }] }] };
    assert.equal(calculateSessionVolume(s, "metric"), 1400);
    assert.equal(calculateSessionVolume(s, "metric", 90), 1400); // el de ese día manda
  });
  it("sin peso guardado usa el del perfil, como antes", () => {
    const s = { exercises: [{ sets: [{ completed: true, weight: 0, weightUnit: "bodyweight", reps: 20 }] }] };
    assert.equal(calculateSessionVolume(s, "metric", 70), 1400);
  });
});

describe("authErrorKey (errores de Supabase traducidos)", () => {
  it("mapea por código y por mensaje conocido", () => {
    assert.equal(authErrorKey({ code: "invalid_credentials" }), "alerts.invalidCredentials");
    assert.equal(authErrorKey({ message: "Invalid login credentials" }), "alerts.invalidCredentials");
    assert.equal(authErrorKey({ message: "User already registered" }), "alerts.userAlreadyRegistered");
    assert.equal(authErrorKey({ code: "email_not_confirmed" }), "errors.emailNotConfirmed");
    assert.equal(authErrorKey({ code: "otp_expired" }), "alerts.invalidOtpCode");
    assert.equal(authErrorKey({ status: 429, message: "x" }), "errors.tooManyRequests");
    assert.equal(authErrorKey({ name: "AuthRetryableFetchError" }), "errors.networkFailed");
  });
  it("cualquier otro error muestra el mensaje genérico, nunca el texto en inglés", () => {
    assert.equal(authErrorKey({ message: "duplicate key value violates unique constraint" }), "errors.unexpected");
    assert.equal(authErrorKey(null), "errors.unexpected");
  });
});

describe("getSetTypeLabel", () => {
  const sets = [{ type: "warmup" }, { type: "normal" }, {}, { type: "dropset" }, { type: "normal" }];
  it("letra para series especiales", () => {
    assert.equal(getSetTypeLabel("warmup", 0, sets), "W");
    assert.equal(getSetTypeLabel("dropset", 3, sets), "D");
    assert.equal(getSetTypeLabel("topset", 0), "T");
    assert.equal(getSetTypeLabel("backoff", 0), "B");
  });
  it("las normales se numeran sin contar las especiales", () => {
    assert.equal(getSetTypeLabel("normal", 1, sets), "1");
    assert.equal(getSetTypeLabel(undefined, 2, sets), "2");
    assert.equal(getSetTypeLabel("normal", 4, sets), "3");
  });
});

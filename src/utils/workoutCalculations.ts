/**
 * Funciones para cálculos relacionados con el entrenamiento, como conversión de peso, cálculo de volumen total y formato de duración.
 * @param itemWeight
 * @param unit
 * @param system
 * @param userWeight
 * @returns
 */
export const getConvertedWeight = (
  itemWeight: number | string,
  unit: string,
  system: "metric" | "imperial" | string,
  userWeight: number | string = 0,
) => {
  if (unit === "bars" || unit === "plates" || unit === "km" || unit === "mi")
    return 0;

  let w = Number(itemWeight) || 0;
  const uW = Number(userWeight) || 0;

  if (unit === "bodyweight") {
    w += uW;
  } else {
    if (system === "metric" && unit === "lbs") w = w * 0.453592;
    if (system === "imperial" && unit === "kg") w = w * 2.20462;
  }
  return w;
};

/** Peso corporal de una serie: el guardado ese día (bwUserWeight) o, si no existe, el actual del perfil. */
const setUserWeight = (set: any, fallback: number | string) => set?.bwUserWeight || fallback;

export const calculateTotalVolume = (
  userHistory: any[],
  measurementSystem: string,
  userWeight: number | string = 0,
) => {
  let total = 0;
  userHistory?.forEach((session: any) => {
    session.exercises?.forEach((ex: any) => {
      ex.sets?.forEach((set: any) => {
        if (set.completed) {
          const w = getConvertedWeight(
            set.weight,
            set.weightUnit,
            measurementSystem,
            setUserWeight(set, userWeight),
          );
          total += w * (Number(set.reps) || 0);
        }
      });
    });
  });
  return Math.round(total);
};

/**
 * Calcula el volumen total de una sesión específica, sumando el peso levantado en cada set completado
 * @param session
 * @param measurementSystem
 * @returns
 */
export const calculateSessionVolume = (
  session: any,
  system: "metric" | "imperial" | string,
  userWeight: number | string = 0,
) => {
  let totalVolume = 0;
  if (!session?.exercises) return 0;

  session.exercises.forEach((ex: any) => {
    ex.sets?.forEach((set: any) => {
      if (set.completed) {
        const w = getConvertedWeight(
          set.weight,
          set.weightUnit,
          system,
          setUserWeight(set, userWeight),
        );
        totalVolume += w * (set.reps || 0);
      }
    });
  });
  return Math.round(totalVolume);
};

/** Una serie cuenta solo si se marcó como completada y tiene repeticiones (o minutos en cardio). */
export const isValidSet = (set: { completed?: boolean; reps?: number | string }) =>
  !!set.completed && Number(set.reps) > 0;

/** Más de esto abierto casi siempre es un entrenamiento olvidado. */
export const LONG_WORKOUT_SECONDS = 5 * 60 * 60;

/**
 * Convierte la duración dada en segundos a minutos, redondeando hacia arriba
 * @param seconds
 * @returns
 */
export const formatDuration = (seconds: number) => {
  if (!seconds) return 0;
  return Math.ceil(seconds / 60);
};

/**
 * Historial de un ejercicio a partir del historial del usuario: últimas sesiones, récords de peso y volumen,
 * y datos para la gráfica. Lo usan el botón ANTERIOR del entrenamiento y el progreso en los detalles del ejercicio.
 */
export const buildExerciseHistory = (
  userHistory: any[] | undefined,
  globalExerciseId: string,
  measurementSystem: string,
  userWeightString?: string,
): any => {
  if (!userHistory || userHistory.length === 0) return null;

  const sortedHistory = [...userHistory].sort((a, b) => {
    const dateA = new Date(a.completedAt || 0).getTime();
    const dateB = new Date(b.completedAt || 0).getTime();
    return dateB - dateA;
  });

  const sessions: any[] = [];
  let maxWeight = 0;
  let maxWeightConverted = 0;
  let maxWeightUnit = "";
  let maxWeightSet: any = null;

  let maxVolume = 0;
  let maxVolumeConverted = 0;
  let maxVolumeUnit = "";
  let maxVolumeSets: any[] = [];

  let maxBars = 0;
  let maxPlates = 0;

  for (const session of sortedHistory) {
    const pastExercise = session.exercises?.find(
      (ex: any) => ex.exerciseDetails?.id === globalExerciseId,
    );

    if (pastExercise && pastExercise.sets && pastExercise.sets.length > 0) {
      const loggedSets = pastExercise.sets.filter(
        (s: any) => s.weight > 0 || s.reps > 0 || s.weightUnit === "bodyweight"
      );
      // Los calentamientos se muestran en la lista, pero no cuentan para récords ni gráfica.
      const completedSets = loggedSets.filter((s: any) => s.type !== "warmup");

      if (loggedSets.length > 0) {
        let sessionMaxWeight = 0;

        let inferredUnit = measurementSystem === "metric" ? "kg" : "lbs";
        session.exercises?.forEach((e: any) => {
          e.sets?.forEach((st: any) => {
            if (st.weightUnit === "kg" || st.weightUnit === "lbs") {
              inferredUnit = st.weightUnit;
            }
          });
        });

        completedSets.forEach((s: any) => {
          if (s.weightUnit === "bars") {
            if (s.weight > maxBars) maxBars = s.weight;
          } else if (s.weightUnit === "plates") {
            if (s.weight > maxPlates) maxPlates = s.weight;
          } else if (s.weightUnit !== "km" && s.weightUnit !== "mi") {
            const effectiveUnit = s.weightUnit === "bodyweight" ? (s.bwUnit || inferredUnit) : s.weightUnit;
            const effectiveUserWeight = s.bwUserWeight || userWeightString;
            const convertedWeight = getConvertedWeight(s.weight, effectiveUnit, measurementSystem, effectiveUserWeight);

            const trueWeight = s.weightUnit === "bodyweight" ? (Number(s.weight) + Number(effectiveUserWeight || 0)) : s.weight;
            const trueUnit = s.weightUnit === "bodyweight" ? (s.bwUnit || inferredUnit) : s.weightUnit;

            if (convertedWeight > sessionMaxWeight) sessionMaxWeight = convertedWeight;

            if (convertedWeight > maxWeightConverted) {
              maxWeightConverted = convertedWeight;
              maxWeight = trueWeight;
              maxWeightUnit = trueUnit;
              maxWeightSet = s;
            }

            // Calcular volumen de ESTA serie individual
            const setVolume = trueWeight * s.reps;
            const setVolumeConverted = convertedWeight * s.reps;

            if (setVolumeConverted > maxVolumeConverted) {
              maxVolumeConverted = setVolumeConverted;
              maxVolume = setVolume;
              maxVolumeUnit = trueUnit;
              maxVolumeSets = [s];
            }
          } else if (s.weightUnit === "km" || s.weightUnit === "mi") {
            // For cardio
            if (s.weight > maxWeight) {
              maxWeight = s.weight;
              maxWeightUnit = s.weightUnit;
              maxWeightSet = s;
            }
          }
        });

        sessions.push({
          date: session.completedAt,
          routineName: session.routineName,
          sets: loggedSets,
          maxWeight: sessionMaxWeight,
        });
      }
    }
  }

  if (sessions.length === 0) return null;

  return {
    recentSessions: sessions.slice(0, 5),
    maxWeight,
    maxWeightUnit: maxWeightUnit || (measurementSystem === "metric" ? "kg" : "lbs"),
    maxWeightSet,
    maxWeightConverted,
    maxVolumeConverted,
    maxVolume,
    maxVolumeUnit: maxVolumeUnit || (measurementSystem === "metric" ? "kg" : "lbs"),
    maxVolumeSets,
    maxBars,
    maxPlates,
    chartData: sessions.slice(0, 15).reverse().filter(s => s.maxWeight > 0).map(s => ({ date: s.date, weight: s.maxWeight })),
  };
};

/**
 * Misma regla que el trigger update_streak_and_achievements: la racha se pierde
 * si pasó más de una semana de calendario (lunes a domingo) sin entrenar.
 */
export const isStreakExpired = (lastWorkoutDate: string | null, now = new Date()) => {
  if (!lastWorkoutDate) return false;
  const weekStart = (d: Date) => {
    const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
    return x;
  };
  const weeks = Math.round((weekStart(now).getTime() - weekStart(new Date(lastWorkoutDate)).getTime()) / 604800000);
  return weeks > 1;
};

/**
 * ¿Qué récords personales rompe la serie que se acaba de completar (peso, volumen o ambos)? Compara contra el historial y contra las
 * series ya completadas en este entrenamiento (en el sistema de medida del usuario).
 * Solo kg/lbs/peso corporal; la primera vez que se hace un ejercicio no cuenta como récord.
 */
export const detectPersonalRecord = (
  set: { weight?: number | string; reps?: number | string; weightUnit?: string },
  history: { maxWeightConverted?: number; maxVolumeConverted?: number } | null,
  sessionSets: { weight?: number | string; reps?: number | string; weightUnit?: string; completed?: boolean }[],
  measurementSystem: string,
  userWeight: number | string = 0,
): { weight: boolean; volume: boolean } | null => {
  if (!history || !set.weightUnit || !["kg", "lbs", "bodyweight"].includes(set.weightUnit)) return null;
  // Sin una marca previa con peso (p. ej. solo calentamientos) no hay récord que romper.
  if (!history.maxWeightConverted && !history.maxVolumeConverted) return null;
  const reps = Number(set.reps) || 0;
  if (reps <= 0) return null;

  const conv = (s: { weight?: number | string; weightUnit?: string }) =>
    getConvertedWeight(s.weight ?? 0, s.weightUnit || "kg", measurementSystem, userWeight);

  let bestWeight = history.maxWeightConverted || 0;
  let bestVolume = history.maxVolumeConverted || 0;
  for (const s of sessionSets) {
    if (!s.completed || !["kg", "lbs", "bodyweight"].includes(s.weightUnit || "")) continue;
    bestWeight = Math.max(bestWeight, conv(s));
    bestVolume = Math.max(bestVolume, conv(s) * (Number(s.reps) || 0));
  }

  // Una serie puede romper ambos récords a la vez (p. ej. más peso y más peso × reps).
  const w = conv(set);
  const result = { weight: w > bestWeight + 0.001, volume: w * reps > bestVolume + 0.001 };
  return result.weight || result.volume ? result : null;
};

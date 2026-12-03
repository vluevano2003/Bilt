/**
 * Tipos de serie (calentamiento, dropset, top set, back off): etiqueta y colores compartidos
 * por el entrenamiento activo, el editor de rutinas y los desgloses de rutina/historial.
 */

/** "W", "D", "T", "B" para series especiales; las normales se numeran sin contar las especiales. */
export const getSetTypeLabel = (type: string | undefined, index: number, sets?: { type?: string }[]) => {
  switch (type) {
    case "warmup": return "W";
    case "dropset": return "D";
    case "topset": return "T";
    case "backoff": return "B";
  }
  if (!sets) return (index + 1).toString();
  let normalCount = 0;
  for (let i = 0; i <= index; i++) {
    const t = sets[i]?.type;
    if (!t || t === "normal") normalCount++;
  }
  return normalCount.toString();
};

export const getSetTypeColor = (type: string | undefined, defaultColor: string) => {
  switch (type) {
    case "warmup": return "#F59E0B"; // ámbar
    case "dropset": return "#3B82F6"; // azul
    case "topset": return "#EF4444"; // rojo
    case "backoff": return "#10B981"; // verde
    default: return defaultColor;
  }
};

export const getSetTypeBackground = (type: string | undefined, isDarkMode = true) => {
  const a = isDarkMode ? 0.05 : 0.1;
  switch (type) {
    case "warmup": return `rgba(245, 158, 11, ${a})`;
    case "dropset": return `rgba(59, 130, 246, ${a})`;
    case "topset": return `rgba(239, 68, 68, ${a})`;
    case "backoff": return `rgba(16, 185, 129, ${a})`;
    default: return isDarkMode ? "rgba(255, 255, 255, 0.03)" : "rgba(0, 0, 0, 0.03)";
  }
};

/** Series especiales tienen insignia de color; las normales, número sobre fondo neutro. */
export const isSpecialSetType = (type: string | undefined) => !!type && type !== "normal";

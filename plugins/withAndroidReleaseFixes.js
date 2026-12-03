// Re-aplica los ajustes de android/ que se pierden al correr `expo prebuild`.
// Las contraseñas de firma viven en ~/.gradle/gradle.properties (nunca en el repo).
const {
  withAndroidManifest,
  withAppBuildGradle,
  withGradleProperties,
  withDangerousMod,
  AndroidConfig,
} = require("expo/config-plugins");
const fs = require("fs");
const path = require("path");

const NOTIFEE_SERVICE = "app.notifee.core.ForegroundService";

// notifee declara su servicio como "shortService" (Android 14 lo mata a los ~3 min);
// el cronómetro de entrenamiento necesita "dataSync".
const withNotifeeDataSync = (config) =>
  withAndroidManifest(config, (cfg) => {
    const manifest = cfg.modResults.manifest;
    manifest.$["xmlns:tools"] = "http://schemas.android.com/tools";
    const app = AndroidConfig.Manifest.getMainApplicationOrThrow(cfg.modResults);
    app.service = (app.service || []).filter((s) => s.$["android:name"] !== NOTIFEE_SERVICE);
    app.service.push({
      $: {
        "android:name": NOTIFEE_SERVICE,
        "android:exported": "false",
        "android:foregroundServiceType": "dataSync",
        "tools:replace": "android:foregroundServiceType",
      },
    });
    return cfg;
  });

const withReleaseSigning = (config) =>
  withAppBuildGradle(config, (cfg) => {
    let g = cfg.modResults.contents;
    if (!g.includes("MYAPP_UPLOAD_STORE_FILE")) {
      g = g.replace(
        /signingConfigs\s*\{/,
        `signingConfigs {
        release {
            if (project.hasProperty('MYAPP_UPLOAD_STORE_FILE')) {
                storeFile file(MYAPP_UPLOAD_STORE_FILE)
                storePassword MYAPP_UPLOAD_STORE_PASSWORD
                keyAlias MYAPP_UPLOAD_KEY_ALIAS
                keyPassword MYAPP_UPLOAD_KEY_PASSWORD
            }
        }`
      );
      // Solo el signingConfig del buildType release (el último del archivo).
      const i = g.lastIndexOf("signingConfig signingConfigs.debug");
      g = g.slice(0, i) + "signingConfig signingConfigs.release" + g.slice(i + "signingConfig signingConfigs.debug".length);
    }
    cfg.modResults.contents = g;
    return cfg;
  });

const withR8 = (config) =>
  withGradleProperties(config, (cfg) => {
    for (const key of ["android.enableMinifyInReleaseBuilds", "android.enableShrinkResourcesInReleaseBuilds"]) {
      cfg.modResults = cfg.modResults.filter((p) => p.key !== key);
      cfg.modResults.push({ type: "property", key, value: "true" });
    }
    return cfg;
  });

// El canal de la alarma pide "beep" por nombre; sin esto R8 (shrinkResources) borra el sonido.
const withKeepBeep = (config) =>
  withDangerousMod(config, [
    "android",
    (cfg) => {
      const dir = path.join(cfg.modRequest.platformProjectRoot, "app/src/main/res/raw");
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(
        path.join(dir, "keep.xml"),
        '<?xml version="1.0" encoding="utf-8"?>\n<resources xmlns:tools="http://schemas.android.com/tools" tools:keep="@raw/beep" />\n'
      );
      return cfg;
    },
  ]);

module.exports = (config) =>
  withKeepBeep(withR8(withReleaseSigning(withNotifeeDataSync(config))));

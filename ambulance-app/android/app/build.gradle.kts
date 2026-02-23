import java.io.File
import java.util.Properties

plugins {
    id("com.android.application")
    id("kotlin-android")
    // The Flutter Gradle Plugin must be applied after the Android and Kotlin Gradle plugins.
    id("dev.flutter.flutter-gradle-plugin")
}

val localProperties = Properties().apply {
    val file = rootProject.file("local.properties")
    if (file.exists()) {
        file.inputStream().use { load(it) }
    }
}

fun readDotEnvValue(file: File, key: String): String? {
    if (!file.exists()) return null
    val pattern = Regex("^\\s*${Regex.escape(key)}\\s*=\\s*(.*)\\s*$")

    for (rawLine in file.readLines()) {
        val line = rawLine.trim()
        if (line.isEmpty() || line.startsWith("#")) continue

        val match = pattern.find(rawLine) ?: continue
        val value = match.groupValues[1].trim().trim('"', '\'')
        if (value.isNotEmpty()) return value
    }
    return null
}

fun nonBlank(value: String?): String? = value?.trim()?.takeIf { it.isNotEmpty() }

val mapsApiKey =
    nonBlank(localProperties.getProperty("MAPS_API_KEY"))
        ?: nonBlank(System.getenv("MAPS_API_KEY"))
        ?: nonBlank(readDotEnvValue(rootProject.file("../../backend/.env"), "GOOGLE_MAPS_ANDROID_API_KEY"))
        ?: ""

if (mapsApiKey.isBlank()) {
    logger.warn(
        "MAPS_API_KEY missing. Set MAPS_API_KEY in android/local.properties or " +
            "GOOGLE_MAPS_ANDROID_API_KEY in backend/.env."
    )
}

android {
    namespace = "com.example.ambulance_app"
    compileSdk = flutter.compileSdkVersion
    ndkVersion = "27.0.12077973"

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_11
        targetCompatibility = JavaVersion.VERSION_11
    }

    kotlinOptions {
        jvmTarget = JavaVersion.VERSION_11.toString()
    }

    defaultConfig {
        // TODO: Specify your own unique Application ID (https://developer.android.com/studio/build/application-id.html).
        applicationId = "com.example.ambulance_app"
        // You can update the following values to match your application needs.
        // For more information, see: https://flutter.dev/to/review-gradle-config.
        minSdk = flutter.minSdkVersion
        targetSdk = flutter.targetSdkVersion
        versionCode = flutter.versionCode
        versionName = flutter.versionName

        manifestPlaceholders["MAPS_API_KEY"] = mapsApiKey
    }

    buildTypes {
        release {
            // TODO: Add your own signing config for the release build.
            // Signing with the debug keys for now, so `flutter run --release` works.
            signingConfig = signingConfigs.getByName("debug")
        }
    }
}

flutter {
    source = "../.."
}

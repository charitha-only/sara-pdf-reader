import java.util.Properties
import java.security.KeyStore
import java.security.MessageDigest
import org.gradle.api.tasks.compile.JavaCompile

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    // The Flutter Gradle Plugin must be applied after the Android and Kotlin Gradle plugins.
    id("dev.flutter.flutter-gradle-plugin")
}

val releaseProperties = Properties()
val releasePropertiesFile = rootProject.file("key.properties")
if (releasePropertiesFile.exists()) releasePropertiesFile.inputStream().use { releaseProperties.load(it) }
val releaseStore = releaseProperties.getProperty("storeFile")?.let { file(it) }
val releaseFingerprint = if (releaseStore != null && releaseStore.exists()) {
    val store = KeyStore.getInstance("PKCS12")
    releaseStore.inputStream().use { store.load(it, releaseProperties.getProperty("storePassword").toCharArray()) }
    MessageDigest.getInstance("SHA-256")
        .digest(store.getCertificate(releaseProperties.getProperty("keyAlias")).encoded)
        .joinToString("") { ((it.toInt() and 255) + 256).toString(16).substring(1) }
} else ""

dependencies {
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.documentfile:documentfile:1.0.1")
}

android {
    buildFeatures { buildConfig = true }
    namespace = "app.pageflow.reader"
    compileSdk = flutter.compileSdkVersion
    ndkVersion = flutter.ndkVersion

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    defaultConfig {
        applicationId = "app.pageflow.reader"
        // Minimum Android 8.0 (API 26) for adaptive icons and modern PDFium/WebView APIs.
        minSdk = 26
        targetSdk = flutter.targetSdkVersion
        versionCode = flutter.versionCode
        // Public release label matched with pubspec.yaml (2.5.0+31).
        versionName = "v2.5"
        buildConfigField("String", "RELEASE_CERT_SHA256", "\"$releaseFingerprint\"")
    }

    signingConfigs {
        create("protectedRelease") {
            if (releaseStore != null) {
                storeFile = releaseStore
                storeType = "PKCS12"
                storePassword = releaseProperties.getProperty("storePassword")
                keyPassword = releaseProperties.getProperty("keyPassword")
                keyAlias = releaseProperties.getProperty("keyAlias")
            }
        }
    }

    buildTypes {
        release {
            signingConfig = signingConfigs.getByName("protectedRelease")
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
        }
    }
}

kotlin {
    compilerOptions {
        jvmTarget = org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17
    }
}

flutter {
    source = "../.."
}

dependencies {
    implementation("org.apache.poi:poi-scratchpad:5.5.1")
    implementation("xerces:xercesImpl:2.12.2") { exclude(group = "xml-apis", module = "xml-apis") }
    implementation(files("libs/xml-dom-compat.jar"))
}

// This Flutter SDK generates a direct reference to the debug-only integration
// plugin even for release builds. Make that one optional registration reflective.
tasks.withType<JavaCompile>().configureEach {
    if (name.contains("Release")) {
        doFirst {
            val registrant = file("src/main/java/io/flutter/plugins/GeneratedPluginRegistrant.java")
            if (registrant.exists()) {
                val text = registrant.readText().replace(
                    "new dev.flutter.plugins.integration_test.IntegrationTestPlugin()",
                    "(io.flutter.embedding.engine.plugins.FlutterPlugin) Class.forName(\"dev.flutter.plugins.integration_test.IntegrationTestPlugin\").getDeclaredConstructor().newInstance()"
                )
                registrant.writeText(text)
            }
        }
    }
}


import groovy.json.JsonSlurper
import java.net.URLEncoder

// Ein Projekt, zehn Apps: Jede App aus ../../apps.json wird eine eigene Variante mit eigenem Paketnamen.
// Die App öffnet ihre Seite auf app.manualai.org im Vollbild (Trusted Web Activity).
plugins { id("com.android.application") }

@Suppress("UNCHECKED_CAST")
val config = JsonSlurper().parse(file("../../apps.json"), "UTF-8") as Map<String, Any>
val origin = config["origin"] as String
@Suppress("UNCHECKED_CAST")
val apps = config["apps"] as List<Map<String, Any>>
val keystore: String? = System.getenv("ANDROID_KEYSTORE_FILE")

android {
    namespace = "org.manualai.handyapp"
    compileSdk = 36

    defaultConfig {
        minSdk = 26
        targetSdk = 36
        // Google Play verlangt bei jedem Hochladen eine höhere Nummer.
        versionCode = (System.getenv("VERSION_CODE") ?: "1").toInt()
        versionName = System.getenv("VERSION_NAME") ?: "1.0"
        manifestPlaceholders["host"] = origin.removePrefix("https://")
    }

    buildFeatures { resValues = true }

    flavorDimensions += "app"
    productFlavors {
        for (app in apps) {
            create(app["icon"] as String) {
                val folder = app["folder"] as String
                dimension = "app"
                applicationId = app["package"] as String
                manifestPlaceholders["pathPrefix"] = "/$folder/"
                resValue("string", "app_name", app["name"] as String)
                resValue("string", "launcher_name", app["shortName"] as String)
                resValue("string", "launch_url", "$origin/${URLEncoder.encode(folder, "UTF-8")}/")
                resValue("color", "bar", app["theme"] as String)
                resValue("color", "splash", app["background"] as String)
            }
        }
    }

    // Der Schlüssel zum Hochladen liegt nie im Repo. Ohne ihn entsteht ein unsigniertes Paket.
    signingConfigs {
        if (keystore != null) create("upload") {
            storeFile = file(keystore)
            storePassword = System.getenv("ANDROID_KEYSTORE_PASSWORD")
            keyAlias = System.getenv("ANDROID_KEY_ALIAS")
            keyPassword = System.getenv("ANDROID_KEY_PASSWORD")
        }
    }
    buildTypes {
        release {
            isMinifyEnabled = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"))
            if (keystore != null) signingConfig = signingConfigs.getByName("upload")
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

dependencies { implementation("com.google.androidbrowserhelper:androidbrowserhelper:2.8.0") }

package com.nist.app

import android.app.Activity
import android.content.Context
import android.hardware.biometrics.BiometricManager
import android.hardware.biometrics.BiometricPrompt
import android.os.Build
import android.os.CancellationSignal
import android.util.Base64
import com.facebook.react.TurboReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.module.annotations.ReactModule
import com.facebook.react.module.model.ReactModuleInfo
import com.facebook.react.module.model.ReactModuleInfoProvider
import java.security.SecureRandom
import javax.crypto.SecretKeyFactory
import javax.crypto.spec.PBEKeySpec

/**
 * Native bridge for the optional app lock («قفل برنامه»).
 *
 * - The PIN itself never crosses into storage: JS asks this module for a
 *   salted PBKDF2 hash and stores only salt + hash.
 * - Fingerprint uses the platform BiometricPrompt (API 28+), so no extra
 *   AndroidX dependency is needed for the offline build. Requires the
 *   USE_BIOMETRIC permission in the manifest.
 */
@ReactModule(name = AppLockModule.NAME)
class AppLockModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    override fun getName(): String = NAME

    @ReactMethod
    fun newSalt(promise: Promise) {
        try {
            val bytes = ByteArray(16)
            SecureRandom().nextBytes(bytes)
            promise.resolve(Base64.encodeToString(bytes, Base64.NO_WRAP))
        } catch (e: Exception) {
            promise.reject("APP_LOCK_SALT", "ساخت نمک رمز ناموفق بود.", e)
        }
    }

    @ReactMethod
    fun hashPin(pin: String, saltBase64: String, promise: Promise) {
        try {
            val salt = Base64.decode(saltBase64, Base64.NO_WRAP)
            val spec = PBEKeySpec(pin.toCharArray(), salt, ITERATIONS, KEY_BITS)
            val hash = SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256")
                .generateSecret(spec).encoded
            promise.resolve(Base64.encodeToString(hash, Base64.NO_WRAP))
        } catch (e: Exception) {
            promise.reject("APP_LOCK_HASH", "هش کردن رمز ناموفق بود.", e)
        }
    }

    /** "available" | "none_enrolled" | "no_hardware" | "unavailable" */
    @ReactMethod
    fun biometricStatus(promise: Promise) {
        try {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
                promise.resolve("unavailable")
                return
            }
            val manager = reactApplicationContext
                .getSystemService(Context.BIOMETRIC_SERVICE) as? BiometricManager
            if (manager == null) {
                promise.resolve("unavailable")
                return
            }
            val result = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                manager.canAuthenticate(BiometricManager.Authenticators.BIOMETRIC_WEAK)
            } else {
                @Suppress("DEPRECATION")
                manager.canAuthenticate()
            }
            promise.resolve(
                when (result) {
                    BiometricManager.BIOMETRIC_SUCCESS -> "available"
                    BiometricManager.BIOMETRIC_ERROR_NONE_ENROLLED -> "none_enrolled"
                    BiometricManager.BIOMETRIC_ERROR_NO_HARDWARE -> "no_hardware"
                    else -> "unavailable"
                }
            )
        } catch (e: Exception) {
            promise.resolve("unavailable")
        }
    }

    @ReactMethod
    fun authenticate(title: String, subtitle: String, negativeText: String, promise: Promise) {
        val activity = reactApplicationContext.currentActivity as? Activity
        if (activity == null || Build.VERSION.SDK_INT < Build.VERSION_CODES.P) {
            promise.reject("APP_LOCK_BIOMETRIC_UNAVAILABLE", "اثر انگشت در دسترس نیست.")
            return
        }
        activity.runOnUiThread {
            try {
                val executor = java.util.concurrent.Executor { r -> activity.runOnUiThread(r) }
                val prompt = BiometricPrompt.Builder(activity)
                    .setTitle(title)
                    .setSubtitle(subtitle)
                    .setNegativeButton(negativeText, executor) { _, _ ->
                        promise.reject("APP_LOCK_BIOMETRIC_CANCELLED", "احراز اثر انگشت لغو شد.")
                    }
                    .build()
                prompt.authenticate(
                    CancellationSignal(),
                    executor,
                    object : BiometricPrompt.AuthenticationCallback() {
                        override fun onAuthenticationSucceeded(
                            result: BiometricPrompt.AuthenticationResult?
                        ) {
                            promise.resolve(true)
                        }

                        override fun onAuthenticationError(errorCode: Int, errString: CharSequence?) {
                            promise.reject(
                                "APP_LOCK_BIOMETRIC_ERROR",
                                errString?.toString() ?: "احراز اثر انگشت ناموفق بود."
                            )
                        }

                        override fun onAuthenticationFailed() {
                            // A single unrecognized finger; the system prompt
                            // stays open for another try, so do not settle.
                        }
                    }
                )
            } catch (e: Exception) {
                promise.reject("APP_LOCK_BIOMETRIC_ERROR", "احراز اثر انگشت ناموفق بود.", e)
            }
        }
    }

    companion object {
        const val NAME = "AppLock"
        private const val ITERATIONS = 120_000
        private const val KEY_BITS = 256
    }
}

class AppLockPackage : TurboReactPackage() {
    override fun getModule(name: String, reactContext: ReactApplicationContext): NativeModule? =
        if (name == AppLockModule.NAME) AppLockModule(reactContext) else null

    override fun getReactModuleInfoProvider(): ReactModuleInfoProvider =
        ReactModuleInfoProvider {
            mapOf(
                AppLockModule.NAME to ReactModuleInfo(
                    AppLockModule.NAME,
                    AppLockModule::class.java.name,
                    false, // canOverrideExistingModule
                    false, // needsEagerInit
                    false, // isCxxModule
                    false, // isTurboModule
                )
            )
        }
}

package com.nist.app

import android.content.Context
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.TurboReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.module.annotations.ReactModule
import com.facebook.react.module.model.ReactModuleInfo
import com.facebook.react.module.model.ReactModuleInfoProvider
import java.security.KeyStore
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec

/**
 * Stores the user's own AI provider key encrypted with an Android Keystore
 * AES-GCM key. Only ciphertext + IV live in private SharedPreferences;
 * the plaintext key never touches app_settings, logs, or disk in clear.
 */
@ReactModule(name = AiKeyStoreModule.NAME)
class AiKeyStoreModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    override fun getName(): String = NAME

    private fun prefs() =
        reactApplicationContext.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

    private fun secretKey(): SecretKey {
        val ks = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
        (ks.getEntry(KEY_ALIAS, null) as? KeyStore.SecretKeyEntry)?.let { return it.secretKey }
        val gen = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore")
        gen.init(
            KeyGenParameterSpec.Builder(
                KEY_ALIAS,
                KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT
            )
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setKeySize(256)
                .build()
        )
        return gen.generateKey()
    }

    @ReactMethod
    fun setKey(provider: String, value: String, promise: Promise) {
        try {
            val cipher = Cipher.getInstance("AES/GCM/NoPadding")
            cipher.init(Cipher.ENCRYPT_MODE, secretKey())
            val iv = cipher.iv
            val ct = cipher.doFinal(value.toByteArray(Charsets.UTF_8))
            prefs().edit()
                .putString("iv_$provider", Base64.encodeToString(iv, Base64.NO_WRAP))
                .putString("ct_$provider", Base64.encodeToString(ct, Base64.NO_WRAP))
                .apply()
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("AI_KEY_STORE", "ذخیرهٔ امن کلید ناموفق بود", e)
        }
    }

    @ReactMethod
    fun getKey(provider: String, promise: Promise) {
        try {
            val ivB64 = prefs().getString("iv_$provider", null)
            val ctB64 = prefs().getString("ct_$provider", null)
            if (ivB64 == null || ctB64 == null) {
                promise.resolve(null)
                return
            }
            val cipher = Cipher.getInstance("AES/GCM/NoPadding")
            cipher.init(
                Cipher.DECRYPT_MODE,
                secretKey(),
                GCMParameterSpec(128, Base64.decode(ivB64, Base64.NO_WRAP))
            )
            val plain = cipher.doFinal(Base64.decode(ctB64, Base64.NO_WRAP))
            promise.resolve(String(plain, Charsets.UTF_8))
        } catch (e: Exception) {
            promise.reject("AI_KEY_STORE", "خواندن کلید ذخیره‌شده ناموفق بود", e)
        }
    }

    @ReactMethod
    fun hasKey(provider: String, promise: Promise) {
        promise.resolve(prefs().contains("ct_$provider"))
    }

    @ReactMethod
    fun deleteKey(provider: String, promise: Promise) {
        prefs().edit().remove("iv_$provider").remove("ct_$provider").apply()
        promise.resolve(true)
    }

    companion object {
        const val NAME = "AiKeyStore"
        private const val PREFS = "nist_ai_keys"
        private const val KEY_ALIAS = "nist_ai_keystore_v1"
    }
}

class AiKeyStorePackage : TurboReactPackage() {
    override fun getModule(name: String, reactContext: ReactApplicationContext): NativeModule? =
        if (name == AiKeyStoreModule.NAME) AiKeyStoreModule(reactContext) else null

    override fun getReactModuleInfoProvider(): ReactModuleInfoProvider =
        ReactModuleInfoProvider {
            mapOf(
                AiKeyStoreModule.NAME to ReactModuleInfo(
                    AiKeyStoreModule.NAME,
                    AiKeyStoreModule::class.java.name,
                    false, // canOverrideExistingModule
                    false, // needsEagerInit
                    false, // isCxxModule
                    false, // isTurboModule
                )
            )
        }
}

package com.nist.app

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import com.facebook.react.TurboReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.module.annotations.ReactModule
import com.facebook.react.module.model.ReactModuleInfo
import com.facebook.react.module.model.ReactModuleInfoProvider

/**
 * Tiny clipboard bridge for the local log screen («کپی» button).
 * The log itself never leaves the phone unless the user shares/copies it.
 */
@ReactModule(name = AppLogModule.NAME)
class AppLogModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    override fun getName(): String = NAME

    @ReactMethod
    fun copyToClipboard(text: String, promise: Promise) {
        try {
            val clipboard = reactApplicationContext
                .getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
            clipboard.setPrimaryClip(ClipData.newPlainText("nist log", text))
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("clipboard_failed", "کپی کردن ناموفق بود.", e)
        }
    }

    companion object {
        const val NAME = "AppLog"
    }
}

class AppLogPackage : TurboReactPackage() {
    override fun getModule(name: String, reactContext: ReactApplicationContext): NativeModule? =
        if (name == AppLogModule.NAME) AppLogModule(reactContext) else null

    override fun getReactModuleInfoProvider(): ReactModuleInfoProvider =
        ReactModuleInfoProvider {
            mapOf(
                AppLogModule.NAME to ReactModuleInfo(
                    AppLogModule.NAME,
                    AppLogModule::class.java.name,
                    false, // canOverrideExistingModule
                    false, // needsEagerInit
                    false, // isCxxModule
                    false, // isTurboModule
                )
            )
        }
}

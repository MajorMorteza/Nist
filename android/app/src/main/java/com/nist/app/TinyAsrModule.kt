package com.nist.app

import android.Manifest
import android.content.pm.PackageManager
import android.media.AudioFormat
import android.media.AudioRecord
import android.media.MediaRecorder
import android.util.Base64
import androidx.core.content.ContextCompat
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.TurboReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.module.annotations.ReactModule
import com.facebook.react.module.model.ReactModuleInfo
import com.facebook.react.module.model.ReactModuleInfoProvider
import org.json.JSONArray
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.FileInputStream
import java.io.FileOutputStream
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.util.concurrent.Executors
import java.util.zip.GZIPInputStream
import kotlin.concurrent.thread

/**
 * Experimental offline Persian voice entry with tinyasr
 * (GPL-3.0-or-later, github.com/dkaraush/tinyasr).
 *
 * The Persian model (fa.tzf.gz) and Silero VAD (silero_vad.onnx.gz) are an
 * optional in-app download in private storage, never bundled. Audio is
 * recorded with AudioRecord (16 kHz mono) and recognized fully on-device;
 * nothing is uploaded.
 */
@ReactModule(name = TinyAsrModule.NAME)
class TinyAsrModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    override fun getName(): String = NAME

    private val executor = Executors.newSingleThreadExecutor()

    @Volatile private var recorder: AudioRecord? = null
    @Volatile private var recording = false
    private var pcmBuffer = ByteArrayOutputStream()
    private var recordThread: Thread? = null

    private external fun nativePrepare(asrPath: String, vadPath: String): Boolean
    private external fun nativeLastError(): String
    private external fun nativeRelease()
    private external fun nativeTranscribe(asrPath: String, vadPath: String, pcm: FloatArray): String?

    private fun decompressed(gzPath: String): File {
        val gz = File(gzPath)
        val out = File(gzPath.removeSuffix(".gz"))
        if (out.exists() && out.length() > 0 && out.lastModified() >= gz.lastModified()) return out
        val tmp = File(out.path + ".tmp")
        GZIPInputStream(FileInputStream(gz)).use { input ->
            FileOutputStream(tmp).use { output -> input.copyTo(output, 64 * 1024) }
        }
        if (out.exists()) out.delete()
        check(tmp.renameTo(out)) { "rename failed" }
        return out
    }

    private fun modelFiles(modelGzPath: String): Pair<File, File> {
        val dir = File(modelGzPath).parentFile
        val vadGz = File(dir, "silero_vad.onnx.gz")
        require(File(modelGzPath).exists()) { "مدل فارسی دانلود نشده است" }
        require(vadGz.exists()) { "فایل VAD دانلود نشده است" }
        return decompressed(modelGzPath) to decompressed(vadGz.path)
    }

    @ReactMethod
    fun prepareModel(modelGzPath: String, promise: Promise) {
        executor.execute {
            try {
                check(nativeAvailable) { "کتابخانهٔ بومی tinyasr بارگذاری نشد: $nativeLoadError" }
                val (asr, vad) = modelFiles(modelGzPath)
                val ok = nativePrepare(asr.path, vad.path)
                if (ok) promise.resolve(true)
                else promise.reject("TINYASR_LOAD", "بارگذاری مدل ناموفق بود: ${nativeLastError()}")
            } catch (e: Exception) {
                promise.reject("TINYASR_LOAD", "بارگذاری مدل ناموفق بود: ${e.message}", e)
            }
        }
    }

    @ReactMethod
    fun deleteModel(modelGzPath: String, promise: Promise) {
        executor.execute {
            try {
                if (nativeAvailable) nativeRelease()
                val dir = File(modelGzPath).parentFile
                listOf(
                    "fa.tzf.gz", "fa.tzf", "silero_vad.onnx.gz", "silero_vad.onnx",
                ).forEach { File(dir, it).delete() }
                promise.resolve(true)
            } catch (e: Exception) {
                promise.reject("TINYASR_DELETE", "حذف مدل ناموفق بود", e)
            }
        }
    }

    @ReactMethod
    fun isRecording(promise: Promise) {
        promise.resolve(recording)
    }

    @ReactMethod
    fun startRecording(promise: Promise) {
        try {
            if (recording) {
                promise.resolve(true)
                return
            }
            val ctx = reactApplicationContext
            if (ContextCompat.checkSelfPermission(ctx, Manifest.permission.RECORD_AUDIO)
                != PackageManager.PERMISSION_GRANTED
            ) {
                promise.reject("TINYASR_PERMISSION", "اجازهٔ میکروفون داده نشده است")
                return
            }
            val sampleRate = 16000
            val minBuf = AudioRecord.getMinBufferSize(
                sampleRate,
                AudioFormat.CHANNEL_IN_MONO,
                AudioFormat.ENCODING_PCM_16BIT,
            )
            val rec = AudioRecord(
                MediaRecorder.AudioSource.VOICE_RECOGNITION,
                sampleRate,
                AudioFormat.CHANNEL_IN_MONO,
                AudioFormat.ENCODING_PCM_16BIT,
                maxOf(minBuf, sampleRate * 2),
            )
            check(rec.state == AudioRecord.STATE_INITIALIZED) { "میکروفون آماده نشد" }
            pcmBuffer = ByteArrayOutputStream()
            recorder = rec
            recording = true
            rec.startRecording()
            recordThread = thread(name = "nist-voice-record") {
                val buf = ByteArray(3200) // 0.1 s of PCM16
                val maxBytes = sampleRate * 2 * 60 // 60 s cap
                while (recording) {
                    val read = rec.read(buf, 0, buf.size)
                    if (read > 0) {
                        synchronized(pcmBuffer) {
                            if (pcmBuffer.size() < maxBytes) pcmBuffer.write(buf, 0, read)
                        }
                    } else if (read < 0) {
                        break
                    }
                }
            }
            promise.resolve(true)
        } catch (e: Exception) {
            recording = false
            promise.reject("TINYASR_RECORD", "ضبط صدا شروع نشد: ${e.message}", e)
        }
    }

    private fun stopRecorder(): ByteArray {
        recording = false
        try {
            recorder?.stop()
        } catch (_: Exception) {
        }
        recordThread?.join(1000)
        recorder?.release()
        recorder = null
        recordThread = null
        return synchronized(pcmBuffer) { pcmBuffer.toByteArray() }
    }

    @ReactMethod
    fun cancelRecording(promise: Promise) {
        try {
            if (recording || recorder != null) stopRecorder()
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("TINYASR_RECORD", "توقف ضبط ناموفق بود", e)
        }
    }

    @ReactMethod
    fun stopRecordingAndTranscribe(modelGzPath: String, promise: Promise) {
        val pcmBytes = try {
            stopRecorder()
        } catch (e: Exception) {
            promise.reject("TINYASR_RECORD", "توقف ضبط ناموفق بود: ${e.message}", e)
            return
        }
        executor.execute {
            try {
                if (pcmBytes.size < 16000) { // < 0.5 s
                    promise.resolve("")
                    return@execute
                }
                val samples = FloatArray(pcmBytes.size / 2)
                for (i in samples.indices) {
                    val lo = pcmBytes[i * 2].toInt() and 0xff
                    val hi = pcmBytes[i * 2 + 1].toInt()
                    samples[i] = ((hi shl 8) or lo) / 32768f
                }
                check(nativeAvailable) { "کتابخانهٔ بومی tinyasr بارگذاری نشد: $nativeLoadError" }
                val (asr, vad) = modelFiles(modelGzPath)
                val json = nativeTranscribe(asr.path, vad.path, samples)
                    ?: throw IllegalStateException(nativeLastError())
                promise.resolve(wordsToText(json))
            } catch (e: Exception) {
                promise.reject("TINYASR_TRANSCRIBE", "تشخیص صدا ناموفق بود: ${e.message}", e)
            }
        }
    }

    /**
     * Stop recording and return the captured PCM as a base64 WAV file.
     * Used only when the user explicitly selects Gemini online voice entry;
     * the audio is not written to disk by this module.
     */
    @ReactMethod
    fun stopRecordingAndGetAudioBase64(promise: Promise) {
        val pcmBytes = try {
            stopRecorder()
        } catch (e: Exception) {
            promise.reject("VOICE_RECORD", "توقف ضبط ناموفق بود: ${e.message}", e)
            return
        }
        executor.execute {
            try {
                if (pcmBytes.size < 16000) { // < 0.5 s
                    promise.resolve("")
                    return@execute
                }
                promise.resolve(Base64.encodeToString(wavBytes(pcmBytes), Base64.NO_WRAP))
            } catch (e: Exception) {
                promise.reject("VOICE_RECORD", "آماده‌سازی فایل صوتی ناموفق بود: ${e.message}", e)
            }
        }
    }

    private fun wavBytes(pcm: ByteArray): ByteArray {
        val sampleRate = 16000
        val channels = 1
        val bitsPerSample = 16
        val byteRate = sampleRate * channels * bitsPerSample / 8
        val buffer = ByteBuffer.allocate(44 + pcm.size).order(ByteOrder.LITTLE_ENDIAN)
        buffer.put("RIFF".toByteArray(Charsets.US_ASCII))
        buffer.putInt(36 + pcm.size)
        buffer.put("WAVE".toByteArray(Charsets.US_ASCII))
        buffer.put("fmt ".toByteArray(Charsets.US_ASCII))
        buffer.putInt(16) // PCM fmt chunk size
        buffer.putShort(1) // PCM
        buffer.putShort(channels.toShort())
        buffer.putInt(sampleRate)
        buffer.putInt(byteRate)
        buffer.putShort((channels * bitsPerSample / 8).toShort())
        buffer.putShort(bitsPerSample.toShort())
        buffer.put("data".toByteArray(Charsets.US_ASCII))
        buffer.putInt(pcm.size)
        buffer.put(pcm)
        return buffer.array()
    }

    private fun wordsToText(jsonLines: String): String {
        val words = mutableListOf<String>()
        for (line in jsonLines.lineSequence()) {
            val trimmed = line.trim()
            if (trimmed.isEmpty()) continue
            val arr = JSONArray(trimmed)
            for (i in 0 until arr.length()) {
                val text = arr.optJSONObject(i)?.optString("text")?.trim().orEmpty()
                if (text.isNotEmpty()) words.add(text)
            }
        }
        return words.joinToString(" ")
            .replace(Regex("\\s+([،.؟!؛:])"), "$1")
            .trim()
    }

    companion object {
        const val NAME = "TinyAsr"

        // If the native library cannot load, voice entry reports the real
        // UnsatisfiedLinkError instead of crashing or hiding the cause.
        // libtinyasr.so is loaded first: the JNI bridge depends on it.
        var nativeLoadError: String = ""
            private set
        val nativeAvailable: Boolean = try {
            System.loadLibrary("tinyasr")
            System.loadLibrary("nist_tinyasr")
            true
        } catch (e: UnsatisfiedLinkError) {
            nativeLoadError = e.message ?: e.toString()
            false
        }
    }
}

class TinyAsrPackage : TurboReactPackage() {
    override fun getModule(name: String, reactContext: ReactApplicationContext): NativeModule? =
        if (name == TinyAsrModule.NAME) TinyAsrModule(reactContext) else null

    override fun getReactModuleInfoProvider(): ReactModuleInfoProvider =
        ReactModuleInfoProvider {
            mapOf(
                TinyAsrModule.NAME to ReactModuleInfo(
                    TinyAsrModule.NAME,
                    TinyAsrModule::class.java.name,
                    false,
                    false,
                    false,
                    false,
                )
            )
        }
}

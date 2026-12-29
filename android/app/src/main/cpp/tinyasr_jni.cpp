// JNI bridge to tinyasr (GPL-3.0-or-later, github.com/dkaraush/tinyasr).
// Offline Persian speech recognition: 16 kHz mono float PCM in, JSON words out.
#include <jni.h>
#include <mutex>
#include <string>
#include <vector>
#include "tinyasr.h"

namespace {
std::mutex g_mutex;
tinyasr_models *g_models = nullptr;
std::string g_asr_path;
std::string g_vad_path;
std::string g_error;

std::string jstringToStd(JNIEnv *env, jstring s) {
    if (s == nullptr) return "";
    const char *chars = env->GetStringUTFChars(s, nullptr);
    std::string out = chars ? chars : "";
    if (chars) env->ReleaseStringUTFChars(s, chars);
    return out;
}

// Caller must hold g_mutex.
bool ensureLoadedLocked(const std::string &asr, const std::string &vad) {
    if (g_models != nullptr && g_asr_path == asr && g_vad_path == vad) return true;
    if (g_models != nullptr) {
        tinyasr_free(g_models);
        g_models = nullptr;
    }
    char err[512] = {0};
    g_models = tinyasr_load_file(asr.c_str(), vad.c_str(), err, sizeof(err));
    if (g_models == nullptr) {
        g_error = err[0] ? err : "tinyasr_load_file failed";
        return false;
    }
    tinyasr_set_threads(g_models, 2);
    g_asr_path = asr;
    g_vad_path = vad;
    g_error.clear();
    return true;
}
}  // namespace

extern "C" {

JNIEXPORT jboolean JNICALL
Java_com_nist_app_TinyAsrModule_nativePrepare(JNIEnv *env, jobject, jstring asr, jstring vad) {
    std::lock_guard<std::mutex> lock(g_mutex);
    return ensureLoadedLocked(jstringToStd(env, asr), jstringToStd(env, vad)) ? JNI_TRUE : JNI_FALSE;
}

JNIEXPORT jstring JNICALL
Java_com_nist_app_TinyAsrModule_nativeLastError(JNIEnv *env, jobject) {
    std::lock_guard<std::mutex> lock(g_mutex);
    return env->NewStringUTF(g_error.c_str());
}

JNIEXPORT void JNICALL
Java_com_nist_app_TinyAsrModule_nativeRelease(JNIEnv *, jobject) {
    std::lock_guard<std::mutex> lock(g_mutex);
    if (g_models != nullptr) {
        tinyasr_free(g_models);
        g_models = nullptr;
    }
    g_asr_path.clear();
    g_vad_path.clear();
}

// Returns concatenated JSON arrays of {"text","start","end"} separated by '\n',
// or nullptr on failure (see nativeLastError).
JNIEXPORT jstring JNICALL
Java_com_nist_app_TinyAsrModule_nativeTranscribe(JNIEnv *env, jobject, jstring asr, jstring vad,
                                                 jfloatArray pcm) {
    std::lock_guard<std::mutex> lock(g_mutex);
    if (!ensureLoadedLocked(jstringToStd(env, asr), jstringToStd(env, vad))) return nullptr;

    const jsize n = env->GetArrayLength(pcm);
    std::vector<float> samples(static_cast<size_t>(n));
    env->GetFloatArrayRegion(pcm, 0, n, samples.data());

    char err[512] = {0};
    tinyasr_file *f = tinyasr_file_new(g_models, "fa", 0, err, sizeof(err));
    if (f == nullptr) {
        g_error = err[0] ? err : "tinyasr_file_new failed";
        return nullptr;
    }
    std::string out;
    const size_t chunk = 16000;  // 1 s
    for (size_t off = 0; off < samples.size(); off += chunk) {
        size_t len = samples.size() - off;
        if (len > chunk) len = chunk;
        tinyasr_file_push(f, samples.data() + off, len);
        while (const char *piece = tinyasr_file_next(f)) {
            if (!out.empty()) out += "\n";
            out += piece;
        }
    }
    tinyasr_file_finish(f);
    while (const char *piece = tinyasr_file_next(f)) {
        if (!out.empty()) out += "\n";
        out += piece;
    }
    tinyasr_file_free(f);
    return env->NewStringUTF(out.c_str());
}

}  // extern "C"

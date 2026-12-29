# nist: CMake سفارشی اپ.
# این فایل باید کتابخانهٔ appmodules ری‌اکت‌نیتیو (معماری جدید) را هم بسازد؛
# وگرنه libappmodules.so در APK نیست و اپ بلافاصله بعد از اسپلش کرش می‌کند.
# عمداً در پوشهٔ jni است (بدون هیچ فایل .cpp کنارش) تا OnLoad.cpp پیش‌فرض RN استفاده شود.
cmake_minimum_required(VERSION 3.13)

project(appmodules)

include(${REACT_ANDROID_DIR}/cmake-utils/ReactNative-application.cmake)

# tinyasr (arm64-v8a, GPL-3.0-or-later) + پل JNI آن
add_library(tinyasr SHARED IMPORTED)
set_target_properties(tinyasr PROPERTIES
    IMPORTED_LOCATION ${CMAKE_CURRENT_SOURCE_DIR}/../jniLibs/${ANDROID_ABI}/libtinyasr.so)

add_library(nist_tinyasr SHARED ${CMAKE_CURRENT_SOURCE_DIR}/../cpp/tinyasr_jni.cpp)
target_link_libraries(nist_tinyasr tinyasr log)

# nist: CMake سفارشی اپ.
# این فایل باید کتابخانهٔ appmodules ری‌اکت‌نیتیو (معماری جدید) را هم بسازد؛
# وگرنه libappmodules.so در APK نیست و اپ بلافاصله بعد از اسپلش کرش می‌کند.
# عمداً در پوشهٔ jni است (بدون هیچ فایل .cpp کنارش) تا OnLoad.cpp پیش‌فرض RN استفاده شود.
cmake_minimum_required(VERSION 3.13)

project(appmodules)

include(${REACT_ANDROID_DIR}/cmake-utils/ReactNative-application.cmake)

# tinyasr prebuilt is arm64-v8a only; other ABIs skip the bridge entirely.
if(ANDROID_ABI STREQUAL "arm64-v8a")
add_library(nist_tinyasr SHARED ${CMAKE_CURRENT_SOURCE_DIR}/../cpp/tinyasr_jni.cpp)
# libtinyasr.so has no DT_SONAME (Rust cdylib). Linking it by full path makes
# the linker record that build-machine path as DT_NEEDED, which does not exist
# on the phone and the library fails to load. Link by name (-l:libtinyasr.so)
# so DT_NEEDED is exactly "libtinyasr.so".
target_link_directories(nist_tinyasr PRIVATE ${CMAKE_CURRENT_SOURCE_DIR}/../jniLibs/${ANDROID_ABI})
target_link_libraries(nist_tinyasr "-l:libtinyasr.so" log)
endif()
